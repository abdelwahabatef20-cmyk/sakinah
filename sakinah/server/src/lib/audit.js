/** Append-only audit row. Never updated, never deleted. */
export function writeAudit(db, { actorId = null, action, entity, entityId = null, before = null, after = null, ip = null, requestId = null }) {
  return db.auditLog.create({
    data: { actorId, action, entity, entityId: entityId === null ? null : String(entityId), before, after, ip, requestId },
  });
}
