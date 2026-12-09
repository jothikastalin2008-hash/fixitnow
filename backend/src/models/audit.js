export async function writeAccountAudit(
  db,
  { actorId = null, action, userId, details = null },
) {
  await db.query(
    `
    INSERT INTO public.audit_logs(actor_id, action, entity_type, entity_id, details)
    VALUES ($1, $2, 'user', $3, $4)
  `,
    [actorId, action, userId, details],
  );
}
