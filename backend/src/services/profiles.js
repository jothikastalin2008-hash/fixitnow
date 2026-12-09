import { findAccount, updateAccount } from '../models/accounts.js';
import { pendingEmail } from '../models/action-tokens.js';
import { writeAccountAudit } from '../models/audit.js';
import { IdentityError } from '../utils/identity-error.js';
import { authenticateAccount, publicProfile } from './account-access.js';

export function createProfiles({
  pool,
  transaction,
  storage,
  log,
  clock = Date.now,
}) {
  async function profile(db, account) {
    return publicProfile(
      account,
      await pendingEmail(db, account.id, new Date(clock())),
    );
  }

  async function remove(key, correlationId) {
    try {
      await storage.remove(key);
    } catch {
      log({
        level: 'error',
        event: 'private_avatar_cleanup_failed',
        correlationId,
      });
    }
  }

  return {
    get: (account) => profile(pool, account),
    update(claims, fields) {
      return transaction(async (db) => {
        const account = await authenticateAccount(db, claims, { lock: true });
        const updated = await updateAccount(db, account.id, fields);
        await writeAccountAudit(db, {
          actorId: account.id,
          action: 'account.profile_updated',
          userId: account.id,
        });
        return profile(db, updated);
      });
    },
    async avatar(claims) {
      const account = await authenticateAccount(pool, claims);
      if (!account.avatar_key) throw new IdentityError(404);
      try {
        return await storage.read(account.avatar_key);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        const latest = await authenticateAccount(pool, claims);
        if (latest.avatar_key && latest.avatar_key !== account.avatar_key)
          return storage.read(latest.avatar_key);
        throw new IdentityError(404);
      }
    },
    async replaceAvatar(claims, image, correlationId) {
      const key = await storage.put(image);
      let replaced;
      try {
        replaced = await transaction(async (db) => {
          const account = await authenticateAccount(db, claims, { lock: true });
          await updateAccount(db, account.id, { avatarKey: key });
          await writeAccountAudit(db, {
            actorId: account.id,
            action: 'account.avatar_replaced',
            userId: account.id,
          });
          return account.avatar_key;
        });
      } catch (error) {
        // Preserve a referenced file if the connection failed while PostgreSQL acknowledged commit.
        try {
          const current = await findAccount(pool, claims.sub);
          if (current?.avatar_key !== key) await remove(key, correlationId);
        } catch {
          log({
            level: 'error',
            event: 'private_avatar_reconciliation_failed',
            correlationId,
          });
        }
        throw error;
      }
      if (replaced) await remove(replaced, correlationId);
      return {
        hasAvatar: true,
        contentType:
          image.format === 'jpeg' ? 'image/jpeg' : `image/${image.format}`,
      };
    },
  };
}
