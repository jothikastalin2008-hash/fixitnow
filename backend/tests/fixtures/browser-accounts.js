import { readFileSync } from 'node:fs';
import bcrypt from 'bcryptjs';
import { createPool } from '../../src/config/db.js';
import { readDatabaseConfig } from '../../src/config/env.js';

if (process.env.NODE_ENV !== 'test')
  throw new Error('Browser fixtures require the test database');
const input = JSON.parse(readFileSync(0, 'utf8'));
if (!/^m2b-[a-f0-9]{12}$/.test(input.key))
  throw new Error('Invalid fixture namespace');
const pool = createPool(
  readDatabaseConfig(process.env, { migration: true }),
  () => {},
);
try {
  if (process.argv[2] === 'cleanup') {
    const { rows } = await pool.query(
      'SELECT id FROM public.users WHERE email LIKE $1',
      [`${input.key}-%`],
    );
    const ids = rows.map(({ id }) => id);
    await pool.query(
      'DELETE FROM public.audit_logs WHERE actor_id = ANY($1::bigint[]) OR entity_id = ANY($1::bigint[])',
      [ids],
    );
    await pool.query(
      'DELETE FROM public.email_verification_tokens WHERE user_id = ANY($1::bigint[])',
      [ids],
    );
    await pool.query(
      'DELETE FROM public.password_reset_tokens WHERE user_id = ANY($1::bigint[])',
      [ids],
    );
    await pool.query('DELETE FROM public.users WHERE id = ANY($1::bigint[])', [
      ids,
    ]);
  } else {
    const hash = await bcrypt.hash(input.password, 10);
    for (const role of ['Staff', 'Admin']) {
      await pool.query(
        `
        INSERT INTO public.users (role_id, name, email, password_hash, email_verified_at)
        SELECT id, $1, $2, $3, now() FROM public.roles WHERE name = $4
      `,
        [
          `Browser ${role}`,
          `${input.key}-${role.toLowerCase()}@example.test`,
          hash,
          role,
        ],
      );
    }
  }
} finally {
  await pool.end();
}
