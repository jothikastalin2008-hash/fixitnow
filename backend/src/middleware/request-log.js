import { randomUUID } from 'node:crypto';
import { METHODS } from 'node:http';

export function requestLog(log) {
  return (req, res, next) => {
    const correlationId = randomUUID();
    const start = performance.now();
    res.locals.correlationId = correlationId;
    res.set('X-Correlation-ID', correlationId);

    res.once('close', () => {
      log({
        level: 'info',
        event: 'http_request',
        correlationId,
        method: METHODS.includes(req.method) ? req.method : 'OTHER',
        route: res.locals.route || '[unmatched]',
        status: res.writableFinished ? res.statusCode : null,
        aborted: !res.writableFinished,
        durationMs: Math.round((performance.now() - start) * 100) / 100,
      });
    });

    next();
  };
}
