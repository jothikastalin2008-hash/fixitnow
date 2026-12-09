import { isIP } from 'node:net';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validEmail } from '../utils/identity-values.js';

export function bcryptCost(env = process.env) {
  const cost = Number(env.BCRYPT_COST || 12);
  if (!Number.isInteger(cost) || cost < 10 || cost > 15)
    throw new Error('BCRYPT_COST must be 10–15');
  return cost;
}

export function readIdentityConfig(env, http) {
  const encoded = env.JWT_SECRET || '';
  const key = Buffer.from(encoded, 'base64url');
  if (
    key.length < 32 ||
    key.length > 128 ||
    key.toString('base64url') !== encoded
  ) {
    throw new Error(
      'JWT_SECRET must be 32–128 random bytes in unpadded base64url',
    );
  }

  const host = env.SMTP_HOST || '';
  const port = Number(env.SMTP_PORT);
  const security = env.SMTP_SECURITY;
  const user = env.SMTP_USER || '';
  const pass = env.SMTP_PASSWORD || '';
  const from = env.SMTP_FROM || '';
  if (
    (!isIP(host) && !/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/i.test(host)) ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    !validEmail(from) ||
    Boolean(user) !== Boolean(pass) ||
    !['tls', 'starttls', 'local'].includes(security)
  ) {
    throw new Error(
      'Configure SMTP_HOST, SMTP_PORT, SMTP_SECURITY and SMTP_FROM with matching optional credentials',
    );
  }
  if (
    security === 'local' &&
    (env.NODE_ENV === 'production' ||
      !['127.0.0.1', '::1'].includes(host) ||
      user)
  ) {
    throw new Error(
      'Unencrypted SMTP is limited to an unauthenticated loopback development fixture',
    );
  }
  const storage = env.PRIVATE_MEDIA_DIR || '';
  const workspace = fileURLToPath(new URL('../../../', import.meta.url));
  const fromWorkspace = relative(workspace, resolve(storage));
  if (
    !isAbsolute(storage) ||
    (fromWorkspace !== '..' &&
      !fromWorkspace.startsWith(`..${sep}`) &&
      !isAbsolute(fromWorkspace))
  ) {
    throw new Error(
      'PRIVATE_MEDIA_DIR must be an absolute path outside the repository',
    );
  }
  return {
    key,
    issuer: http.appOrigin,
    audience: 'fixitnow-web',
    cost: bcryptCost(env),
    storage,
    smtp: { host, port, security, user, pass, from },
  };
}
