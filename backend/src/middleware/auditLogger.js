const AuditLog = require('../models/AuditLog');

// Fire-and-forget audit log writer. Never blocks or fails the request
// it is called from — audit logging is best-effort observability, not
// a transactional guarantee.
const logAction = async ({ req, action, entityType, entityId, details = {} }) => {
  try {
    await AuditLog.create({
      organization: req.tenantId,
      actor: req.user?._id,
      actorName: req.user?.name,
      action,
      entityType,
      entityId,
      details,
      ipAddress: req.ip,
    });
  } catch (err) {
    console.error('Failed to write audit log:', err.message);
  }
};

module.exports = { logAction };
