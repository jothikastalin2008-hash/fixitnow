import {
  findAccount,
  insertAccount,
  updateAccount,
} from '../models/accounts.js';
import {
  consumeToken,
  findToken,
  insertToken,
  invalidateTokens,
} from '../models/action-tokens.js';
import { writeAccountAudit } from '../models/audit.js';
import { IdentityError } from '../utils/identity-error.js';
import { createActionToken, tokenDigest } from '../utils/identity-values.js';
import {
  authenticateAccount,
  publicAccount,
  usableAccount,
} from './account-access.js';

const lifetimes = { registration: 24 * 60, reset: 30, email_change: 24 * 60 };
const invalidAction = () =>
  new IdentityError(422, {
    fields: { token: 'This link is invalid or has expired.' },
  });

export function createIdentity({
  pool,
  transaction,
  passwords,
  sendMail,
  limit,
  log,
  clock = Date.now,
}) {
  const now = () => new Date(clock());

  async function issue(db, purpose, account, targetEmail = account.email) {
    const token = createActionToken();
    const created = now();
    await invalidateTokens(db, purpose, account.id, created);
    await insertToken(db, purpose, {
      userId: account.id,
      digest: tokenDigest(token),
      targetEmail,
      expiry: new Date(created.getTime() + lifetimes[purpose] * 60000),
    });
    return { purpose, token, recipient: targetEmail };
  }

  function deliver(message, correlationId) {
    if (!message) return;
    Promise.resolve()
      .then(() => sendMail(message))
      .catch(() => {
        log({
          level: 'error',
          event: 'identity_mail_failed',
          purpose: message.purpose,
          correlationId,
        });
      });
  }

  async function consume(db, purpose, digest, { claims } = {}) {
    const token = await findToken(db, purpose, digest, now());
    if (!token || (claims && token.user_id !== claims.sub))
      throw invalidAction();
    const account = claims
      ? await authenticateAccount(db, claims, { lock: true })
      : await findAccount(db, token.user_id, { lock: true });
    if (
      !account?.is_active ||
      (purpose === 'registration' &&
        (account.email_verified_at || account.email !== token.target_email)) ||
      (purpose === 'reset' && !usableAccount(account)) ||
      (purpose === 'email_change' && account.email === token.target_email) ||
      !(await consumeToken(db, purpose, token.id, now()))
    )
      throw invalidAction();
    return { account, token };
  }

  return {
    async register({ name, email, password }, correlationId) {
      const hash = await passwords.hash(password);
      const { account, message } = await transaction(async (db) => {
        const account = await insertAccount(db, {
          name,
          email,
          hash,
          role: 'Resident',
        });
        if (!account) throw new IdentityError(409);
        const message = await issue(db, 'registration', account);
        await writeAccountAudit(db, {
          action: 'account.registered',
          userId: account.id,
        });
        return { account, message };
      });
      deliver(message, correlationId);
      return { account: publicAccount(account), pendingVerification: true };
    },
    async login({ email, password }) {
      const account = await findAccount(pool, email, { key: 'email' });
      if (
        !(await passwords.matches(password, account?.password_hash)) ||
        !account.is_active
      ) {
        throw new IdentityError(401, {
          code: 'INVALID_CREDENTIALS',
          message: 'Email or password is incorrect.',
        });
      }
      if (!account.email_verified_at) {
        throw new IdentityError(403, {
          code: 'EMAIL_UNVERIFIED',
          message: 'Verify your email before signing in.',
        });
      }
      return account;
    },
    verifyEmail(token) {
      return transaction(async (db) => {
        const { account } = await consume(
          db,
          'registration',
          tokenDigest(token),
        );
        await updateAccount(db, account.id, { verifiedAt: now() });
        await writeAccountAudit(db, {
          actorId: account.id,
          action: 'account.email_verified',
          userId: account.id,
        });
        return { verified: true };
      });
    },
    async requestPublicToken(purpose, email, correlationId) {
      const message = await transaction(async (db) => {
        const account = await findAccount(db, email, {
          key: 'email',
          lock: true,
        });
        if (
          !account?.is_active ||
          (purpose === 'registration'
            ? account.email_verified_at
            : !account.email_verified_at)
        )
          return null;
        return issue(db, purpose, account);
      });
      deliver(message, correlationId);
    },
    async reset({ token, password }) {
      const digest = tokenDigest(token);
      const candidate = await findToken(pool, 'reset', digest, now());
      if (!candidate) throw invalidAction();
      const target = await findAccount(pool, candidate.user_id);
      await limit('reset', 'account', target.email);
      const hash = await passwords.hash(password);
      return transaction(async (db) => {
        const { account } = await consume(db, 'reset', digest);
        await updateAccount(db, account.id, { hash }, { revoke: true });
        await invalidateTokens(db, 'email_change', account.id, now());
        await writeAccountAudit(db, {
          actorId: account.id,
          action: 'account.password_reset',
          userId: account.id,
        });
        return { reset: true };
      });
    },
    async requestEmailChange(claims, email, correlationId) {
      const message = await transaction(async (db) => {
        const account = await authenticateAccount(db, claims, { lock: true });
        if (await findAccount(db, email, { key: 'email' }))
          throw new IdentityError(409);
        const message = await issue(db, 'email_change', account, email);
        await writeAccountAudit(db, {
          actorId: account.id,
          action: 'account.email_change_requested',
          userId: account.id,
        });
        return message;
      });
      deliver(message, correlationId);
      return { pendingEmail: email };
    },
    async confirmEmailChange(claims, token) {
      try {
        return await transaction(async (db) => {
          const { account, token: pending } = await consume(
            db,
            'email_change',
            tokenDigest(token),
            { claims },
          );
          await updateAccount(
            db,
            account.id,
            { email: pending.target_email, verifiedAt: now() },
            { revoke: true },
          );
          await invalidateTokens(db, 'reset', account.id, now());
          await writeAccountAudit(db, {
            actorId: account.id,
            action: 'account.email_changed',
            userId: account.id,
          });
          return { verified: true };
        });
      } catch (error) {
        if (error.code === '23505' && error.constraint === 'users_email_key')
          throw new IdentityError(409);
        throw error;
      }
    },
  };
}
