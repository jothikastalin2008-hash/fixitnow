import { createAccountMail } from '../adapters/account-mail.js';
import { decodeAvatar } from '../adapters/avatar-image.js';
import { createPrivateMedia } from '../adapters/private-media.js';
import { createIdentityRoutes } from '../routes/identity.js';
import { createAdminAccounts } from '../services/admin-accounts.js';
import { createAuthLimits } from '../services/auth-limits.js';
import { createIdentity } from '../services/identity.js';
import { createProfiles } from '../services/profiles.js';
import { createPasswords } from '../utils/passwords.js';
import { createSessions } from '../utils/session.js';
import { transactionFor } from './db.js';

export async function identityRoutes({
  pool,
  log,
  config,
  appOrigin,
  clock = Date.now,
  storage,
  sendMail,
}) {
  const transaction = transactionFor(pool);
  const passwords = await createPasswords(config.cost);
  const sessions = createSessions({ ...config, clock });
  const limit = createAuthLimits({ pool, key: config.key, clock });
  const shared = { pool, transaction, log, clock };

  return createIdentityRoutes({
    pool,
    appOrigin,
    sessions,
    limit,
    decodeAvatar,
    identity: createIdentity({
      ...shared,
      passwords,
      limit,
      sendMail: sendMail || createAccountMail(config.smtp, appOrigin),
    }),
    profiles: createProfiles({
      ...shared,
      storage: storage || (await createPrivateMedia(config.storage)),
    }),
    admin: createAdminAccounts(shared),
  });
}
