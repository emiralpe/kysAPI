const mongoose = require('mongoose');
const toJSON = require('./plugins/toJSON');

const auditLogSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'actorModel',
      default: null,
    },
    actorModel: {
      type: String,
      enum: ['Admin', 'SKSStaff', 'Advisor', 'Club', null],
      default: null,
    },
    actorEmail: {
      type: String,
      lowercase: true,
      trim: true,
      default: null,
    },
    action: {
      type: String,
      enum: [
        'create',
        'update',
        'delete',
        'restore',
        'approve',
        'reject',
        'login',
        'logout',
        'password_change',
      ],
      required: true,
    },
    entityType: {
      type: String,
      required: true,
      trim: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    before: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    after: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    ip: {
      type: String,
      default: null,
    },
    userAgent: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ actor: 1 });
auditLogSchema.index({ entityType: 1, entityId: 1 });

auditLogSchema.plugin(toJSON);

module.exports = mongoose.model('AuditLog', auditLogSchema);
