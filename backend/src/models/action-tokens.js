const tokenTables = Object.freeze({
  registration: 'public.email_verification_tokens',
  email_change: 'public.email_verification_tokens',
  reset: 'public.password_reset_tokens',
});

function tokenTable(purpose) {
  if (!Object.hasOwn(tokenTables, purpose))
    throw new Error('Unknown token purpose');
  return tokenTables[purpose];
}

export async function invalidateTokens(db, purpose, userId, now) {
  const table = tokenTable(purpose);
  const scope = purpose === 'reset' ? [] : [purpose];
  await db.query(
    `
    UPDATE ${table} SET invalidated_at = $2 WHERE user_id = $1
    AND used_at IS NULL AND invalidated_at IS NULL
    ${scope.length ? 'AND purpose = $3' : ''}
  `,
    [userId, now, ...scope],
  );
}

export async function insertToken(
  db,
  purpose,
  { userId, digest, expiry, targetEmail },
) {
  const table = tokenTable(purpose);
  if (purpose === 'reset') {
    await db.query(
      `
      INSERT INTO ${table} (user_id, token_hash, expires_at) VALUES ($1, $2, $3)
    `,
      [userId, digest, expiry],
    );
  } else {
    await db.query(
      `
      INSERT INTO ${table} (user_id, token_hash, expires_at, purpose, target_email)
      VALUES ($1, $2, $3, $4, $5)
    `,
      [userId, digest, expiry, purpose, targetEmail],
    );
  }
}

export async function findToken(db, purpose, digest, now) {
  const table = tokenTable(purpose);
  const scope = purpose === 'reset' ? [] : [purpose];
  const {
    rows: [token],
  } = await db.query(
    `
    SELECT * FROM ${table} WHERE token_hash = $1 AND expires_at > $2
    AND used_at IS NULL AND invalidated_at IS NULL
    ${scope.length ? 'AND purpose = $3' : ''}
  `,
    [digest, now, ...scope],
  );
  return token;
}

export async function consumeToken(db, purpose, id, now) {
  const table = tokenTable(purpose);
  const scope = purpose === 'reset' ? [] : [purpose];
  const { rowCount } = await db.query(
    `
    UPDATE ${table} SET used_at = $2 WHERE id = $1 AND expires_at > $2
    AND used_at IS NULL AND invalidated_at IS NULL
    ${scope.length ? 'AND purpose = $3' : ''}
  `,
    [id, now, ...scope],
  );
  return rowCount === 1;
}

export async function pendingEmail(db, userId, now) {
  const {
    rows: [request],
  } = await db.query(
    `
    SELECT target_email, expires_at FROM public.email_verification_tokens
    WHERE user_id = $1 AND purpose = 'email_change' AND expires_at > $2
    AND used_at IS NULL AND invalidated_at IS NULL
  `,
    [userId, now],
  );
  return request;
}
