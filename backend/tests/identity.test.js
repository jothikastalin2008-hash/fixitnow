import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHmac, randomBytes } from 'node:crypto';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import sharp from 'sharp';
import { createApp } from '../src/app.js';
import { createPool } from '../src/config/db.js';
import { readDatabaseConfig, readHttpConfig } from '../src/config/env.js';
import { readIdentityConfig } from '../src/config/identity-env.js';
import { identityRoutes } from '../src/config/identity.js';
import { createPrivateMedia } from '../src/adapters/private-media.js';
import { listen } from '../src/server.js';
import { authLimits } from '../src/services/auth-limits.js';
import { startMailCapture } from './fixtures/mail-capture.js';

const origin = 'http://localhost:5173';
const password = randomBytes(16).toString('hex');
const newPassword = randomBytes(16).toString('hex');
const tag = `m2-${randomBytes(6).toString('hex')}`;
const network = randomBytes(2);
const scopedIp = (ip) =>
  `10.${network[0]}.${network[1]}.${ip.split('.').at(-1)}`;
const address = (label) => `${tag}-${label}@example.test`;
const log = [];
const config = readHttpConfig({
  APP_ORIGIN: origin,
  TRUST_LOOPBACK_PROXY: 'true',
});
let pool;
let migrator;
let mail;
let server;
let url;
let media;
let security;
let now = Date.now();
let failStorageWrite = false;
let failMetadataUpdate = false;
let resident;
let administrator;
let firstCookie;
let residentCsrf;
let replacement;

before(async () => {
  assert.equal(process.env.NODE_ENV, 'test');
  pool = createPool(readDatabaseConfig(), () => {});
  migrator = createPool(
    readDatabaseConfig(process.env, { migration: true }),
    () => {},
  );
  mail = await startMailCapture();
  media = await mkdtemp(join(tmpdir(), 'fixitnow-identity-test-'));
  security = readIdentityConfig(
    { ...process.env, SMTP_PORT: String(mail.port), PRIVATE_MEDIA_DIR: media },
    config,
  );
  const disk = await createPrivateMedia(media);
  const storage = {
    ...disk,
    async put(image) {
      if (failStorageWrite)
        throw new Error('synthetic-private-storage-failure');
      const key = await disk.put(image);
      if (failMetadataUpdate)
        await pool.query(
          'UPDATE public.users SET token_version = token_version + 1 WHERE id = $1',
          [resident],
        );
      return key;
    },
  };
  const record = (entry) => log.push(entry);
  const featureRoutes = await identityRoutes({
    config: security,
    appOrigin: origin,
    pool,
    log: record,
    clock: () => now,
    storage,
  });
  server = await listen(createApp({ config, log: record, featureRoutes }), {
    host: '127.0.0.1',
    port: 0,
  });
  url = `http://127.0.0.1:${server.address().port}/api/v1`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (mail) await mail.close();
  if (migrator) {
    const { rows } = await migrator.query(
      'SELECT id FROM public.users WHERE email LIKE $1',
      [`${tag}-%`],
    );
    const ids = rows.map(({ id }) => id);
    await migrator.query(
      'DELETE FROM public.audit_logs WHERE actor_id = ANY($1::bigint[]) OR entity_id = ANY($1::bigint[])',
      [ids],
    );
    await migrator.query(
      'DELETE FROM public.email_verification_tokens WHERE user_id = ANY($1::bigint[])',
      [ids],
    );
    await migrator.query(
      'DELETE FROM public.password_reset_tokens WHERE user_id = ANY($1::bigint[])',
      [ids],
    );
    await migrator.query(
      'DELETE FROM public.users WHERE id = ANY($1::bigint[])',
      [ids],
    );
  }
  await Promise.all([pool?.end(), migrator?.end()]);
  if (media) await rm(media, { recursive: true, force: true });
});

async function call(
  path,
  {
    method = 'GET',
    input,
    cookie,
    csrf,
    trusted = origin,
    ip = '192.0.2.10',
  } = {},
) {
  const headers = { 'X-Forwarded-For': scopedIp(ip) };
  if (trusted) headers.Origin = trusted;
  if (cookie) headers.Cookie = cookie;
  if (csrf) headers['X-CSRF-Token'] = csrf;
  if (input && !(input instanceof FormData))
    headers['Content-Type'] = 'application/json';
  return fetch(url + path, {
    method,
    headers,
    body: input instanceof FormData ? input : input && JSON.stringify(input),
  });
}

const post = (path, input, options = {}) =>
  call(path, { method: 'POST', input, ...options });
const patch = (path, input, options = {}) =>
  call(path, { method: 'PATCH', input, ...options });
const data = async (response) => (await response.json()).data;

async function tokenFor(email) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const link = mail.take(email);
    if (link)
      return new URLSearchParams(new URL(link).hash.slice(1)).get('token');
    await setTimeout(20);
  }
  assert.fail('Expected SMTP message was not captured');
}

async function login(email, secret = password) {
  const response = await post('/auth/login', { email, password: secret });
  assert.equal(response.status, 200);
  const header = response.headers.get('set-cookie');
  const cookie = header.split(';', 1)[0];
  const csrf = (await data(await call('/auth/csrf', { cookie }))).csrfToken;
  return { account: await data(response), cookie, csrf, header };
}

async function fixture(label, role) {
  const hash = await bcrypt.hash(password, 10);
  const {
    rows: [account],
  } = await migrator.query(
    `
    INSERT INTO public.users (role_id, name, email, password_hash, email_verified_at)
    SELECT id, $1, $2, $3, now() FROM public.roles WHERE name = $4 RETURNING id
  `,
    [label, address(label), hash, role],
  );
  return account.id;
}

test('T01 and T02: registration, duplicate handling, delivery and double verification', async () => {
  const input = {
    name: 'Resident Fixture',
    email: address('resident').toUpperCase(),
    password,
  };
  assert.equal(
    (await post('/auth/register', { ...input, role: 'Admin' })).status,
    422,
  );
  const response = await post('/auth/register', input);
  assert.equal(response.status, 201);
  const account = (await data(response)).account;
  resident = account.id;
  assert.equal(typeof resident, 'string');
  assert.equal(account.role, 'Resident');
  assert.equal(account.email, address('resident'));
  assert.equal((await post('/auth/register', input)).status, 409);
  const {
    rows: [{ count }],
  } = await migrator.query(
    'SELECT count(*)::int AS count FROM public.users WHERE email = $1',
    [account.email],
  );
  assert.equal(count, 1);
  const denied = await post(
    '/auth/login',
    input && { email: account.email, password },
  );
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get('set-cookie'), null);
  const token = await tokenFor(account.email);
  assert.equal(
    (await post('/auth/reset-password', { token, password: newPassword }))
      .status,
    422,
  );
  const outcomes = await Promise.all([
    post('/auth/verify-email', { token }),
    post('/auth/verify-email', { token }),
  ]);
  assert.deepEqual(outcomes.map((entry) => entry.status).sort(), [200, 422]);
});

test('T03 and T15: verified Staff, JWT claims, logout, login Origin and mutation CSRF', async () => {
  const staff = await fixture('staff', 'Staff');
  const verified = await login(address('staff'));
  assert.equal(verified.account.role, 'Staff');
  assert.equal(verified.account.id, staff);
  assert.equal((await call('/users', verified)).status, 403);
  const unknown = await post('/auth/login', {
    email: address('unknown'),
    password,
  });
  const wrong = await post('/auth/login', {
    email: address('resident'),
    password: newPassword,
  });
  assert.deepEqual(
    (await unknown.json()).error.code,
    (await wrong.json()).error.code,
  );
  assert.equal(unknown.status, 401);
  assert.equal(wrong.status, 401);
  for (const trusted of ['https://foreign.example', null]) {
    const denied = await post(
      '/auth/login',
      { email: address('resident'), password },
      { trusted },
    );
    assert.equal(denied.status, 403);
    assert.equal(denied.headers.get('set-cookie'), null);
  }
  const result = await login(address('resident'));
  firstCookie = result.cookie;
  residentCsrf = result.csrf;
  assert.match(result.header, /Max-Age=900/);
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/'])
    assert.ok(result.header.includes(flag));
  assert.equal(
    (await call('/auth/csrf', result)).headers.get('cache-control'),
    'no-store',
  );
  assert.equal((await call('/auth/me', result)).status, 200);
  assert.equal(
    (await patch('/profile', { name: 'Blocked' }, { cookie: result.cookie }))
      .status,
    403,
  );
  assert.equal(
    (
      await patch(
        '/profile',
        { name: 'Blocked' },
        { cookie: result.cookie, csrf: verified.csrf },
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await patch(
        '/profile',
        { name: 'Blocked' },
        { ...result, trusted: 'https://foreign.example' },
      )
    ).status,
    403,
  );
  assert.equal(
    (await data(await call('/profile', result))).name,
    'Resident Fixture',
  );
  const payload = jwt.decode(result.cookie.split('=')[1]);
  assert.equal(payload.exp - payload.iat, 900);
  for (const [claims, key] of [
    [{ ...payload, iss: 'https://foreign.example' }, security.key],
    [{ ...payload, aud: 'different-audience' }, security.key],
    [payload, randomBytes(32)],
  ]) {
    const invalid = jwt.sign(claims, key);
    const cookie = `__Host-fixitnow_session=${invalid}`;
    assert.equal((await call('/auth/me', { cookie })).status, 401);
  }
  now += 16 * 60 * 1000;
  assert.equal((await call('/auth/me', result)).status, 401);
  now = Date.now();
  const loggedOut = await post('/auth/logout', {}, verified);
  assert.equal(loggedOut.status, 204);
  assert.match(
    loggedOut.headers.get('set-cookie'),
    /HttpOnly; Secure; SameSite=Lax/,
  );
});

test('T13: reset replacement, expiry, concurrent consumption and stale-cookie rejection', async () => {
  const email = address('resident');
  await post('/auth/forgot-password', { email });
  const replaced = await tokenFor(email);
  await post('/auth/forgot-password', { email });
  const expiring = await tokenFor(email);
  assert.equal(
    (
      await post('/auth/reset-password', {
        token: replaced,
        password: newPassword,
      })
    ).status,
    422,
  );
  now += 31 * 60 * 1000;
  assert.equal(
    (
      await post('/auth/reset-password', {
        token: expiring,
        password: newPassword,
      })
    ).status,
    422,
  );
  now = Date.now();
  await login(email);
  await post('/auth/forgot-password', { email });
  const token = await tokenFor(email);
  const outcomes = await Promise.all([
    post('/auth/reset-password', { token, password: newPassword }),
    post('/auth/reset-password', { token, password: newPassword }),
  ]);
  assert.deepEqual(
    outcomes.map((outcome) => outcome.status).sort(),
    [200, 422],
  );
  assert.equal((await call('/auth/me', { cookie: firstCookie })).status, 401);
  const updated = await login(email, newPassword);
  firstCookie = updated.cookie;
  residentCsrf = updated.csrf;
});

test('profile edits, private avatar type/size checks and replacement failure', async () => {
  const session = { cookie: firstCookie, csrf: residentCsrf };
  assert.equal(
    (await patch('/profile', { active: false, role: 'Admin' }, session)).status,
    422,
  );
  const updated = await patch(
    '/profile',
    { name: 'Updated name', phone: '+1 234', emailAlerts: false },
    session,
  );
  assert.equal(updated.status, 200);
  assert.equal((await data(updated)).emailAlerts, false);
  assert.equal(
    (await data(await call('/auth/me', session))).name,
    'Updated name',
  );

  const pixels = {
    create: { width: 3, height: 3, channels: 3, background: '#007e80' },
  };
  const bytes = await sharp(pixels).png().toBuffer();
  const upload = (contents, type, options = session) => {
    const form = new FormData();
    form.append('file', new Blob([contents], { type }), '../../harmless.png');
    return post('/profile/avatar', form, options);
  };
  assert.equal((await upload(bytes, 'image/png', {})).status, 401);
  assert.equal((await upload(bytes, 'image/jpeg')).status, 415);
  assert.equal((await upload(bytes.subarray(0, 32), 'image/png')).status, 415);
  assert.equal(
    (await upload(Buffer.alloc(5 * 1024 * 1024 + 1), 'image/png')).status,
    413,
  );
  for (const [format, type] of [
    ['jpeg', 'image/jpeg'],
    ['webp', 'image/webp'],
    ['png', 'image/png'],
  ]) {
    const image = await sharp(pixels).toFormat(format).toBuffer();
    assert.equal((await upload(image, type)).status, 200);
    assert.equal(
      (await call('/profile/avatar', session)).headers.get('content-type'),
      type,
    );
  }
  const before = await readdir(media);
  assert.equal(before.length, 1);
  assert.match(before[0], /^[0-9a-f]{32}\.png$/);
  const other = await login(address('staff'));
  assert.equal((await call('/profile/avatar', other)).status, 404);
  assert.equal((await call('/profile/avatar', {})).status, 401);

  failStorageWrite = true;
  try {
    assert.equal((await upload(bytes, 'image/png')).status, 500);
  } finally {
    failStorageWrite = false;
  }
  assert.deepEqual(await readdir(media), before);
  assert.equal((await call('/profile/avatar', session)).status, 200);
  failMetadataUpdate = true;
  try {
    assert.equal((await upload(bytes, 'image/png')).status, 401);
  } finally {
    failMetadataUpdate = false;
  }
  assert.deepEqual(await readdir(media), before);
  const fresh = await login(address('resident'), newPassword);
  firstCookie = fresh.cookie;
  residentCsrf = fresh.csrf;
});

test('pending email, cross-account denial, duplicate-confirmation rollback and session revocation', async () => {
  const session = { cookie: firstCookie, csrf: residentCsrf };
  const target = address('changed');
  assert.equal(
    (await post('/profile/email-change', { email: target }, session)).status,
    202,
  );
  const stale = await tokenFor(target);
  assert.equal(
    (await post('/profile/email-change', { email: target }, session)).status,
    202,
  );
  const token = await tokenFor(target);
  const profile = await data(await call('/profile', session));
  assert.equal(profile.email, address('resident'));
  assert.equal(profile.pendingEmail.email, target);
  assert.equal(
    (await post('/profile/email-change/verify', { token: stale }, session))
      .status,
    422,
  );
  const other = await login(address('staff'));
  assert.equal(
    (await post('/profile/email-change/verify', { token }, other)).status,
    422,
  );
  const duplicate = await fixture('changed', 'Resident');
  assert.equal(
    (await post('/profile/email-change/verify', { token }, session)).status,
    409,
  );
  assert.equal(
    (await data(await call('/profile', session))).email,
    address('resident'),
  );
  await migrator.query('DELETE FROM public.users WHERE id = $1', [duplicate]);
  const confirmed = await post(
    '/profile/email-change/verify',
    { token },
    session,
  );
  assert.equal(confirmed.status, 200);
  assert.match(confirmed.headers.get('set-cookie'), /Expires=Thu, 01 Jan 1970/);
  assert.equal((await call('/auth/me', session)).status, 401);
  replacement = await login(target, newPassword);
  assert.equal(
    (await post('/profile/email-change/verify', { token }, replacement)).status,
    422,
  );
});

test('first-admin CLI, admin race, fail-closed Staff deactivation and stale cookies after reactivation', async () => {
  const cli = spawnSync(
    process.execPath,
    ['--env-file=.env.test', 'src/config/bootstrap-admin.js'],
    {
      input: JSON.stringify({
        name: 'First administrator',
        email: address('bootstrap'),
        password,
      }),
      encoding: 'utf8',
    },
  );
  assert.equal(cli.status, 0);
  const repeated = spawnSync(
    process.execPath,
    ['--env-file=.env.test', 'src/config/bootstrap-admin.js'],
    {
      input: JSON.stringify({
        name: 'Other administrator',
        email: address('bootstrap2'),
        password,
      }),
      encoding: 'utf8',
    },
  );
  assert.equal(repeated.status, 1);
  assert.doesNotMatch(cli.stdout + cli.stderr, new RegExp(password));
  administrator = await login(address('bootstrap'));
  const secondId = await fixture('second-admin', 'Admin');
  const second = await login(address('second-admin'));
  assert.equal(
    (
      await call(
        '/users?role=Resident&active=true&page=1&limit=2',
        administrator,
      )
    ).status,
    200,
  );
  assert.equal(
    (
      await patch(
        `/users/${administrator.account.id}/active`,
        { active: false },
        administrator,
      )
    ).status,
    409,
  );
  const staff = await login(address('staff'));
  assert.equal(
    (
      await patch(
        `/users/${staff.account.id}/active`,
        { active: false },
        administrator,
      )
    ).status,
    409,
  );
  assert.equal((await call('/auth/me', staff)).status, 200);
  assert.equal(
    (await patch(`/users/${resident}/active`, { active: false }, administrator))
      .status,
    200,
  );
  assert.equal((await call('/auth/me', replacement)).status, 401);
  assert.equal(
    (
      await post('/auth/login', {
        email: address('changed'),
        password: newPassword,
      })
    ).status,
    401,
  );
  assert.equal(
    (await patch(`/users/${resident}/active`, { active: true }, administrator))
      .status,
    200,
  );
  assert.equal((await call('/auth/me', replacement)).status, 401);
  await login(address('changed'), newPassword);
  const race = await Promise.all([
    patch(`/users/${secondId}/active`, { active: false }, administrator),
    patch(
      `/users/${administrator.account.id}/active`,
      { active: false },
      second,
    ),
  ]);
  assert.deepEqual(race.map((response) => response.status).sort(), [200, 401]);
  const {
    rows: [{ count }],
  } = await migrator.query(
    `
    SELECT count(*)::int AS count FROM public.users u JOIN public.roles r ON r.id = u.role_id
    WHERE u.is_active AND u.email_verified_at IS NOT NULL AND r.name = 'Admin' AND u.email LIKE $1
  `,
    [`${tag}-%`],
  );
  assert.equal(count, 1);
  await assert.rejects(
    pool.query('UPDATE public.audit_logs SET details = NULL'),
    { code: '42501' },
  );
});

test('throttling covers approved IP and normalized-account scopes with retry guidance', async () => {
  const operations = {
    login: ['/auth/login', { email: address('login-limit'), password }],
    register: [
      '/auth/register',
      { email: address('signup-limit'), password, name: 'Fixture' },
    ],
    resend: ['/auth/resend-verification', { email: address('resend-limit') }],
    forgot: ['/auth/forgot-password', { email: address('forgot-limit') }],
    reset: [
      '/auth/reset-password',
      { password, token: randomBytes(32).toString('base64url') },
    ],
  };
  async function prime(flow, scope, value, count) {
    const key = createHmac('sha256', security.key)
      .update(
        `fixitnow/rate/v1:${flow}:${scope}:${scope === 'ip' ? scopedIp(value) : value}`,
      )
      .digest();
    await migrator.query(
      `
      INSERT INTO public.auth_rate_limits (key, hits, expires_at) VALUES ($1, $2, $3)
      ON CONFLICT (key) DO UPDATE SET hits = EXCLUDED.hits, expires_at = EXCLUDED.expires_at
    `,
      [key, count, new Date(now + 60000)],
    );
  }
  let counter = 100;
  for (const [flow, [path, input]] of Object.entries(operations)) {
    const ip = `192.0.2.${counter++}`;
    await prime(flow, 'ip', ip, authLimits[flow][0]);
    const response = await post(path, input, { ip });
    assert.equal(response.status, 429);
    assert.ok(Number(response.headers.get('retry-after')) > 0);
    if (flow !== 'reset') {
      await prime(flow, 'account', input.email, authLimits[flow][1]);
      const denied = await post(
        path,
        { ...input, email: input.email.toUpperCase() },
        { ip: `192.0.2.${counter++}` },
      );
      assert.equal(denied.status, 429);
    }
  }
  const email = address('changed');
  await post('/auth/forgot-password', { email }, { ip: '192.0.2.212' });
  const token = await tokenFor(email);
  await prime('reset', 'account', email, authLimits.reset[1]);
  assert.equal(
    (
      await post(
        '/auth/reset-password',
        { token, password },
        { ip: '192.0.2.211' },
      )
    ).status,
    429,
  );
});

test('SMTP failure has generic response parity and sanitized correlation evidence', async () => {
  mail.setReject(true);
  const failed = await post(
    '/auth/forgot-password',
    { email: address('changed') },
    { ip: '192.0.2.230' },
  );
  const unknown = await post(
    '/auth/forgot-password',
    { email: address('absent') },
    { ip: '192.0.2.230' },
  );
  assert.equal(failed.status, 200);
  assert.equal(unknown.status, 200);
  assert.deepEqual(await failed.json(), await unknown.json());
  const correlationId = failed.headers.get('x-correlation-id');
  for (
    let attempt = 0;
    attempt < 300 &&
    !log.some(
      (entry) =>
        entry.event === 'identity_mail_failed' &&
        entry.correlationId === correlationId,
    );
    attempt++
  ) {
    await setTimeout(20);
  }
  assert.ok(
    log.some(
      (entry) =>
        entry.event === 'identity_mail_failed' &&
        entry.correlationId === correlationId,
    ),
  );
  assert.doesNotMatch(
    JSON.stringify(log),
    /Synthetic provider rejection|synthetic-private-storage-failure|@example\.test|#token/,
  );
  mail.setReject(false);
  assert.equal(
    (
      await post(
        '/auth/forgot-password',
        { email: address('changed') },
        { ip: '192.0.2.230' },
      )
    ).status,
    200,
  );
  await tokenFor(address('changed'));

  const pending = address('mail-resend');
  const registration = await post('/auth/register', {
    email: pending,
    password,
    name: 'Pending mail fixture',
  });
  assert.equal(registration.status, 201);
  const original = await tokenFor(pending);
  mail.setReject(true);
  try {
    const rejected = await post('/auth/resend-verification', {
      email: pending,
    });
    for (const email of [address('absent'), address('changed')]) {
      const genericResponse = await post('/auth/resend-verification', {
        email,
      });
      assert.equal(genericResponse.status, 200);
      assert.equal(
        (await data(genericResponse)).message,
        'If the account is eligible, an email will be sent.',
      );
    }
    assert.equal(rejected.status, 200);
    assert.equal(
      (await data(rejected)).message,
      'If the account is eligible, an email will be sent.',
    );
    const id = rejected.headers.get('x-correlation-id');
    for (
      let attempt = 0;
      attempt < 300 &&
      !log.some(
        (entry) =>
          entry.event === 'identity_mail_failed' && entry.correlationId === id,
      );
      attempt++
    ) {
      await setTimeout(20);
    }
    assert.ok(
      log.some(
        (entry) =>
          entry.event === 'identity_mail_failed' && entry.correlationId === id,
      ),
    );
  } finally {
    mail.setReject(false);
  }
  assert.equal(
    (await post('/auth/resend-verification', { email: pending })).status,
    200,
  );
  const substitute = await tokenFor(pending);
  assert.equal(
    (await post('/auth/verify-email', { token: original })).status,
    422,
  );
  assert.equal(
    (await post('/auth/verify-email', { token: substitute })).status,
    200,
  );
});
