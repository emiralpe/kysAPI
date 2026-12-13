const mongoose = require('mongoose');
const DocumentType = require('../models/DocumentType');
const EventType = require('../models/EventType');
const Venue = require('../models/Venue');
const Faculty = require('../models/Faculty');
const Department = require('../models/Department');
const RequestType = require('../models/RequestType');
const { createAuditLog } = require('../middleware/auditLogger');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const handleConfigError = (err, res, next) => {
  return next(err);
};

/**
 * Konfigurasyon tablolari icin ortak listeleme, ekleme, guncelleme ve soft delete CRUD fabrikasi.
 */
const createConfigHandlers = ({
  Model,
  entityType,
  label,
  populate = null,
  extraFilter = null,
  validatePayload = null,
}) => {
  const list = async (req, res, next) => {
    try {
      const filter = extraFilter ? extraFilter(req) : {};
      if (filter.__error) {
        return res.status(400).json({ success: false, message: filter.__error });
      }

      const query = Model.find(filter).sort({ name: 1 });
      if (populate) {
        query.populate(populate);
      }
      if (req.query.includeDeleted === 'true') {
        query.withDeleted();
      }

      const items = await query;
      return res.status(200).json({
        success: true,
        data: items,
        message: `${label} listelendi.`,
      });
    } catch (err) {
      return next(err);
    }
  };

  const create = async (req, res, next) => {
    try {
      const { name } = req.body || {};
      if (!name || !String(name).trim()) {
        return res.status(400).json({
          success: false,
          message: `${label} adi zorunludur.`,
        });
      }

      let payload = { name: String(name).trim() };
      if (validatePayload) {
        const result = await validatePayload(req.body, false);
        if (result.error) {
          return res.status(result.status || 400).json({
            success: false,
            message: result.error,
          });
        }
        payload = { ...payload, ...result.fields };
      }

      const created = await Model.create(payload);
      if (populate) {
        await created.populate(populate);
      }

      await createAuditLog({
        actor: req.user._id,
        actorModel: req.user.model,
        actorEmail: req.user.email,
        action: 'create',
        entityType,
        entityId: created._id,
        before: null,
        after: created.toJSON(),
        req,
      });

      return res.status(201).json({
        success: true,
        data: created,
        message: `${label} olusturuldu.`,
      });
    } catch (err) {
      return handleConfigError(err, res, next);
    }
  };

  const update = async (req, res, next) => {
    try {
      const { id } = req.params;
      if (!isValidId(id)) {
        return res.status(400).json({
          success: false,
          message: 'Gecersiz ID formati.',
        });
      }

      const doc = await Model.findById(id);
      if (!doc) {
        return res.status(404).json({
          success: false,
          message: `${label} bulunamadi.`,
        });
      }

      const before = doc.toJSON();
      const { name } = req.body || {};

      if (name !== undefined) {
        if (!String(name).trim()) {
          return res.status(400).json({
            success: false,
            message: `${label} adi bos olamaz.`,
          });
        }
        doc.name = String(name).trim();
      }

      if (validatePayload) {
        const result = await validatePayload(req.body || {}, true);
        if (result.error) {
          return res.status(result.status || 400).json({
            success: false,
            message: result.error,
          });
        }
        Object.assign(doc, result.fields);
      }

      await doc.save();
      if (populate) {
        await doc.populate(populate);
      }

      await createAuditLog({
        actor: req.user._id,
        actorModel: req.user.model,
        actorEmail: req.user.email,
        action: 'update',
        entityType,
        entityId: doc._id,
        before,
        after: doc.toJSON(),
        req,
      });

      return res.status(200).json({
        success: true,
        data: doc,
        message: `${label} guncellendi.`,
      });
    } catch (err) {
      return handleConfigError(err, res, next);
    }
  };

  const remove = async (req, res, next) => {
    try {
      const { id } = req.params;
      if (!isValidId(id)) {
        return res.status(400).json({
          success: false,
          message: 'Gecersiz ID formati.',
        });
      }

      const doc = await Model.findById(id);
      if (!doc) {
        return res.status(404).json({
          success: false,
          message: `${label} bulunamadi.`,
        });
      }

      const before = doc.toJSON();
      await doc.softDelete(req.user._id);

      await createAuditLog({
        actor: req.user._id,
        actorModel: req.user.model,
        actorEmail: req.user.email,
        action: 'delete',
        entityType,
        entityId: doc._id,
        before,
        after: doc.toJSON(),
        req,
      });

      return res.status(200).json({
        success: true,
        data: doc,
        message: `${label} silindi (soft delete).`,
      });
    } catch (err) {
      return next(err);
    }
  };

  return { list, create, update, remove };
};

const documentTypes = createConfigHandlers({
  Model: DocumentType,
  entityType: 'DocumentType',
  label: 'Evrak turu',
});

const eventTypes = createConfigHandlers({
  Model: EventType,
  entityType: 'EventType',
  label: 'Etkinlik turu',
});

const venues = createConfigHandlers({
  Model: Venue,
  entityType: 'Venue',
  label: 'Mekan',
});

const faculties = createConfigHandlers({
  Model: Faculty,
  entityType: 'Faculty',
  label: 'Fakulte',
});

const departments = createConfigHandlers({
  Model: Department,
  entityType: 'Department',
  label: 'Bolum',
  populate: {
    path: 'faculty',
    select: 'name isDeleted',
    options: { withDeleted: true },
  },
  extraFilter: (req) => {
    if (!req.query.faculty) return {};
    if (!isValidId(req.query.faculty)) {
      return { __error: 'Gecersiz fakulte ID filtresi.' };
    }
    return { faculty: req.query.faculty };
  },
  validatePayload: async (body, isUpdate) => {
    if (body.faculty === undefined) {
      if (!isUpdate) {
        return { error: 'Fakulte ID zorunludur.', status: 400 };
      }
      return { fields: {} };
    }
    if (!isValidId(body.faculty)) {
      return { error: 'Gecersiz fakulte ID formati.', status: 400 };
    }
    const facultyDoc = await Faculty.findById(body.faculty);
    if (!facultyDoc) {
      return { error: 'Belirtilen fakulte bulunamadi.', status: 404 };
    }
    return { fields: { faculty: body.faculty } };
  },
});

const requestTypes = createConfigHandlers({
  Model: RequestType,
  entityType: 'RequestType',
  label: 'Talep turu',
});

module.exports = {
  documentTypes,
  eventTypes,
  venues,
  faculties,
  departments,
  requestTypes,
};
