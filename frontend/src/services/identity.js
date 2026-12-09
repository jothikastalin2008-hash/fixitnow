import { api } from './api.js';

const prefix = '/api/v1';
const session = { sessionRequest: true };

async function get(path, config) {
  const { data } = await api.get(prefix + path, config);
  return data;
}

async function send(method, path, body, config) {
  const { data } = await api[method](prefix + path, body, config);
  return data?.data;
}

export const accountApi = {
  register: (input) => send('post', '/auth/register', input),
  login: (input) => send('post', '/auth/login', input),
  me: async (config) => (await get('/auth/me', config)).data,
  csrf: async (config) => (await get('/auth/csrf', config)).data.csrfToken,
  logout: () => send('post', '/auth/logout', {}, session),
  verify: (token) => send('post', '/auth/verify-email', { token }),
  resend: (email) => send('post', '/auth/resend-verification', { email }),
  forgot: (email) => send('post', '/auth/forgot-password', { email }),
  reset: (input) => send('post', '/auth/reset-password', input),
  profile: async (signal) =>
    (await get('/profile', { ...session, signal })).data,
  updateProfile: (input) => send('patch', '/profile', input, session),
  requestEmail: (email) =>
    send('post', '/profile/email-change', { email }, session),
  confirmEmail: (token) =>
    send('post', '/profile/email-change/verify', { token }, session),
  async avatar(signal) {
    return (
      await api.get(prefix + '/profile/avatar', {
        ...session,
        signal,
        responseType: 'blob',
      })
    ).data;
  },
  uploadAvatar(file) {
    const body = new FormData();
    body.append('file', file);
    return send('post', '/profile/avatar', body, session);
  },
  users: (params, signal) => get('/users', { ...session, params, signal }),
  activate: (id, active) =>
    send(
      'patch',
      `/users/${encodeURIComponent(id)}/active`,
      { active },
      session,
    ),
};
