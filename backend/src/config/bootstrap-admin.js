import { readFileSync } from 'node:fs';
import { createPool, transactionFor } from './db.js';
import { readDatabaseConfig } from './env.js';
import { bcryptCost } from './identity-env.js';
import { bootstrapAdmin } from '../services/admin-accounts.js';
import { log, safeDatabaseCode } from '../utils/log.js';
import {
  acceptablePassword,
  normalizeEmail,
  validEmail,
  validName,
} from '../utils/identity-values.js';
import bcrypt from 'bcryptjs';

let pool;
try {
  if (process.stdin.isTTY || process.argv.length !== 2) {
    throw new Error(
      'Supply bootstrap JSON through redirected standard input from a protected secret source.',
    );
  }
  const { name, email, password } = JSON.parse(readFileSync(0, 'utf8'));
  const normalized = typeof email === 'string' ? normalizeEmail(email) : '';
  if (
    !validName(name) ||
    !validEmail(normalized) ||
    !acceptablePassword(password)
  ) {
    throw new Error('Supply valid bootstrap account fields.');
  }
  pool = createPool(readDatabaseConfig(process.env, { migration: true }), log);
  const hash = await bcrypt.hash(password, bcryptCost());
  const id = await bootstrapAdmin(transactionFor(pool), {
    name: name.trim(),
    email: normalized,
    hash,
  });
  log({ level: 'info', event: 'admin_bootstrapped', id });
} catch (error) {
  log({
    level: 'error',
    event: 'admin_bootstrap_failed',
    status: error.status,
    code: safeDatabaseCode(error),
  });
  process.exitCode = 1;
} finally {
  if (pool) await pool.end();
}
