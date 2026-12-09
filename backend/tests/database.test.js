import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { connect } from 'node:net';
import { mkdtemp, rm, cp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { createInterface } from 'node:readline';
import { checkRuntimeRole, createPool, withClient } from '../src/config/db.js';
import { readDatabaseConfig } from '../src/config/env.js';
import { migrate } from '../src/config/migrate.js';

test('PostgreSQL migration order, retry, least privilege, and rollback', async () => {
  assert.equal(process.env.NODE_ENV, 'test');
  const runtime = createPool(readDatabaseConfig(), () => {});
  const migrator = createPool(
    readDatabaseConfig(process.env, { migration: true }),
    () => {},
  );
  const fixture = await mkdtemp(join(tmpdir(), 'fixitnow-migrations-'));
  try {
    const {
      rows: [{ name }],
    } = await migrator.query('SELECT current_database() AS name');
    assert.equal(name, process.env.DB_NAME);
    assert.match(name, /_test$/);
    const [first, second] = await Promise.all([
      migrate(migrator),
      migrate(migrator),
    ]);
    assert.ok(first.length === 0 || second.length === 0);
    assert.deepEqual(await migrate(migrator), []);
    const { rows } = await migrator.query(
      'SELECT filename FROM fixitnow_meta.migrations ORDER BY filename',
    );
    assert.deepEqual(
      rows.map(({ filename }) => filename),
      [
        '0001_public_schema.sql',
        '0002_identity.sql',
        '0003_auth_rate_limits.sql',
      ],
    );

    await withClient(runtime, checkRuntimeRole);
    await assert.rejects(
      withClient(runtime, (client) =>
        client.query('SELECT * FROM fixitnow_meta.migrations'),
      ),
      { code: '42501' },
    );
    assert.equal(runtime.idleCount, runtime.totalCount);
    assert.equal((await runtime.query('SELECT 1 AS alive')).rows[0].alive, 1);

    await cp(new URL('../../database/migrations/', import.meta.url), fixture, {
      recursive: true,
    });
    await writeFile(
      join(fixture, '0004_smoke_table.sql'),
      'CREATE TABLE public.module_01_smoke (value int);',
    );
    await writeFile(join(fixture, '0005_smoke_failure.sql'), 'SELECT 1 / 0;');
    await assert.rejects(migrate(migrator, pathToFileURL(fixture + sep)), {
      code: '22012',
    });
    assert.equal(migrator.idleCount, migrator.totalCount);
    const {
      rows: [check],
    } = await migrator.query(`
      SELECT to_regclass('public.module_01_smoke') AS smoke_table,
             (SELECT count(*)::int FROM fixitnow_meta.migrations) AS migration_count
    `);
    assert.deepEqual(check, { smoke_table: null, migration_count: 3 });
  } finally {
    await Promise.all([runtime.end(), migrator.end()]);
    await rm(fixture, { recursive: true, force: true });
  }
});

test(
  'shutdown drains an HTTP request with a checked-out PostgreSQL client and the process exits',
  { timeout: 10000 },
  async () => {
    assert.equal(process.env.NODE_ENV, 'test');
    const child = fork(new URL('./fixtures/draining-api.js', import.meta.url), {
      execArgv: [],
      silent: true,
    });
    const exited = once(child, 'exit');
    const lines = createInterface({ input: child.stdout });
    const logs = [];
    const stopping = Promise.withResolvers();
    lines.on('line', (line) => {
      const record = JSON.parse(line);
      logs.push(record);
      if (record.event === 'shutdown_started') stopping.resolve();
    });
    const probe = createPool(readDatabaseConfig(), () => {});
    try {
      const [{ port }] = await once(child, 'message');
      const request = fetch(`http://127.0.0.1:${port}/api/v1/hold`);
      const [{ pid }] = await once(child, 'message');
      // Windows child.kill forcibly terminates the process. Inject its signal event over IPC there.
      if (process.platform === 'win32') child.send('drain');
      else child.kill('SIGTERM');
      await stopping.promise;
      const [error] = await once(connect({ host: '127.0.0.1', port }), 'error');
      assert.equal(error.code, 'ECONNREFUSED');
      const openSession = await probe.query(
        'SELECT pid FROM pg_stat_activity WHERE pid = $1',
        [pid],
      );
      assert.equal(openSession.rowCount, 1);
      child.send('release');
      const response = await request;
      assert.deepEqual(await response.json(), { data: { pid } });
      assert.equal(response.status, 200);
      assert.deepEqual(await exited, [0, null]);
      assert.ok(
        logs.some(
          ({ event, poolClosed }) =>
            event === 'shutdown_completed' && poolClosed,
        ),
      );
      const closedSession = await probe.query(
        'SELECT pid FROM pg_stat_activity WHERE pid = $1',
        [pid],
      );
      assert.equal(closedSession.rowCount, 0);
    } finally {
      lines.close();
      if (child.exitCode === null) child.kill('SIGKILL');
      await probe.end();
    }
  },
);
