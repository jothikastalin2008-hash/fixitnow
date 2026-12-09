import { parseCookie } from 'cookie';
import { IdentityError } from '../utils/identity-error.js';
import { sessionCookie } from '../utils/session.js';
import { authenticateAccount } from '../services/account-access.js';

export function identityAccess({ pool, sessions, appOrigin }) {
  function origin(req, _res, next) {
    if (req.get('Origin') !== appOrigin) throw new IdentityError(403);
    next();
  }

  return {
    origin,
    async session(req, res, next) {
      res.set('Cache-Control', 'no-store');
      const cookies = parseCookie(req.get('Cookie') || '');
      const claims = sessions.verify(cookies[sessionCookie]);
      req.account = await authenticateAccount(pool, claims);
      req.sessionClaims = claims;
      next();
    },
    admin(req, _res, next) {
      if (req.account.role !== 'Admin') throw new IdentityError(403);
      next();
    },
    csrf(req, _res, next) {
      if (!sessions.matchesCsrf(req.sessionClaims, req.get('X-CSRF-Token')))
        throw new IdentityError(403);
      next();
    },
  };
}
