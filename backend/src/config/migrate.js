import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { checkDatabase, createPool, withClient } from './db.js';
import { readDatabaseConfig } from './env.js';
import { log, safeDatabaseCode } from '../utils/log.js';

const migrationDirectory = new URL(
  '../../../database/migrations/',
  import.meta.url,
);

export async function migrate(pool, directory = migrationDirectory) {
  const filenames = (await readdir(directory))
    .filter((name) => name.endsWith('.sql'))
    .sort();
  const versions = new Set();
  const migrations = [];
  for (const filename of filenames) {
    const version = /^([0-9]{4})_[a-z0-9_]+\.sql$/.exec(filename)?.[1];
    if (!version || versions.has(version))
      throw new Error('Invalid or duplicate migration version');
    versions.add(version);
    // Normalize line endings so a Windows checkout records the same digest as CI.
    const sql = (await readFile(new URL(filename, directory), 'utf8')).replace(
      /\r\n/g,
      '\n',
    );
    migrations.push({
      filename,
      sql,
      digest: createHash('sha256').update(sql).digest('hex'),
    });
  }

  return withClient(pool, async (client) => {
    await checkDatabase(client);
    await client.query('BEGIN');
    try {
      await client.query('SELECT pg_advisory_xact_lock($1)', [17001001]);
      await client.query(
        "SELECT set_config('fixitnow.runtime_role', $1, true)",
        [process.env.DB_USER || ''],
      );
      await client.query(`
        CREATE SCHEMA IF NOT EXISTS fixitnow_meta;
        REVOKE ALL ON SCHEMA fixitnow_meta FROM PUBLIC;
        CREATE TABLE IF NOT EXISTS fixitnow_meta.migrations (
          filename text PRIMARY KEY,
          digest text NOT NULL,
          applied_at timestamptz(3) NOT NULL DEFAULT now()
        )
      `);
      const { rows } = await client.query(
        'SELECT filename, digest FROM fixitnow_meta.migrations ORDER BY filename COLLATE "C"',
      );
      if (
        rows.some(
          (row, index) =>
            row.filename !== migrations[index]?.filename ||
            row.digest !== migrations[index]?.digest,
        )
      ) {
        throw new Error(
          'Applied migration history differs from the ordered files',
        );
      }
      const applied = [];
      for (const { filename, sql, digest } of migrations.slice(rows.length)) {
        await client.query(sql);
        await client.query(
          'INSERT INTO fixitnow_meta.migrations (filename, digest) VALUES ($1, $2)',
          [filename, digest],
        );
        applied.push(filename);
      }
      await client.query('COMMIT');
      return applied;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  });
}

async function main() {
  let pool;
  let stage = 'configuration';
  try {
    pool = createPool(
      readDatabaseConfig(process.env, { migration: true }),
      log,
    );
    stage = 'migration';
    const applied = await migrate(pool);
    log({ level: 'info', event: 'migrations_completed', applied });
  } catch (error) {
    log({
      level: 'error',
      event: 'migration_failed',
      stage,
      message: stage === 'configuration' ? error.message : undefined,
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
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await main();
