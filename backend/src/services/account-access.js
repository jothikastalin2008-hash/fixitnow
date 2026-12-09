import { IdentityError } from '../utils/identity-error.js';
import { findAccount } from '../models/accounts.js';

export function usableAccount(account) {
  return Boolean(account?.is_active && account.email_verified_at);
}

export async function authenticateAccount(
  db,
  claims,
  { lock = false, role } = {},
) {
  if (!claims) throw new IdentityError(401);
  const account = await findAccount(db, claims.sub, { lock });
  if (!usableAccount(account) || account.token_version !== claims.ver) {
    throw new IdentityError(401);
  }
  if (role && account.role !== role) throw new IdentityError(403);
  return account;
}

export function publicAccount(account) {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    role: account.role,
    active: account.is_active,
    verified: Boolean(account.email_verified_at),
  };
}

export function publicProfile(account, pending) {
  return {
    ...publicAccount(account),
    phone: account.phone,
    emailAlerts: account.email_alerts,
    hasAvatar: Boolean(account.avatar_key),
    pendingEmail: pending
      ? { email: pending.target_email, expiresAt: pending.expires_at }
      : null,
  };
}
