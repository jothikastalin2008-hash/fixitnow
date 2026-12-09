import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createApp } from '../src/app.js';
import { readDatabaseConfig, readHttpConfig } from '../src/config/env.js';
import { listen } from '../src/server.js';

const trusted = 'http://localhost:5174';
const log = [];
let server;
let url;

before(async () => {
  const featureRoutes = express.Router();
  featureRoutes.get('/test-error', (_req, res) => {
    res.locals.route = '/api/v1/test-error';
    throw new Error('synthetic-private-diagnostic');
  });
  server = await listen(
    createApp({
      config: readHttpConfig({
        CORS_ORIGINS: trusted,
        CORS_CREDENTIALS: 'true',
      }),
      log: (event) => log.push(event),
      featureRoutes,
    }),
    { host: '127.0.0.1', port: 0 },
  );
  url = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('health responds without exposing infrastructure and sets local Helmet headers', async () => {
  const response = await fetch(`${url}/health?private=synthetic-query`, {
    headers: { 'X-Correlation-ID': 'user-supplied-id' },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { data: { status: 'ok' } });
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.match(
    response.headers.get('content-security-policy'),
    /default-src 'none'/,
  );
  assert.equal(response.headers.get('strict-transport-security'), null);
  assert.equal(response.headers.get('x-powered-by'), null);

  const correlationId = response.headers.get('x-correlation-id');
  assert.match(correlationId, /^[0-9a-f-]{36}$/);
  const record = log.find((entry) => entry.correlationId === correlationId);
  assert.equal(record.method, 'GET');
  assert.equal(record.route, '/health');
  assert.equal(record.status, 200);
  assert.ok(record.durationMs >= 0);
  assert.doesNotMatch(
    JSON.stringify(record),
    /synthetic-query|user-supplied-id/,
  );
});

test('HTTPS configuration adds HSTS and production disallows cross-origin access', async () => {
  const config = readHttpConfig({
    NODE_ENV: 'production',
    APP_ORIGIN: 'https://fixitnow.example',
  });
  const httpsEdgeBackend = await listen(createApp({ config, log: () => {} }), {
    host: '127.0.0.1',
    port: 0,
  });
  try {
    const endpoint = `http://127.0.0.1:${httpsEdgeBackend.address().port}/health`;
    const response = await fetch(endpoint, {
      headers: { Origin: config.appOrigin },
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('access-control-allow-origin'), null);
    assert.match(
      response.headers.get('strict-transport-security'),
      /^max-age=31536000/,
    );
    assert.match(
      response.headers.get('content-security-policy'),
      /upgrade-insecure-requests/,
    );
    assert.throws(
      () =>
        readHttpConfig({
          NODE_ENV: 'production',
          APP_ORIGIN: 'http://fixitnow.example',
        }),
      /HTTPS/,
    );
    assert.throws(
      () =>
        readHttpConfig({
          NODE_ENV: 'production',
          APP_ORIGIN: config.appOrigin,
          CORS_ORIGINS: trusted,
        }),
      /same-origin/,
    );
  } finally {
    await new Promise((resolve) => httpsEdgeBackend.close(resolve));
  }
});

test('credentialed development CORS allows only configured health reads', async () => {
  const preflight = (origin, method, headers) =>
    fetch(`${url}/health`, {
      method: 'OPTIONS',
      headers: {
        Origin: origin,
        'Access-Control-Request-Method': method,
        ...(headers && { 'Access-Control-Request-Headers': headers }),
      },
    });
  const allowed = await preflight(trusted, 'GET');
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get('access-control-allow-origin'), trusted);
  assert.equal(allowed.headers.get('access-control-allow-credentials'), 'true');
  assert.equal(allowed.headers.get('access-control-allow-methods'), 'GET,HEAD');
  for (const [origin, method, headers] of [
    ['http://localhost:5175', 'GET'],
    [trusted, 'POST'],
    [trusted, 'GET', 'authorization'],
  ]) {
    const denied = await preflight(origin, method, headers);
    assert.equal(denied.status, 403);
    assert.equal(denied.headers.get('access-control-allow-origin'), null);
    assert.equal(denied.headers.get('access-control-allow-credentials'), null);
  }
  assert.throws(() => readHttpConfig({ CORS_ORIGINS: '*' }), /origins/);
  assert.throws(
    () => readHttpConfig({ CORS_ORIGINS: 'https://*.example' }),
    /origins/,
  );
  assert.throws(
    () => readHttpConfig({ CORS_CREDENTIALS: 'true' }),
    /allowlist/,
  );
});

test('invalid bodies and server errors produce safe, correlated responses and logs', async () => {
  const markers =
    'synthetic-query|synthetic-cookie|synthetic-token|synthetic-body|synthetic-private-diagnostic';
  const malformed = await fetch(
    `${url}/api/v1/unknown?secret=synthetic-query`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: 'secret=synthetic-cookie',
      },
      body: '{ "secret": "synthetic-body"',
    },
  );
  assert.equal(malformed.status, 400);
  assert.doesNotMatch(await malformed.text(), new RegExp(markers));

  const tooLarge = await fetch(`${url}/api/v1/unknown`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ field: 'x'.repeat(65536) }),
  });
  assert.equal(tooLarge.status, 413);

  const response = await fetch(
    `${url}/api/v1/test-error?secret=synthetic-query`,
    {
      headers: {
        Authorization: 'Bearer synthetic-token',
        Cookie: 'secret=synthetic-cookie',
      },
    },
  );
  const correlationId = response.headers.get('x-correlation-id');
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), {
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected server error occurred.',
      correlationId,
    },
  });
  assert.deepEqual(
    log
      .filter((event) => event.correlationId === correlationId)
      .map(({ event }) => event),
    ['http_error', 'http_request'],
  );
  const unknown = await fetch(`${url}/synthetic-private-diagnostic`);
  assert.equal(unknown.status, 404);
  assert.doesNotMatch(JSON.stringify(log), new RegExp(markers));
});

test('environment validation separates test databases and migration roles', () => {
  assert.throws(() => readHttpConfig({ PORT: 'no' }), /PORT/);
  const env = {
    NODE_ENV: 'test',
    DB_NAME: 'fixitnow_dev',
    DB_HOST: 'localhost',
    DB_USER: 'runtime',
    DB_PASSWORD: 'synthetic',
    MIGRATION_DB_USER: 'runtime',
    MIGRATION_DB_PASSWORD: 'synthetic',
  };
  assert.throws(() => readDatabaseConfig(env), /_test/);
  assert.throws(
    () =>
      readDatabaseConfig(
        { ...env, DB_NAME: 'fixitnow_test' },
        { migration: true },
      ),
    /roles must differ/,
  );
});
