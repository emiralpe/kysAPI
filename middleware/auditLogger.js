const AuditLog = require('../models/AuditLog');

/**
 * AuditLog kaydi olusturur. Hata durumunda ana akisi dusurmez.
 */
const createAuditLog = async ({
  actor = null,
  actorModel = null,
  actorEmail = null,
  action,
  entityType,
  entityId = null,
  before = null,
  after = null,
  req = null,
}) => {
  try {
    return await AuditLog.create({
      actor,
      actorModel,
      actorEmail,
      action,
      entityType,
      entityId,
      before,
      after,
      ip: req ? req.ip : null,
      userAgent: req ? req.get('user-agent') || null : null,
    });
  } catch (err) {
    console.error('AuditLog yazilamadi:', err.message);
    return null;
  }
};

/**
 * Route handler'larda res.locals.auditMeta ayarlandiginda yanit tamamlaninca otomatik log yazar.
 */
const auditLogger = (req, res, next) => {
  res.on('finish', () => {
    const meta = res.locals?.auditMeta;
    if (!meta || res.statusCode >= 400) return;

    createAuditLog({
      actor: meta.actor ?? req.user?._id ?? null,
      actorModel: meta.actorModel ?? req.user?.model ?? null,
      actorEmail: meta.actorEmail ?? req.user?.email ?? null,
      action: meta.action,
      entityType: meta.entityType,
      entityId: meta.entityId ?? null,
      before: meta.before ?? null,
      after: meta.after ?? null,
      req,
    });
  });

  next();
};

module.exports = {
  createAuditLog,
  auditLogger,
};
