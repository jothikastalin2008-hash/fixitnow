export async function recordAttempt(db, key, now, expiry, limit) {
  const {
    rows: [state],
  } = await db.query(
    `
    INSERT INTO public.auth_rate_limits AS bucket (key, hits, expires_at) VALUES ($1, 1, $3)
    ON CONFLICT (key) DO UPDATE
    SET hits = CASE WHEN bucket.expires_at <= $2 THEN 1 ELSE bucket.hits + 1 END,
        expires_at = CASE WHEN bucket.expires_at <= $2 THEN $3 ELSE bucket.expires_at END
    WHERE bucket.expires_at <= $2 OR bucket.hits <= $4
    RETURNING hits, expires_at
  `,
    [key, now, expiry, limit],
  );
  if (state) return state;
  const {
    rows: [blocked],
  } = await db.query(
    'SELECT hits, expires_at FROM public.auth_rate_limits WHERE key = $1',
    [key],
  );
  return blocked || { hits: limit + 1, expires_at: expiry };
}

export async function pruneAttempts(db, now) {
  await db.query(
    `
    DELETE FROM public.auth_rate_limits WHERE key IN (
      SELECT key FROM public.auth_rate_limits WHERE expires_at <= $1 ORDER BY expires_at LIMIT 200
    )
  `,
    [now],
  );
}
