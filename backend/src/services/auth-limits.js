import { createHmac, randomInt } from 'node:crypto';
import { IdentityError } from '../utils/identity-error.js';
import { pruneAttempts, recordAttempt } from '../models/rate-limits.js';

export const authLimits = Object.freeze({
  login: [60, 10],
  register: [20, 5],
  resend: [30, 5],
  forgot: [30, 5],
  reset: [30, 5],
});

export function createAuthLimits({ pool, key, clock = Date.now }) {
  return async function limit(flow, scope, value) {
    const maximum = authLimits[flow][scope === 'ip' ? 0 : 1];
    const now = new Date(clock());
    const expiry = new Date(now.getTime() + 15 * 60 * 1000);
    const digest = createHmac('sha256', key)
      .update(`fixitnow/rate/v1:${flow}:${scope}:${value}`)
      .digest();
    const state = await recordAttempt(pool, digest, now, expiry, maximum);
    if (scope === 'ip' && randomInt(64) === 0) await pruneAttempts(pool, now);
    if (state.hits > maximum) {
      throw new IdentityError(429, {
        message: 'Too many attempts. Wait and try again.',
        retryAfter: Math.max(
          1,
          Math.ceil((state.expires_at.getTime() - now.getTime()) / 1000),
        ),
      });
    }
  };
}
