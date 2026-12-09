import { createPool, checkRuntimeRole, withClient } from './db.js';
import { readDatabaseConfig } from './env.js';
import { log, safeDatabaseCode } from '../utils/log.js';

let pool;
try {
  pool = createPool(readDatabaseConfig(), log);
  await withClient(pool, checkRuntimeRole);
  log({ level: 'info', event: 'database_check_passed' });
} catch (error) {
  log({
    level: 'error',
    event: 'database_check_failed',
    code: safeDatabaseCode(error),
  });
  process.exitCode = 1;
} finally {
  if (pool) {
    try {
      await pool.end();
    } catch (error) {
      log({
        level: 'error',
        event: 'database_cleanup_failed',
        code: safeDatabaseCode(error),
      });
      process.exitCode = 1;
    }
  }
}
