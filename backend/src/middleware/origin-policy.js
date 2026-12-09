import cors from 'cors';
import { sendError } from './errors.js';

export function originPolicy(config) {
  // Health is the only cross-origin operation in Module 01.
  const methods = ['GET', 'HEAD'];
  const allow = cors({
    origin: config.corsOrigins,
    credentials: config.corsCredentials,
    methods,
    allowedHeaders: [],
    exposedHeaders: ['X-Correlation-ID'],
    maxAge: 600,
  });

  return (req, res, next) => {
    const origin = req.get('Origin');
    res.vary('Origin');
    if (!origin || origin === config.appOrigin) return next();

    const requestedMethod = req.get('Access-Control-Request-Method');
    const preflight = req.method === 'OPTIONS' && requestedMethod;
    if (preflight) {
      res.vary('Access-Control-Request-Method');
      res.vary('Access-Control-Request-Headers');
    }
    if (
      !config.corsOrigins.includes(origin) ||
      req.path !== '/health' ||
      !methods.includes(preflight ? requestedMethod : req.method) ||
      (preflight && req.get('Access-Control-Request-Headers')?.trim())
    ) {
      return sendError(res, 403);
    }
    return allow(req, res, next);
  };
}
