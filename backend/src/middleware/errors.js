import { IdentityError } from '../utils/identity-error.js';

const responses = {
  400: ['BAD_REQUEST', 'The request is malformed.'],
  401: ['UNAUTHENTICATED', 'Sign in to continue.'],
  403: ['FORBIDDEN', 'This request is forbidden.'],
  404: ['NOT_FOUND', 'The requested resource was not found.'],
  409: ['CONFLICT', 'The request conflicts with the current state.'],
  413: ['PAYLOAD_TOO_LARGE', 'The request exceeds the size limit.'],
  415: ['UNSUPPORTED_MEDIA_TYPE', 'The request format is unsupported.'],
  422: ['VALIDATION_ERROR', 'Check the highlighted fields.'],
  429: ['TOO_MANY_REQUESTS', 'Try again later.'],
  500: ['INTERNAL_ERROR', 'An unexpected server error occurred.'],
};

export function sendError(res, status, details = {}) {
  const [defaultCode, defaultMessage] = responses[status];
  const {
    code = defaultCode,
    message = defaultMessage,
    fields,
    retryAfter,
  } = details;
  if (retryAfter) res.set('Retry-After', String(retryAfter));
  res.status(status).json({
    error: { code, message, fields, correlationId: res.locals.correlationId },
  });
}

export function errorHandler(log) {
  return (error, _req, res, _next) => {
    const status =
      Object.hasOwn(responses, error.status) && Number.isInteger(error.status)
        ? error.status
        : 500;
    if (status === 500) {
      log({
        level: 'error',
        event: 'http_error',
        correlationId: res.locals.correlationId,
        route: res.locals.route || '[unmatched]',
        status,
        code: 'INTERNAL_ERROR',
      });
    }
    // Avoid Express's default logger, which can emit an unredacted stack.
    if (res.headersSent) {
      res.destroy();
      return;
    }
    sendError(
      res,
      status,
      error instanceof IdentityError ? error.publicDetails : undefined,
    );
  };
}
