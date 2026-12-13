const mongoose = require('mongoose');
const Document = require('../models/Document');
const DocumentType = require('../models/DocumentType');
const Club = require('../models/Club');
const ActivityRequest = require('../models/ActivityRequest');
const { createAuditLog } = require('../middleware/auditLogger');
const { getDashboardMetrics } = require('../utils/dashboardHelper');
const {
  listClubsWithStats,
  getClubDetailById,
} = require('../utils/clubQueryHelper');
const { toFileUrl, parseJsonField } = require('../utils/fileHelper');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const logSksAudit = (
  req,
  { action, entityType, entityId, before = null, after = null }
) =>
  createAuditLog({
    actor: req.user._id,
    actorModel: req.user.model,
    actorEmail: req.user.email,
    action,
    entityType,
    entityId,
    before,
    after,
    req,
  });

/**
 * Evrak ve Faaliyet Talebi onay/red islemleri icin ortak denetim ve AuditLog yardimcisi.
 */
const reviewPendingEntity = async ({
  req,
  res,
  Model,
  query,
  entityType,
  label,
  onBeforeSave = null,
}) => {
  const { status, rejectReason } = req.body || {};

  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'status alani approved veya rejected olmalidir.',
    });
  }

  if (status === 'rejected' && (!rejectReason || !String(rejectReason).trim())) {
    return res.status(400).json({
      success: false,
      message: `${label} reddedilirken red nedeni (rejectReason) zorunludur.`,
    });
  }

  const doc = await Model.findOne(query);
  if (!doc) {
    return res.status(404).json({
      success: false,
      message: `${label} bulunamadi.`,
    });
  }

  if (doc.status !== 'pending') {
    return res.status(400).json({
      success: false,
      message: `Yalnizca beklemedeki (pending) ${label.toLowerCase()} incelenebilir.`,
    });
  }

  const before = doc.toJSON();

  if (onBeforeSave) {
    await onBeforeSave(doc, req.body || {});
  }

  doc.status = status;
  doc.rejectReason =
    status === 'rejected' ? String(rejectReason).trim() : null;
  doc.reviewedBy = req.user._id;
  doc.reviewedAt = new Date();
  await doc.save();

  await logSksAudit(req, {
    action: status === 'approved' ? 'approve' : 'reject',
    entityType,
    entityId: doc._id,
    before,
    after: doc.toJSON(),
  });

  return res.status(200).json({
    success: true,
    data: doc,
    message:
      status === 'approved'
        ? `${label} onaylandi.`
        : `${label} reddedildi.`,
  });
};

// --- 5.1 Dashboard ---

const getDashboard = async (req, res, next) => {
  try {
    const metrics = await getDashboardMetrics({
      clubIds: null,
      year: req.query.year,
    });

    return res.status(200).json({
      success: true,
      data: metrics,
      message: 'Tum kuluplerin dashboard verileri getirildi.',
    });
  } catch (err) {
    return next(err);
  }
};

// --- 5.2 Gelen Evraklar ---

const getIncomingDocuments = async (req, res, next) => {
  try {
    const filter = {
      ownerType: 'Club',
      $or: [{ recipientClub: null }, { recipientClub: { $exists: false } }],
    };

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const docs = await Document.find(filter)
      .populate({ path: 'type', select: 'name', options: { withDeleted: true } })
      .populate({
        path: 'ownerId',
        select: 'name authorityFirstName authorityLastName email',
        options: { withDeleted: true },
      })
      .populate({
        path: 'reviewedBy',
        select: 'firstName lastName unit',
        options: { withDeleted: true },
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: docs,
      message: 'Kuluplerden gelen evraklar listelendi.',
    });
  } catch (err) {
    return next(err);
  }
};

const updateDocumentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Gecersiz evrak ID.' });
    }

    return await reviewPendingEntity({
      req,
      res,
      Model: Document,
      query: { _id: id, ownerType: 'Club' },
      entityType: 'Document',
      label: 'Evrak',
    });
  } catch (err) {
    return next(err);
  }
};

// --- 5.3 Giden Evraklar ---

const createOutgoingDocument = async (req, res, next) => {
  try {
    const { type, name, date, note, recipientClub } = req.body || {};

    if (!type || !name || !date || !recipientClub) {
      return res.status(400).json({
        success: false,
        message:
          'Evrak turu (type), evrak adi (name), tarih (date) ve alici kulup (recipientClub) zorunludur.',
      });
    }

    if (!isValidId(type) || !isValidId(recipientClub)) {
      return res.status(400).json({
        success: false,
        message: 'Gecersiz evrak turu veya kulup ID formati.',
      });
    }

    const [docType, clubDoc] = await Promise.all([
      DocumentType.findById(type),
      Club.findById(recipientClub),
    ]);

    if (!docType) {
      return res.status(404).json({ success: false, message: 'Evrak turu bulunamadi.' });
    }
    if (!clubDoc) {
      return res.status(404).json({ success: false, message: 'Alici kulup bulunamadi.' });
    }

    const fileUrl = toFileUrl(req.file) || req.body.fileUrl || null;

    const created = await Document.create({
      type,
      name: String(name).trim(),
      date,
      note: note ? String(note).trim() : '',
      fileUrl,
      ownerType: 'SKSStaff',
      ownerId: req.user._id,
      recipientClub,
      status: 'approved',
      createdBy: req.user._id,
    });

    await created.populate([
      { path: 'type', select: 'name' },
      { path: 'recipientClub', select: 'name email' },
    ]);

    await logSksAudit(req, {
      action: 'create',
      entityType: 'Document',
      entityId: created._id,
      after: created.toJSON(),
    });

    return res.status(201).json({
      success: true,
      data: created,
      message: 'Kulube giden evrak olusturuldu.',
    });
  } catch (err) {
    return next(err);
  }
};

const getOutgoingDocuments = async (req, res, next) => {
  try {
    const filter = { ownerType: 'SKSStaff' };
    if (req.query.mine === 'true') {
      filter.ownerId = req.user._id;
    }
    if (req.query.recipientClub) {
      if (!isValidId(req.query.recipientClub)) {
        return res.status(400).json({ success: false, message: 'Gecersiz kulup ID.' });
      }
      filter.recipientClub = req.query.recipientClub;
    }

    const docs = await Document.find(filter)
      .populate({ path: 'type', select: 'name', options: { withDeleted: true } })
      .populate({
        path: 'recipientClub',
        select: 'name email',
        options: { withDeleted: true },
      })
      .populate({
        path: 'ownerId',
        select: 'firstName lastName unit email',
        options: { withDeleted: true },
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: docs,
      message: 'SKS giden evraklari listelendi.',
    });
  } catch (err) {
    return next(err);
  }
};

const updateOutgoingDocument = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Gecersiz evrak ID.' });
    }

    const doc = await Document.findOne({
      _id: id,
      ownerType: 'SKSStaff',
      ownerId: req.user._id,
    });

    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'Evrak bulunamadi veya bu evragi guncelleme yetkiniz yok.',
      });
    }

    const before = doc.toJSON();
    const { type, name, date, note, recipientClub } = req.body || {};

    if (type !== undefined) {
      if (!isValidId(type)) {
        return res.status(400).json({ success: false, message: 'Gecersiz evrak turu ID.' });
      }
      const docType = await DocumentType.findById(type);
      if (!docType) {
        return res.status(404).json({ success: false, message: 'Evrak turu bulunamadi.' });
      }
      doc.type = type;
    }

    if (recipientClub !== undefined) {
      if (!isValidId(recipientClub)) {
        return res.status(400).json({ success: false, message: 'Gecersiz kulup ID.' });
      }
      const clubDoc = await Club.findById(recipientClub);
      if (!clubDoc) {
        return res.status(404).json({ success: false, message: 'Alici kulup bulunamadi.' });
      }
      doc.recipientClub = recipientClub;
    }

    if (name !== undefined) doc.name = String(name).trim();
    if (date !== undefined) doc.date = date;
    if (note !== undefined) doc.note = String(note).trim();
    if (req.file) doc.fileUrl = toFileUrl(req.file);

    await doc.save();
    await doc.populate([
      { path: 'type', select: 'name' },
      { path: 'recipientClub', select: 'name email' },
    ]);

    await logSksAudit(req, {
      action: 'update',
      entityType: 'Document',
      entityId: doc._id,
      before,
      after: doc.toJSON(),
    });

    return res.status(200).json({
      success: true,
      data: doc,
      message: 'Giden evrak guncellendi.',
    });
  } catch (err) {
    return next(err);
  }
};

const deleteOutgoingDocument = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Gecersiz evrak ID.' });
    }

    const doc = await Document.findOne({
      _id: id,
      ownerType: 'SKSStaff',
      ownerId: req.user._id,
    });

    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'Evrak bulunamadi veya bu evragi silme yetkiniz yok.',
      });
    }

    const before = doc.toJSON();
    await doc.softDelete(req.user._id);

    await logSksAudit(req, {
      action: 'delete',
      entityType: 'Document',
      entityId: doc._id,
      before,
      after: doc.toJSON(),
    });

    return res.status(200).json({
      success: true,
      data: doc,
      message: 'Giden evrak silindi (soft delete).',
    });
  } catch (err) {
    return next(err);
  }
};

// --- 5.4 Faaliyet Onaylari ---

const getActivityRequests = async (req, res, next) => {
  try {
    const statusParam = req.query.status || 'pending';
    const filter = {};

    if (statusParam !== 'all') {
      filter.status = statusParam;
    }

    const items = await ActivityRequest.find(filter)
      .populate({
        path: 'club',
        select: 'name authorityFirstName authorityLastName email',
        options: { withDeleted: true },
      })
      .populate({ path: 'eventTypes', select: 'name', options: { withDeleted: true } })
      .populate({ path: 'venue', select: 'name', options: { withDeleted: true } })
      .populate({
        path: 'reviewedBy',
        select: 'firstName lastName unit',
        options: { withDeleted: true },
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: items,
      message: 'Faaliyet talepleri listelendi.',
    });
  } catch (err) {
    return next(err);
  }
};

const updateActivityRequestStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Gecersiz faaliyet talebi ID.',
      });
    }

    return await reviewPendingEntity({
      req,
      res,
      Model: ActivityRequest,
      query: { _id: id },
      entityType: 'ActivityRequest',
      label: 'Faaliyet talebi',
      onBeforeSave: async (doc, body) => {
        if (body.status === 'approved' && body.budgetItems !== undefined) {
          const updatedBudget = parseJsonField(
            body.budgetItems,
            null,
            'budgetItems'
          );
          if (Array.isArray(updatedBudget)) {
            updatedBudget.forEach((item, index) => {
              if (
                doc.budgetItems[index] &&
                item.approvedQuantity !== undefined
              ) {
                doc.budgetItems[index].approvedQuantity = Number(
                  item.approvedQuantity
                );
              }
            });
          }
        }
      },
    });
  } catch (err) {
    if (err.statusCode === 400) {
      return res.status(400).json({ success: false, message: err.message });
    }
    return next(err);
  }
};

// --- 5.5-5.6 Kulupler ---

const getClubs = async (req, res, next) => {
  try {
    const clubs = await listClubsWithStats();
    return res.status(200).json({
      success: true,
      data: clubs,
      message: 'Tum kulupler listelendi.',
    });
  } catch (err) {
    return next(err);
  }
};

const getClubDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Gecersiz kulup ID.' });
    }

    const detail = await getClubDetailById({ clubId: id });
    if (!detail) {
      return res.status(404).json({ success: false, message: 'Kulup bulunamadi.' });
    }

    return res.status(200).json({
      success: true,
      data: detail,
      message: 'Kulup detaylari getirildi.',
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getDashboard,
  getIncomingDocuments,
  updateDocumentStatus,
  createOutgoingDocument,
  getOutgoingDocuments,
  updateOutgoingDocument,
  deleteOutgoingDocument,
  getActivityRequests,
  updateActivityRequestStatus,
  getClubs,
  getClubDetail,
};
