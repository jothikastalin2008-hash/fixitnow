import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { createApp } from './app.js';
import { checkRuntimeRole, createPool, withClient } from './config/db.js';
import { readDatabaseConfig, readHttpConfig } from './config/env.js';
import { identityRoutes } from './config/identity.js';
import { readIdentityConfig } from './config/identity-env.js';
import { log, safeDatabaseCode } from './utils/log.js';

export async function listen(app, { host, port }) {
  const server = createServer(
    {
      requestTimeout: 30000,
      headersTimeout: 10000,
      keepAliveTimeout: 5000,
    },
    (req, res) => {
      if (!server.listening) {
        res.writeHead(503, { Connection: 'close' }).end();
        return;
      }
      res.once('finish', () => {
        if (!server.listening)
          setImmediate(() => server.closeIdleConnections());
      });
      app(req, res);
    },
  );

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      server.off('error', reject);
      resolve();
    });
  });
  return server;
}

export function createShutdown({ server, pool, graceMs, log }) {
  let shutdown;
  return (signal) => {
    shutdown ??= drain(signal);
    return shutdown;
  };

  async function drain(signal) {
    let timer;
    let poolClosed;
    const closePool = () =>
      (poolClosed ??= Promise.resolve().then(() => pool.end()));
    const closeHttp = new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    const cleanup = closeHttp.finally(closePool);
    log({ level: 'info', event: 'shutdown_started', signal });

    try {
      await Promise.race([
        cleanup,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('timeout')), graceMs);
        }),
      ]);
      log({ level: 'info', event: 'shutdown_completed', poolClosed: true });
      return 0;
    } catch (error) {
      server.closeAllConnections();
      closePool().catch(() => {});
      log({
        level: 'error',
        event: 'shutdown_failed',
        reason:
          error.message === 'timeout'
            ? 'grace_period_elapsed'
            : 'cleanup_failed',
        code: safeDatabaseCode(error),
      });
      return 1;
    } finally {
      clearTimeout(timer);
    }
  }
}

export function registerShutdownSignals(shutdown) {
  const onSignal = async (signal) => {
    const code = await shutdown(signal);
    if (code) {
      // Outstanding sockets can keep the event loop alive past the deadline.
      process.stderr.write('', () => process.exit(code));
      return;
    }
    process.off('SIGINT', onSignal);
    process.off('SIGTERM', onSignal);
    process.exitCode = 0;
  };
  process.on('SIGINT', onSignal);
  process.on('SIGTERM', onSignal);
}

async function main() {
  let pool;
  let stage = 'configuration';
  try {
    const config = readHttpConfig();
    const database = readDatabaseConfig();
    const identity = readIdentityConfig(process.env, config);
    stage = 'database';
    pool = createPool(database, log);
    await withClient(pool, checkRuntimeRole);
    stage = 'identity';
    const featureRoutes = await identityRoutes({
      pool,
      log,
      config: identity,
      appOrigin: config.appOrigin,
    });
    stage = 'listen';
    const server = await listen(
      createApp({ config, log, featureRoutes }),
      config,
    );
    const shutdown = createShutdown({
      server,
      pool,
      graceMs: config.shutdownGraceMs,
      log,
    });

    registerShutdownSignals(shutdown);
    log({ level: 'info', event: 'api_listening', port: config.port });
  } catch (error) {
    log({
      level: 'error',
      event: 'startup_failed',
      stage,
      message: stage === 'configuration' ? error.message : undefined,
      code: safeDatabaseCode(error),
    });
    if (pool) {
      try {
        await pool.end();
      } catch (cleanupError) {
        log({
          level: 'error',
          event: 'database_cleanup_failed',
          code: safeDatabaseCode(cleanupError),
        });
      }
    }
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await main();
