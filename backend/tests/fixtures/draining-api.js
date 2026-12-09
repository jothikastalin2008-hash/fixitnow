import express from 'express';
import { createApp } from '../../src/app.js';
import { createPool, withClient } from '../../src/config/db.js';
import { readDatabaseConfig, readHttpConfig } from '../../src/config/env.js';
import {
  createShutdown,
  listen,
  registerShutdownSignals,
} from '../../src/server.js';
import { log } from '../../src/utils/log.js';

const config = readHttpConfig();
const pool = createPool(readDatabaseConfig(), log);
const release = Promise.withResolvers();

process.on('message', (message) => {
  if (message === 'drain') process.emit('SIGINT', 'SIGINT');
  if (message === 'release') {
    process.disconnect();
    release.resolve();
  }
});

const routes = express.Router();
routes.get('/hold', async (_req, res) => {
  res.locals.route = '/api/v1/hold';
  const pid = await withClient(pool, async (client) => {
    const { rows } = await client.query('SELECT pg_backend_pid() AS pid');
    process.send({ pid: rows[0].pid });
    await release.promise;
    return rows[0].pid;
  });
  res.json({ data: { pid } });
});

const server = await listen(createApp({ config, log, featureRoutes: routes }), {
  host: '127.0.0.1',
  port: 0,
});
registerShutdownSignals(createShutdown({ server, pool, graceMs: 5000, log }));
process.send({ port: server.address().port });
