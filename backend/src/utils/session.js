import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { validId, validToken } from './identity-values.js';

export const sessionLifetime = 15 * 60;
export const sessionCookie = '__Host-fixitnow_session';
export const sessionCookieOptions = Object.freeze({
  secure: true,
  httpOnly: true,
  sameSite: 'lax',
  path: '/',
});

export function createSessions({ key, issuer, audience, clock = Date.now }) {
  function csrf(claims) {
    return createHmac('sha256', key)
      .update('fixitnow/csrf/v1:')
      .update(claims.jti)
      .digest('base64url');
  }

  return {
    issue(account) {
      return jwt.sign(
        {
          ver: account.token_version,
          iat: Math.floor(clock() / 1000),
        },
        key,
        {
          algorithm: 'HS256',
          issuer,
          audience,
          subject: account.id,
          expiresIn: sessionLifetime,
          jwtid: randomBytes(32).toString('base64url'),
        },
      );
    },
    verify(token) {
      if (typeof token !== 'string' || token.length > 2048) return null;
      try {
        const now = Math.floor(clock() / 1000);
        const claims = jwt.verify(token, key, {
          algorithms: ['HS256'],
          issuer,
          audience,
          clockTimestamp: now,
        });
        if (
          !validId(claims.sub) ||
          !validToken(claims.jti) ||
          !Number.isInteger(claims.ver) ||
          claims.ver < 0 ||
          !Number.isInteger(claims.iat) ||
          claims.iat > now ||
          !Number.isInteger(claims.exp) ||
          claims.exp - claims.iat !== sessionLifetime
        )
          return null;
        return claims;
      } catch {
        return null;
      }
    },
    csrf,
    matchesCsrf(claims, token) {
      return (
        validToken(token) &&
        timingSafeEqual(Buffer.from(csrf(claims)), Buffer.from(token))
      );
    },
  };
}
