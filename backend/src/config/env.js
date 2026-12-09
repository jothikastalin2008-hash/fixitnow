function integer(value, fallback, name, min, max) {
  const number = Number(value || fallback);
  if (!Number.isSafeInteger(number) || number < min || number > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max}`);
  }
  return number;
}

function origin(value, name, secure = false) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must contain full HTTP origins`);
  }
  const protocols = secure ? ['https:'] : ['https:', 'http:'];
  if (
    url.origin !== value ||
    !protocols.includes(url.protocol) ||
    url.hostname.includes('*')
  ) {
    throw new Error(
      `${name} must contain full ${secure ? 'HTTPS' : 'HTTP(S)'} origins`,
    );
  }
  return url.origin;
}

export function readHttpConfig(env = process.env) {
  const mode = env.NODE_ENV || 'development';
  if (!['development', 'test', 'production'].includes(mode)) {
    throw new Error('NODE_ENV must be development, test, or production');
  }
  const production = mode === 'production';
  const appOrigin = origin(
    env.APP_ORIGIN || (production ? '' : 'http://localhost:5173'),
    'APP_ORIGIN',
    production,
  );
  const corsOrigins = (env.CORS_ORIGINS || '')
    .split(',')
    .map((entry) => entry.trim());
  const origins =
    corsOrigins.length === 1 && !corsOrigins[0]
      ? []
      : corsOrigins.map((entry) => origin(entry, 'CORS_ORIGINS'));
  const credentials = env.CORS_CREDENTIALS || 'false';
  if (
    !['true', 'false'].includes(credentials) ||
    (credentials === 'true' && !origins.length)
  ) {
    throw new Error(
      'CORS_CREDENTIALS requires an explicit allowlist when enabled',
    );
  }
  if (production && origins.length)
    throw new Error('Production requires same-origin access');
  const host = env.HOST || '127.0.0.1';
  if (!/^[\w.:-]+$/.test(host) || host.includes('_'))
    throw new Error('HOST must be a hostname or IP address');
  const trustLoopbackProxy = env.TRUST_LOOPBACK_PROXY || 'false';
  if (!['true', 'false'].includes(trustLoopbackProxy))
    throw new Error('TRUST_LOOPBACK_PROXY must be true or false');

  return {
    host,
    port: integer(env.PORT, 3000, 'PORT', 1, 65535),
    appOrigin,
    trustLoopbackProxy: trustLoopbackProxy === 'true',
    corsOrigins: origins,
    corsCredentials: credentials === 'true',
    https: new URL(appOrigin).protocol === 'https:',
    shutdownGraceMs: integer(
      env.SHUTDOWN_GRACE_MS,
      10000,
      'SHUTDOWN_GRACE_MS',
      100,
      120000,
    ),
  };
}

export function readDatabaseConfig(
  env = process.env,
  { migration = false } = {},
) {
  const userKey = migration ? 'MIGRATION_DB_USER' : 'DB_USER';
  const passwordKey = migration ? 'MIGRATION_DB_PASSWORD' : 'DB_PASSWORD';
  for (const key of ['DB_HOST', 'DB_NAME', userKey, passwordKey]) {
    if (!env[key]?.trim()) throw new Error(`${key} is required`);
  }
  if (migration && env.DB_USER === env.MIGRATION_DB_USER) {
    throw new Error('Migration and runtime database roles must differ');
  }
  const mode = env.NODE_ENV || 'development';
  if (!['development', 'test', 'production'].includes(mode))
    throw new Error('Invalid NODE_ENV');
  if (env.DB_NAME.endsWith('_test') !== (mode === 'test')) {
    throw new Error(
      'Use a database ending in _test exclusively with NODE_ENV=test',
    );
  }
  const ssl = env.DB_SSL || 'disable';
  if (
    !['disable', 'verify'].includes(ssl) ||
    (mode === 'production' && ssl !== 'verify')
  ) {
    throw new Error(
      'DB_SSL must be disable or verify, and production requires verify',
    );
  }
  return {
    host: env.DB_HOST,
    port: integer(env.DB_PORT, 5432, 'DB_PORT', 1, 65535),
    database: env.DB_NAME,
    user: env[userKey],
    password: env[passwordKey],
    ssl: ssl === 'verify' ? { rejectUnauthorized: true } : false,
  };
}
