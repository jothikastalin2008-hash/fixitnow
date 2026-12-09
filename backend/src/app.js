import express from 'express';
import helmet from 'helmet';
import { requestLog } from './middleware/request-log.js';
import { originPolicy } from './middleware/origin-policy.js';
import { errorHandler, sendError } from './middleware/errors.js';
import { health, healthPath } from './routes/health.js';

export function createApp({ config, log, featureRoutes = express.Router() }) {
  const app = express();
  app.disable('x-powered-by');
  app.enable('case sensitive routing');
  app.enable('strict routing');
  if (config.trustLoopbackProxy) app.set('trust proxy', 'loopback');
  app.use(requestLog(log));
  app.use(
    helmet({
      strictTransportSecurity: config.https ? { maxAge: 31536000 } : false,
      xFrameOptions: { action: 'deny' },
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'none'"],
          baseUri: ["'none'"],
          frameAncestors: ["'none'"],
          formAction: ["'none'"],
          ...(config.https && { upgradeInsecureRequests: [] }),
        },
      },
    }),
  );
  app.use((req, res, next) => {
    if (req.path === healthPath) res.locals.route = healthPath;
    next();
  });
  app.use(originPolicy(config));
  app.get(healthPath, health);
  app.use('/api/v1', express.json({ limit: '64kb' }), featureRoutes);
  app.use((_req, res) => sendError(res, 404));
  app.use(errorHandler(log));
  return app;
}
