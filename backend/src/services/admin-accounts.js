import {
  findAccount,
  hasAdmin,
  insertAccount,
  listAccounts,
  lockAdminPolicy,
  updateAccount,
} from '../models/accounts.js';
import { writeAccountAudit } from '../models/audit.js';
import { IdentityError } from '../utils/identity-error.js';
import {
  authenticateAccount,
  publicAccount,
  usableAccount,
} from './account-access.js';

export function createAdminAccounts({ pool, transaction }) {
  return {
    async list(filters) {
      const { accounts, total } = await listAccounts(pool, filters);
      return {
        data: accounts.map(publicAccount),
        meta: {
          page: filters.page,
          limit: filters.limit,
          total: Number(total),
        },
      };
    },
    setActive(claims, targetId, active) {
      return transaction(async (db) => {
        await lockAdminPolicy(db);
        const actor = await authenticateAccount(db, claims, {
          lock: true,
          role: 'Admin',
        });
        const target = await findAccount(db, targetId, { lock: true });
        if (!target) throw new IdentityError(404);
        if (!active && target.id === actor.id) {
          throw new IdentityError(409, {
            code: 'SELF_DEACTIVATION',
            message: 'You cannot deactivate your own account.',
          });
        }
        if (!active && target.role === 'Staff') {
          throw new IdentityError(409, {
            code: 'STAFF_DEACTIVATION_UNAVAILABLE',
            message: 'Staff deactivation requires the assignment safeguard.',
          });
        }
        if (target.is_active === active) return publicAccount(target);
        if (
          !active &&
          target.role === 'Admin' &&
          usableAccount(target) &&
          !(await hasAdmin(db, { excluding: target.id, usable: true }))
        ) {
          throw new IdentityError(409, {
            code: 'LAST_ADMIN',
            message: 'Keep at least one active, verified administrator.',
          });
        }
        const updated = await updateAccount(
          db,
          target.id,
          { active },
          { revoke: !active },
        );
        await writeAccountAudit(db, {
          actorId: actor.id,
          action: active ? 'account.activated' : 'account.deactivated',
          userId: target.id,
        });
        return publicAccount(updated);
      });
    },
  };
}

export function bootstrapAdmin(transaction, input, now = new Date()) {
  return transaction(async (db) => {
    await lockAdminPolicy(db);
    if (await hasAdmin(db)) throw new IdentityError(409);
    const account = await insertAccount(db, {
      ...input,
      role: 'Admin',
      verifiedAt: now,
    });
    if (!account) throw new IdentityError(409);
    await writeAccountAudit(db, {
      action: 'admin.bootstrapped',
      userId: account.id,
    });
    return account.id;
  });
}
