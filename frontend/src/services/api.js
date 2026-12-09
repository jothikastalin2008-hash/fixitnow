import axios from 'axios';

const configuredOrigin = import.meta.env.VITE_API_ORIGIN?.trim();
if (configuredOrigin) {
  const parsed = new URL(configuredOrigin);
  if (
    parsed.origin !== configuredOrigin ||
    !['http:', 'https:'].includes(parsed.protocol)
  ) {
    throw new Error('VITE_API_ORIGIN must be a full HTTP(S) origin.');
  }
}

export const api = axios.create({
  baseURL: configuredOrigin || '/',
  allowAbsoluteUrls: false,
  withCredentials: true,
  timeout: 10000,
  headers: { Accept: 'application/json' },
});

let sessionInterceptor;

// Module 02 installs the session-bound mutation header and handles confirmed session expiry.
export function configureApiSession({ getCsrfToken, onSessionExpired }) {
  sessionInterceptor?.();
  const request = api.interceptors.request.use((config) => {
    const method = config.method?.toUpperCase();
    if (config.sessionRequest) {
      const token = getCsrfToken();
      config.sessionAtDispatch = token;
      if (method && !['GET', 'HEAD', 'OPTIONS'].includes(method) && token) {
        config.headers.set('X-CSRF-Token', token);
      }
    }
    return config;
  });
  const response = api.interceptors.response.use(undefined, (error) => {
    if (
      error.response?.status === 401 &&
      error.config?.sessionRequest &&
      error.config.sessionAtDispatch === getCsrfToken()
    )
      onSessionExpired();
    return Promise.reject(error);
  });

  const dispose = () => {
    api.interceptors.request.eject(request);
    api.interceptors.response.eject(response);
    if (sessionInterceptor === dispose) sessionInterceptor = undefined;
  };
  sessionInterceptor = dispose;
  return dispose;
}

export function mapApiError(error) {
  const detail = error.response?.data?.error;
  const status = error.response?.status;
  const fields = detail?.fields;
  return {
    status,
    code: typeof detail?.code === 'string' ? detail.code : 'REQUEST_FAILED',
    message:
      typeof detail?.message === 'string'
        ? detail.message
        : 'The service could not be reached. Try again.',
    fields:
      fields && typeof fields === 'object' && !Array.isArray(fields)
        ? Object.fromEntries(
            Object.entries(fields).filter(
              ([, value]) => typeof value === 'string',
            ),
          )
        : {},
    correlationId: error.response?.headers?.['x-correlation-id'],
  };
}
