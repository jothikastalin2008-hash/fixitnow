import { publicAccount } from '../services/account-access.js';
import {
  sessionCookie,
  sessionCookieOptions,
  sessionLifetime,
} from '../utils/session.js';

const one = (res, status, data) => res.status(status).json({ data });
const generic = {
  message: 'If the account is eligible, an email will be sent.',
};

export function identityControllers({
  identity,
  sessions,
  profiles,
  admin,
  decodeAvatar,
}) {
  return {
    register: async (req, res) =>
      one(
        res,
        201,
        await identity.register(req.validated, res.locals.correlationId),
      ),
    verify: async (req, res) =>
      one(res, 200, await identity.verifyEmail(req.validated.token)),
    async login(req, res) {
      const account = await identity.login(req.validated);
      res.cookie(sessionCookie, sessions.issue(account), {
        ...sessionCookieOptions,
        maxAge: sessionLifetime * 1000,
      });
      one(res, 200, publicAccount(account));
    },
    me: (req, res) =>
      one(res, 200, {
        ...publicAccount(req.account),
        sessionExpiresAt: new Date(req.sessionClaims.exp * 1000).toISOString(),
      }),
    csrf: (req, res) =>
      one(res, 200, { csrfToken: sessions.csrf(req.sessionClaims) }),
    logout(_req, res) {
      res.clearCookie(sessionCookie, sessionCookieOptions).status(204).end();
    },
    async forgot(req, res) {
      await identity.requestPublicToken(
        'reset',
        req.validated.email,
        res.locals.correlationId,
      );
      one(res, 200, generic);
    },
    async resend(req, res) {
      await identity.requestPublicToken(
        'registration',
        req.validated.email,
        res.locals.correlationId,
      );
      one(res, 200, generic);
    },
    reset: async (req, res) =>
      one(res, 200, await identity.reset(req.validated)),
    profile: async (req, res) => one(res, 200, await profiles.get(req.account)),
    updateProfile: async (req, res) =>
      one(res, 200, await profiles.update(req.sessionClaims, req.validated)),
    async getAvatar(req, res) {
      const { bytes, contentType } = await profiles.avatar(req.sessionClaims);
      res.type(contentType).send(bytes);
    },
    async setAvatar(req, res) {
      const image = await decodeAvatar(req.file);
      one(
        res,
        200,
        await profiles.replaceAvatar(
          req.sessionClaims,
          image,
          res.locals.correlationId,
        ),
      );
    },
    async requestEmail(req, res) {
      one(
        res,
        202,
        await identity.requestEmailChange(
          req.sessionClaims,
          req.validated.email,
          res.locals.correlationId,
        ),
      );
    },
    async confirmEmail(req, res) {
      const result = await identity.confirmEmailChange(
        req.sessionClaims,
        req.validated.token,
      );
      res.clearCookie(sessionCookie, sessionCookieOptions);
      one(res, 200, result);
    },
    async users(req, res) {
      res.json(await admin.list({ page: 1, limit: 20, ...req.validated }));
    },
    async activate(req, res) {
      one(
        res,
        200,
        await admin.setActive(
          req.sessionClaims,
          req.validated.id,
          req.validated.active,
        ),
      );
    },
  };
}
