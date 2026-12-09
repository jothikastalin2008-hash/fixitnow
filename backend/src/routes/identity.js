import { Router } from 'express';
import { identityAccess } from '../middleware/identity-access.js';
import { avatarUpload } from '../middleware/avatar-upload.js';
import { identityControllers } from '../controllers/identity.js';
import { identityValidation as v } from '../validators/identity.js';

export function createIdentityRoutes(dependencies) {
  const router = Router({ caseSensitive: true, strict: true });
  const { limit } = dependencies;
  const access = identityAccess(dependencies);
  const controller = identityControllers(dependencies);
  const mutate = [access.session, access.origin, access.csrf];

  function route(method, path, ...handlers) {
    router[method](
      path,
      (_req, res, next) => {
        res.locals.route = `/api/v1${path}`;
        res.set('Cache-Control', 'no-store');
        next();
      },
      ...handlers,
    );
  }

  const throttle = (flow, scope) => async (req, _res, next) => {
    await limit(flow, scope, scope === 'ip' ? req.ip : req.validated.email);
    next();
  };

  function emailFlow(path, flow, validation, handler, first = []) {
    route(
      'post',
      path,
      ...first,
      throttle(flow, 'ip'),
      validation,
      throttle(flow, 'account'),
      handler,
    );
  }

  emailFlow('/auth/register', 'register', v.registration, controller.register);
  route('post', '/auth/verify-email', v.token, controller.verify);
  emailFlow('/auth/login', 'login', v.login, controller.login, [access.origin]);
  route('get', '/auth/me', access.session, controller.me);
  route('get', '/auth/csrf', access.session, controller.csrf);
  emailFlow('/auth/forgot-password', 'forgot', v.email, controller.forgot);
  emailFlow('/auth/resend-verification', 'resend', v.email, controller.resend);
  route(
    'post',
    '/auth/reset-password',
    throttle('reset', 'ip'),
    v.reset,
    controller.reset,
  );
  route('post', '/auth/logout', mutate, controller.logout);
  route('get', '/profile', access.session, controller.profile);
  route('patch', '/profile', mutate, v.profile, controller.updateProfile);
  route('get', '/profile/avatar', access.session, controller.getAvatar);
  route('post', '/profile/avatar', mutate, avatarUpload, controller.setAvatar);
  route(
    'post',
    '/profile/email-change',
    mutate,
    v.email,
    controller.requestEmail,
  );
  route(
    'post',
    '/profile/email-change/verify',
    mutate,
    v.token,
    controller.confirmEmail,
  );
  route(
    'get',
    '/users',
    access.session,
    access.admin,
    v.users,
    controller.users,
  );
  route(
    'patch',
    '/users/:id/active',
    mutate,
    access.admin,
    v.activate,
    controller.activate,
  );
  return router;
}
