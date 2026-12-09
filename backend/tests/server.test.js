import { once } from 'node:events';
import { connect } from 'node:net';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createApp } from '../src/app.js';
import { createPool } from '../src/config/db.js';
import { readHttpConfig } from '../src/config/env.js';
import { createShutdown, listen } from '../src/server.js';

test('shutdown refuses new connections, drains in-flight work and closes a real pool', async () => {
  const log = [];
  const config = readHttpConfig({});
  const pool = createPool({}, (record) => log.push(record));
  const received = Promise.withResolvers();
  const resume = Promise.withResolvers();
  const routes = express.Router();
  routes.get('/in-flight', async (_req, res) => {
    res.locals.route = '/api/v1/in-flight';
    received.resolve();
    await resume.promise;
    res.json({ data: { completed: true } });
  });
  const server = await listen(
    createApp({
      config,
      log: (record) => log.push(record),
      featureRoutes: routes,
    }),
    { host: '127.0.0.1', port: 0 },
  );
  const port = server.address().port;
  const shutdown = createShutdown({
    server,
    pool,
    graceMs: 2000,
    log: (record) => log.push(record),
  });
  try {
    const pending = fetch(`http://127.0.0.1:${port}/api/v1/in-flight`);
    await received.promise;
    const stopped = shutdown('SIGINT');
    assert.equal(shutdown('SIGTERM'), stopped);
    const socket = connect({ host: '127.0.0.1', port });
    const [error] = await once(socket, 'error');
    assert.equal(error.code, 'ECONNREFUSED');
    assert.equal(pool.ended, false);
    resume.resolve();
    const response = await pending;
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { data: { completed: true } });
    assert.equal(await stopped, 0);
    assert.equal(pool.ended, true);
    assert.ok(
      log.some(
        ({ event, poolClosed }) => event === 'shutdown_completed' && poolClosed,
      ),
    );
  } finally {
    resume.resolve();
    await shutdown('SIGTERM');
  }
});

test('shutdown reports bounded timeouts and cleanup errors', async () => {
  for (const scenario of [
    { end: () => new Promise(() => {}), reason: 'grace_period_elapsed' },
    {
      end: () => Promise.reject(new Error('synthetic-secret')),
      reason: 'cleanup_failed',
    },
  ]) {
    const log = [];
    const server = await listen((_req, res) => res.end(), {
      host: '127.0.0.1',
      port: 0,
    });
    const shutdown = createShutdown({
      server,
      pool: { end: scenario.end },
      graceMs: 100,
      log: (record) => log.push(record),
    });
    assert.equal(await shutdown('SIGTERM'), 1);
    assert.ok(
      log.some(
        ({ event, reason }) =>
          event === 'shutdown_failed' && reason === scenario.reason,
      ),
    );
    assert.doesNotMatch(JSON.stringify(log), /synthetic-secret/);
  }
});
