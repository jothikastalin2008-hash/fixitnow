import pg from 'pg';
import { safeDatabaseCode } from '../utils/log.js';

export function createPool(config, log) {
  const pool = new pg.Pool({
    ...config,
    max: 10,
    connectionTimeoutMillis: 3000,
    statement_timeout: 30000,
    idle_in_transaction_session_timeout: 30000,
    options: '-c timezone=UTC',
  });
  pool.on('error', (error) =>
    log({
      level: 'error',
      event: 'database_idle_client_error',
      code: safeDatabaseCode(error),
    }),
  );
  return pool;
}

export async function withClient(pool, operation) {
  const client = await pool.connect();
  let discard = false;
  try {
    return await operation(client);
  } catch (error) {
    discard = true;
    throw error;
  } finally {
    client.release(discard);
  }
}

export function transactionFor(pool) {
  return (operation) =>
    withClient(pool, async (db) => {
      await db.query('BEGIN');
      try {
        const result = await operation(db);
        await db.query('COMMIT');
        return result;
      } catch (error) {
        await db.query('ROLLBACK');
        throw error;
      }
    });
}

export async function checkDatabase(client) {
  const {
    rows: [settings],
  } = await client.query(`
    SELECT current_setting('server_version_num')::int AS version,
           current_setting('server_encoding') AS encoding
  `);
  if (settings.version < 170000 || settings.encoding !== 'UTF8') {
    throw new Error(
      'Database must be PostgreSQL 17 or later with UTF-8 encoding',
    );
  }
}

export async function checkRuntimeRole(client) {
  await checkDatabase(client);
  const {
    rows: [access],
  } = await client.query(`
    SELECT rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls AS elevated,
           has_database_privilege(current_database(), 'CREATE') AS database_create,
           has_schema_privilege('public', 'CREATE') AS schema_create,
           has_schema_privilege('public', 'USAGE') AS schema_usage
    FROM pg_roles WHERE rolname = current_user
  `);
  if (
    access.elevated ||
    access.database_create ||
    access.schema_create ||
    !access.schema_usage
  ) {
    throw new Error(
      'Runtime database role must have schema usage and restricted privileges',
    );
  }
}
