const selectAccount = `
  SELECT u.*, r.name AS role
  FROM public.users u JOIN public.roles r ON r.id = u.role_id
`;

export async function findAccount(
  db,
  value,
  { key = 'id', lock = false } = {},
) {
  const column = key === 'email' ? 'u.email' : 'u.id';
  const {
    rows: [account],
  } = await db.query(
    `${selectAccount} WHERE ${column} = $1 ${lock ? 'FOR UPDATE OF u' : ''}`,
    [value],
  );
  return account;
}

export async function insertAccount(
  db,
  { name, email, hash, role, verifiedAt = null },
) {
  const {
    rows: [newAccount],
  } = await db.query(
    `
    INSERT INTO public.users (name, email, password_hash, role_id, email_verified_at)
    SELECT $1, $2, $3, id, $5 FROM public.roles WHERE name = $4
    ON CONFLICT (email) DO NOTHING
    RETURNING id
  `,
    [name, email, hash, role, verifiedAt],
  );
  return newAccount && findAccount(db, newAccount.id);
}

const accountColumns = {
  name: 'name',
  email: 'email',
  phone: 'phone',
  emailAlerts: 'email_alerts',
  verifiedAt: 'email_verified_at',
  hash: 'password_hash',
  active: 'is_active',
  avatarKey: 'avatar_key',
};

export async function updateAccount(db, id, fields, { revoke = false } = {}) {
  const entries = Object.entries(fields);
  const changes = entries.map(([key], index) => {
    if (!Object.hasOwn(accountColumns, key))
      throw new Error('Invalid account update');
    return `${accountColumns[key]} = $${index + 2}`;
  });
  if (revoke) changes.push('token_version = token_version + 1');
  changes.push('updated_at = clock_timestamp()');
  await db.query(
    `UPDATE public.users SET ${changes.join(', ')} WHERE id = $1`,
    [id, ...entries.map(([, value]) => value)],
  );
  return findAccount(db, id);
}

export async function listAccounts(db, { role, active, page, limit }) {
  const filter =
    'WHERE ($1::text IS NULL OR r.name = $1) AND ($2::boolean IS NULL OR u.is_active = $2)';
  const { rows } = await db.query(
    `
    WITH filtered AS (
      SELECT u.id, u.name, u.email, u.is_active, u.email_verified_at, r.name AS role
      FROM public.users u JOIN public.roles r ON r.id = u.role_id ${filter}
    ), paged AS (SELECT * FROM filtered ORDER BY id LIMIT $3 OFFSET $4)
    SELECT (SELECT count(*) FROM filtered)::text AS total,
           coalesce(jsonb_agg(to_jsonb(paged) || jsonb_build_object('id', id::text) ORDER BY id), '[]') AS accounts
    FROM paged
  `,
    [role ?? null, active ?? null, limit, (page - 1) * limit],
  );
  return rows[0];
}

export async function lockAdminPolicy(db) {
  await db.query('SELECT pg_advisory_xact_lock($1)', [17002001]);
}

export async function hasAdmin(db, { excluding = null, usable = false } = {}) {
  const {
    rows: [result],
  } = await db.query(
    `
    SELECT EXISTS (
      SELECT 1 FROM public.users u JOIN public.roles r ON r.id = u.role_id
      WHERE r.name = 'Admin' AND ($1::bigint IS NULL OR u.id != $1)
      AND (NOT $2::boolean OR (u.is_active AND u.email_verified_at IS NOT NULL))
    ) AS found
  `,
    [excluding, usable],
  );
  return result.found;
}
