const mongoose = require('mongoose');
const Document = require('../models/Document');
const DocumentType = require('../models/DocumentType');
const ActivityRequest = require('../models/ActivityRequest');
const Activity = require('../models/Activity');
const EventType = require('../models/EventType');
const Venue = require('../models/Venue');
const Student = require('../models/Student');
const ClubMember = require('../models/ClubMember');
const Request = require('../models/Request');
const RequestType = require('../models/RequestType');
const { createAuditLog } = require('../middleware/auditLogger');
const { getDashboardMetrics } = require('../utils/dashboardHelper');
const {
  toFileUrl,
  toFileUrls,
  parseJsonField,
  parseBooleanField,
  parseArrayField,
} = require('../utils/fileHelper');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const logClubAudit = (req, { action, entityType, entityId, before = null, after = null }) =>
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

const resolveEventTypesAndVenue = async (body) => {
  const rawEventTypes = parseArrayField(body.eventTypes, [], 'eventTypes');
  const manualEventTypes = parseArrayField(
    body.manualEventTypes,
    [],
    'manualEventTypes'
  );

  const validEventTypeIds = [];
  for (const etId of rawEventTypes) {
    if (!isValidId(etId)) {
      return { error: `Gecersiz etkinlik turu ID: ${etId}`, status: 400 };
    }
    validEventTypeIds.push(etId);
  }

  if (validEventTypeIds.length > 0) {
    const count = await EventType.countDocuments({
      _id: { $in: validEventTypeIds },
    });
    if (count !== validEventTypeIds.length) {
      return { error: 'Secilen etkinlik turlerinden biri bulunamadi.', status: 404 };
    }
  }

  let venueId = body.venue || null;
  if (venueId === '') venueId = null;
  if (venueId) {
    if (!isValidId(venueId)) {
      return { error: 'Gecersiz mekan ID formati.', status: 400 };
    }
    const venueDoc = await Venue.findById(venueId);
    if (!venueDoc) {
      return { error: 'Secilen mekan bulunamadi.', status: 404 };
    }
  }

  const manualVenue = body.manualVenue ? String(body.manualVenue).trim() : null;

  return {
    eventTypes: validEventTypeIds,
    manualEventTypes,
    venue: venueId,
    manualVenue,
  };
};

// --- 4.1 Dashboard ---

const getDashboard = async (req, res, next) => {
  try {
    const metrics = await getDashboardMetrics({
      clubIds: [req.user._id],
      year: req.query.year,
    });

    return res.status(200).json({
      success: true,
      data: metrics,
      message: 'Kulup dashboard verileri getirildi.',
    });
  } catch (err) {
    return next(err);
  }
};

// --- 4.2-4.5 Evraklar ---

const createDocument = async (req, res, next) => {
  try {
    const { type, name, date, note } = req.body || {};

    if (!type || !name || !date) {
      return res.status(400).json({
        success: false,
        message: 'Evrak turu (type), evrak adi (name) ve tarih (date) zorunludur.',
      });
    }

    if (!isValidId(type)) {
      return res.status(400).json({ success: false, message: 'Gecersiz evrak turu ID.' });
    }

    const docType = await DocumentType.findById(type);
    if (!docType) {
      return res.status(404).json({ success: false, message: 'Evrak turu bulunamadi.' });
    }

    const fileUrl = toFileUrl(req.file) || req.body.fileUrl || null;

    const doc = await Document.create({
      type,
      name: String(name).trim(),
      date,
      note: note ? String(note).trim() : '',
      fileUrl,
      ownerType: 'Club',
      ownerId: req.user._id,
      recipientClub: null,
      status: 'pending',
      createdBy: req.user._id,
    });

    await doc.populate('type', 'name');

    await logClubAudit(req, {
      action: 'create',
      entityType: 'Document',
      entityId: doc._id,
      after: doc.toJSON(),
    });

    return res.status(201).json({
      success: true,
      data: doc,
      message: 'Evrak basariyla olusturuldu.',
    });
  } catch (err) {
    return next(err);
  }
};

const getDocuments = async (req, res, next) => {
  try {
    const filter = {
      $or: [
        { ownerType: 'Club', ownerId: req.user._id },
        { ownerType: 'SKSStaff', recipientClub: req.user._id },
      ],
    };

    if (req.query.ownerType === 'Club') {
      delete filter.$or;
      filter.ownerType = 'Club';
      filter.ownerId = req.user._id;
    } else if (req.query.ownerType === 'SKSStaff') {
      delete filter.$or;
      filter.ownerType = 'SKSStaff';
      filter.recipientClub = req.user._id;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const docs = await Document.find(filter)
      .populate({ path: 'type', select: 'name', options: { withDeleted: true } })
      .populate({ path: 'recipientClub', select: 'name', options: { withDeleted: true } })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: docs,
      message: 'Evraklar listelendi.',
    });
  } catch (err) {
    return next(err);
  }
};

const updateDocument = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Gecersiz evrak ID.' });
    }

    const doc = await Document.findOne({
      _id: id,
      ownerType: 'Club',
      ownerId: req.user._id,
    });

    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'Evrak bulunamadi veya guncelleme yetkiniz yok.',
      });
    }

    const before = doc.toJSON();
    const { type, name, date, note } = req.body || {};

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

    if (name !== undefined) doc.name = String(name).trim();
    if (date !== undefined) doc.date = date;
    if (note !== undefined) doc.note = String(note).trim();
    if (req.file) doc.fileUrl = toFileUrl(req.file);

    await doc.save();
    await doc.populate('type', 'name');

    await logClubAudit(req, {
      action: 'update',
      entityType: 'Document',
      entityId: doc._id,
      before,
      after: doc.toJSON(),
    });

    return res.status(200).json({
      success: true,
      data: doc,
      message: 'Evrak guncellendi.',
    });
  } catch (err) {
    return next(err);
  }
};

const deleteDocument = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Gecersiz evrak ID.' });
    }

    const doc = await Document.findOne({
      _id: id,
      ownerType: 'Club',
      ownerId: req.user._id,
    });

    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'Evrak bulunamadi veya silme yetkiniz yok.',
      });
    }

    const before = doc.toJSON();
    await doc.softDelete(req.user._id);

    await logClubAudit(req, {
      action: 'delete',
      entityType: 'Document',
      entityId: doc._id,
      before,
      after: doc.toJSON(),
    });

    return res.status(200).json({
      success: true,
      data: doc,
      message: 'Evrak silindi (soft delete).',
    });
  } catch (err) {
    return next(err);
  }
};

// --- 4.6-4.9 Faaliyet Talepleri ---

const buildActivityRequestPayload = async (req) => {
  const body = req.body || {};
  const requestingUnits = parseArrayField(
    body.requestingUnits,
    [],
    'requestingUnits'
  );
  const technicalRequests = parseJsonField(
    body.technicalRequests,
    undefined,
    'technicalRequests'
  );
  const guests = parseJsonField(body.guests, [], 'guests');
  const guestLogistics = parseJsonField(
    body.guestLogistics,
    [],
    'guestLogistics'
  );
  const budgetItems = parseJsonField(body.budgetItems, [], 'budgetItems');

  const resolvedRefs = await resolveEventTypesAndVenue(body);
  if (resolvedRefs.error) return resolvedRefs;

  if (Array.isArray(guests) && Array.isArray(req.files) && req.files.length > 0) {
    const cvFiles = req.files.filter((f) => f.fieldname === 'guestCvs');
    guests.forEach((guest, index) => {
      if (cvFiles[index] && !guest.cvFileUrl) {
        guest.cvFileUrl = toFileUrl(cvFiles[index]);
      }
    });
  }

  return {
    requestingUnits,
    requestDate: body.requestDate || new Date(),
    eventName: body.eventName ? String(body.eventName).trim() : undefined,
    startDateTime: body.startDateTime,
    endDateTime: body.endDateTime,
    rehearsalRequested:
      body.rehearsalRequested !== undefined
        ? parseBooleanField(body.rehearsalRequested, false)
        : undefined,
    rehearsalDateTime: body.rehearsalDateTime || null,
    eventTypes: resolvedRefs.eventTypes,
    manualEventTypes: resolvedRefs.manualEventTypes,
    venue: resolvedRefs.venue,
    manualVenue: resolvedRefs.manualVenue,
    technicalRequests: technicalRequests
      ? {
          newsCoverage: parseBooleanField(technicalRequests.newsCoverage, false),
          photo: parseBooleanField(technicalRequests.photo, false),
          video: parseBooleanField(technicalRequests.video, false),
        }
      : undefined,
    protocolParticipation:
      body.protocolParticipation !== undefined
        ? parseBooleanField(body.protocolParticipation, false)
        : undefined,
    vipLoungeUsage:
      body.vipLoungeUsage !== undefined
        ? parseBooleanField(body.vipLoungeUsage, false)
        : undefined,
    guests: Array.isArray(guests) ? guests : [],
    guestLogistics: Array.isArray(guestLogistics) ? guestLogistics : [],
    budgetItems: Array.isArray(budgetItems) ? budgetItems : [],
  };
};

const createActivityRequest = async (req, res, next) => {
  try {
    const payload = await buildActivityRequestPayload(req);
    if (payload.error) {
      return res.status(payload.status).json({
        success: false,
        message: payload.error,
      });
    }

    if (
      payload.requestingUnits.length === 0 ||
      !payload.eventName ||
      !payload.startDateTime ||
      !payload.endDateTime
    ) {
      return res.status(400).json({
        success: false,
        message:
          'requestingUnits, eventName, startDateTime ve endDateTime alanlari zorunludur.',
      });
    }

    const created = await ActivityRequest.create({
      ...payload,
      club: req.user._id,
      status: 'pending',
    });

    await created.populate([
      { path: 'eventTypes', select: 'name' },
      { path: 'venue', select: 'name' },
    ]);

    await logClubAudit(req, {
      action: 'create',
      entityType: 'ActivityRequest',
      entityId: created._id,
      after: created.toJSON(),
    });

    return res.status(201).json({
      success: true,
      data: created,
      message: 'Faaliyet talebi olusturuldu.',
    });
  } catch (err) {
    if (err.statusCode === 400) {
      return res.status(400).json({ success: false, message: err.message });
    }
    return next(err);
  }
};

const getActivityRequests = async (req, res, next) => {
  try {
    const filter = { club: req.user._id };
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const items = await ActivityRequest.find(filter)
      .populate({ path: 'eventTypes', select: 'name', options: { withDeleted: true } })
      .populate({ path: 'venue', select: 'name', options: { withDeleted: true } })
      .populate({ path: 'reviewedBy', select: 'firstName lastName unit', options: { withDeleted: true } })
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

const updateActivityRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Gecersiz faaliyet talebi ID.' });
    }

    const doc = await ActivityRequest.findOne({ _id: id, club: req.user._id });
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Faaliyet talebi bulunamadi.' });
    }

    if (doc.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Yalnizca beklemedeki (pending) faaliyet talepleri guncellenebilir.',
      });
    }

    const before = doc.toJSON();
    const body = req.body || {};
    const payload = await buildActivityRequestPayload(req);
    if (payload.error) {
      return res.status(payload.status).json({ success: false, message: payload.error });
    }

    if (body.requestingUnits !== undefined) doc.requestingUnits = payload.requestingUnits;
    if (body.requestDate !== undefined) doc.requestDate = payload.requestDate;
    if (body.eventName !== undefined) doc.eventName = payload.eventName;
    if (body.startDateTime !== undefined) doc.startDateTime = payload.startDateTime;
    if (body.endDateTime !== undefined) doc.endDateTime = payload.endDateTime;
    if (body.rehearsalRequested !== undefined) doc.rehearsalRequested = payload.rehearsalRequested;
    if (body.rehearsalDateTime !== undefined) doc.rehearsalDateTime = payload.rehearsalDateTime;
    if (body.eventTypes !== undefined) doc.eventTypes = payload.eventTypes;
    if (body.manualEventTypes !== undefined) doc.manualEventTypes = payload.manualEventTypes;
    if (body.venue !== undefined) doc.venue = payload.venue;
    if (body.manualVenue !== undefined) doc.manualVenue = payload.manualVenue;
    if (body.technicalRequests !== undefined) doc.technicalRequests = payload.technicalRequests;
    if (body.protocolParticipation !== undefined) doc.protocolParticipation = payload.protocolParticipation;
    if (body.vipLoungeUsage !== undefined) doc.vipLoungeUsage = payload.vipLoungeUsage;
    if (body.guests !== undefined) doc.guests = payload.guests;
    if (body.guestLogistics !== undefined) doc.guestLogistics = payload.guestLogistics;
    if (body.budgetItems !== undefined) doc.budgetItems = payload.budgetItems;

    await doc.save();
    await doc.populate([
      { path: 'eventTypes', select: 'name' },
      { path: 'venue', select: 'name' },
    ]);

    await logClubAudit(req, {
      action: 'update',
      entityType: 'ActivityRequest',
      entityId: doc._id,
      before,
      after: doc.toJSON(),
    });

    return res.status(200).json({
      success: true,
      data: doc,
      message: 'Faaliyet talebi guncellendi.',
    });
  } catch (err) {
    if (err.statusCode === 400) {
      return res.status(400).json({ success: false, message: err.message });
    }
    return next(err);
  }
};

const deleteActivityRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Gecersiz faaliyet talebi ID.' });
    }

    const doc = await ActivityRequest.findOne({ _id: id, club: req.user._id });
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Faaliyet talebi bulunamadi.' });
    }

    if (doc.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Yalnizca beklemedeki (pending) faaliyet talepleri silinebilir.',
      });
    }

    const before = doc.toJSON();
    await doc.softDelete(req.user._id);

    await logClubAudit(req, {
      action: 'delete',
      entityType: 'ActivityRequest',
      entityId: doc._id,
      before,
      after: doc.toJSON(),
    });

    return res.status(200).json({
      success: true,
      data: doc,
      message: 'Faaliyet talebi silindi (soft delete).',
    });
  } catch (err) {
    return next(err);
  }
};

// --- 4.10-4.13 Gerceklestirilen Faaliyetler ---

const validateParticipantIds = async (rawParticipants) => {
  const participantIds = parseArrayField(rawParticipants, [], 'participants');
  for (const sid of participantIds) {
    if (!isValidId(sid)) {
      return { error: `Gecersiz katilimci ogrenci ID: ${sid}`, status: 400 };
    }
  }

  if (participantIds.length > 0) {
    const count = await Student.countDocuments({ _id: { $in: participantIds } });
    if (count !== participantIds.length) {
      return { error: 'Katilimcilar arasinda bulunamayan ogrenci ID var.', status: 404 };
    }
  }

  return { participantIds };
};

const createActivity = async (req, res, next) => {
  try {
    const body = req.body || {};
    const { name, startDate, endDate, startTime, endTime, activityRequest } = body;

    if (!name || !startDate || !endDate || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: 'name, startDate, endDate, startTime ve endTime alanlari zorunludur.',
      });
    }

    if (activityRequest) {
      if (!isValidId(activityRequest)) {
        return res.status(400).json({ success: false, message: 'Gecersiz activityRequest ID.' });
      }
      const reqDoc = await ActivityRequest.findOne({
        _id: activityRequest,
        club: req.user._id,
      });
      if (!reqDoc) {
        return res.status(404).json({ success: false, message: 'Bagli faaliyet talebi bulunamadi.' });
      }
    }

    const resolvedRefs = await resolveEventTypesAndVenue(body);
    if (resolvedRefs.error) {
      return res.status(resolvedRefs.status).json({ success: false, message: resolvedRefs.error });
    }

    const participantCheck = await validateParticipantIds(body.participants);
    if (participantCheck.error) {
      return res.status(participantCheck.status).json({ success: false, message: participantCheck.error });
    }

    const photos = [
      ...toFileUrls(req.files?.photos),
      ...parseArrayField(body.photos, [], 'photos'),
    ];
    const videos = [
      ...toFileUrls(req.files?.videos),
      ...parseArrayField(body.videos, [], 'videos'),
    ];

    const activity = await Activity.create({
      club: req.user._id,
      activityRequest: activityRequest || null,
      name: String(name).trim(),
      eventTypes: resolvedRefs.eventTypes,
      manualEventTypes: resolvedRefs.manualEventTypes,
      venue: resolvedRefs.venue,
      manualVenue: resolvedRefs.manualVenue,
      startDate,
      endDate,
      startTime: String(startTime).trim(),
      endTime: String(endTime).trim(),
      photos,
      videos,
      socialMediaShared: parseBooleanField(body.socialMediaShared, false),
      socialMediaLinks: parseArrayField(
        body.socialMediaLinks,
        [],
        'socialMediaLinks'
      ),
      participants: participantCheck.participantIds,
    });

    await activity.populate([
      { path: 'eventTypes', select: 'name' },
      { path: 'venue', select: 'name' },
      { path: 'participants', select: 'firstName lastName studentNumber email' },
    ]);

    await logClubAudit(req, {
      action: 'create',
      entityType: 'Activity',
      entityId: activity._id,
      after: activity.toJSON(),
    });

    return res.status(201).json({
      success: true,
      data: activity,
      message: 'Gerceklestirilen faaliyet kaydedildi.',
    });
  } catch (err) {
    if (err.statusCode === 400) {
      return res.status(400).json({ success: false, message: err.message });
    }
    return next(err);
  }
};

const getActivities = async (req, res, next) => {
  try {
    const items = await Activity.find({ club: req.user._id })
      .populate({ path: 'eventTypes', select: 'name', options: { withDeleted: true } })
      .populate({ path: 'venue', select: 'name', options: { withDeleted: true } })
      .populate({
        path: 'participants',
        select: 'firstName lastName studentNumber email',
        options: { withDeleted: true },
      })
      .populate({ path: 'activityRequest', select: 'eventName status', options: { withDeleted: true } })
      .sort({ startDate: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: items,
      message: 'Gerceklestirilen faaliyetler listelendi.',
    });
  } catch (err) {
    return next(err);
  }
};

const updateActivity = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Gecersiz faaliyet ID.' });
    }

    const activity = await Activity.findOne({ _id: id, club: req.user._id });
    if (!activity) {
      return res.status(404).json({ success: false, message: 'Faaliyet bulunamadi.' });
    }

    const before = activity.toJSON();
    const body = req.body || {};

    if (body.eventTypes !== undefined || body.manualEventTypes !== undefined || body.venue !== undefined || body.manualVenue !== undefined) {
      const resolvedRefs = await resolveEventTypesAndVenue(body);
      if (resolvedRefs.error) {
        return res.status(resolvedRefs.status).json({ success: false, message: resolvedRefs.error });
      }
      if (body.eventTypes !== undefined) activity.eventTypes = resolvedRefs.eventTypes;
      if (body.manualEventTypes !== undefined) activity.manualEventTypes = resolvedRefs.manualEventTypes;
      if (body.venue !== undefined) activity.venue = resolvedRefs.venue;
      if (body.manualVenue !== undefined) activity.manualVenue = resolvedRefs.manualVenue;
    }

    if (body.participants !== undefined) {
      const participantCheck = await validateParticipantIds(body.participants);
      if (participantCheck.error) {
        return res.status(participantCheck.status).json({ success: false, message: participantCheck.error });
      }
      activity.participants = participantCheck.participantIds;
    }

    if (body.name !== undefined) activity.name = String(body.name).trim();
    if (body.startDate !== undefined) activity.startDate = body.startDate;
    if (body.endDate !== undefined) activity.endDate = body.endDate;
    if (body.startTime !== undefined) activity.startTime = String(body.startTime).trim();
    if (body.endTime !== undefined) activity.endTime = String(body.endTime).trim();
    if (body.socialMediaShared !== undefined) {
      activity.socialMediaShared = parseBooleanField(body.socialMediaShared, false);
    }
    if (body.socialMediaLinks !== undefined) {
      activity.socialMediaLinks = parseArrayField(body.socialMediaLinks, [], 'socialMediaLinks');
    }

    const uploadedPhotos = toFileUrls(req.files?.photos);
    const uploadedVideos = toFileUrls(req.files?.videos);
    if (uploadedPhotos.length > 0 || body.photos !== undefined) {
      const bodyPhotos = body.photos !== undefined ? parseArrayField(body.photos, [], 'photos') : activity.photos;
      activity.photos = [...bodyPhotos, ...uploadedPhotos];
    }
    if (uploadedVideos.length > 0 || body.videos !== undefined) {
      const bodyVideos = body.videos !== undefined ? parseArrayField(body.videos, [], 'videos') : activity.videos;
      activity.videos = [...bodyVideos, ...uploadedVideos];
    }

    await activity.save();
    await activity.populate([
      { path: 'eventTypes', select: 'name' },
      { path: 'venue', select: 'name' },
      { path: 'participants', select: 'firstName lastName studentNumber email' },
    ]);

    await logClubAudit(req, {
      action: 'update',
      entityType: 'Activity',
      entityId: activity._id,
      before,
      after: activity.toJSON(),
    });

    return res.status(200).json({
      success: true,
      data: activity,
      message: 'Faaliyet guncellendi.',
    });
  } catch (err) {
    if (err.statusCode === 400) {
      return res.status(400).json({ success: false, message: err.message });
    }
    return next(err);
  }
};

const deleteActivity = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Gecersiz faaliyet ID.' });
    }

    const activity = await Activity.findOne({ _id: id, club: req.user._id });
    if (!activity) {
      return res.status(404).json({ success: false, message: 'Faaliyet bulunamadi.' });
    }

    const before = activity.toJSON();
    await activity.softDelete(req.user._id);

    await logClubAudit(req, {
      action: 'delete',
      entityType: 'Activity',
      entityId: activity._id,
      before,
      after: activity.toJSON(),
    });

    return res.status(200).json({
      success: true,
      data: activity,
      message: 'Faaliyet silindi (soft delete).',
    });
  } catch (err) {
    return next(err);
  }
};

// --- 4.14-4.16 Uyeler ---

const addMember = async (req, res, next) => {
  try {
    const { studentNumber, joinDate } = req.body || {};

    if (!studentNumber) {
      return res.status(400).json({
        success: false,
        message: 'Ogrenci numarasi (studentNumber) zorunludur.',
      });
    }

    const student = await Student.findOne({
      studentNumber: String(studentNumber).trim(),
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Belirtilen ogrenci numarasina ait ogrenci bulunamadi.',
      });
    }

    const existingMember = await ClubMember.findOne({
      club: req.user._id,
      student: student._id,
      isActive: true,
    });

    if (existingMember) {
      return res.status(409).json({
        success: false,
        message: 'Bu ogrenci zaten kulubun aktif uyesi.',
      });
    }

    const member = await ClubMember.create({
      club: req.user._id,
      student: student._id,
      joinDate: joinDate || new Date(),
      isActive: true,
    });

    await member.populate({
      path: 'student',
      select: 'firstName lastName studentNumber phone email classYear faculty department',
      populate: [
        { path: 'faculty', select: 'name' },
        { path: 'department', select: 'name' },
      ],
    });

    await logClubAudit(req, {
      action: 'create',
      entityType: 'ClubMember',
      entityId: member._id,
      after: member.toJSON(),
    });

    return res.status(201).json({
      success: true,
      data: member,
      message: 'Uye kulube eklendi.',
    });
  } catch (err) {
    return next(err);
  }
};

const getMembers = async (req, res, next) => {
  try {
    const members = await ClubMember.find({ club: req.user._id })
      .populate({
        path: 'student',
        select: 'firstName lastName studentNumber phone email classYear faculty department',
        options: { withDeleted: true },
        populate: [
          { path: 'faculty', select: 'name', options: { withDeleted: true } },
          { path: 'department', select: 'name', options: { withDeleted: true } },
        ],
      })
      .sort({ joinDate: -1 });

    return res.status(200).json({
      success: true,
      data: members,
      message: 'Kulup uyeleri listelendi.',
    });
  } catch (err) {
    return next(err);
  }
};

const removeMember = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Gecersiz uye kayit ID.' });
    }

    const member = await ClubMember.findOne({ _id: id, club: req.user._id });
    if (!member) {
      return res.status(404).json({ success: false, message: 'Kulup uyesi bulunamadi.' });
    }

    const before = member.toJSON();
    member.isActive = false;
    member.leaveDate = new Date();
    await member.softDelete(req.user._id);

    await logClubAudit(req, {
      action: 'delete',
      entityType: 'ClubMember',
      entityId: member._id,
      before,
      after: member.toJSON(),
    });

    return res.status(200).json({
      success: true,
      data: member,
      message: 'Uye kulupten cikarildi (soft delete).',
    });
  } catch (err) {
    return next(err);
  }
};

// --- 4.17-4.22 Talepler ---

const getIncomingRequests = async (req, res, next) => {
  try {
    const filter = { direction: 'sks_to_club', toClub: req.user._id };
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const items = await Request.find(filter)
      .populate({ path: 'type', select: 'name', options: { withDeleted: true } })
      .populate({ path: 'fromSKS', select: 'firstName lastName unit email', options: { withDeleted: true } })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: items,
      message: 'Gelen talepler listelendi.',
    });
  } catch (err) {
    return next(err);
  }
};

const updateIncomingRequestStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, rejectReason } = req.body || {};

    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Gecersiz talep ID.' });
    }

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'status alani approved veya rejected olmalidir.',
      });
    }

    if (status === 'rejected' && (!rejectReason || !String(rejectReason).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Talep reddedilirken red nedeni (rejectReason) zorunludur.',
      });
    }

    const requestDoc = await Request.findOne({
      _id: id,
      direction: 'sks_to_club',
      toClub: req.user._id,
    });

    if (!requestDoc) {
      return res.status(404).json({ success: false, message: 'Gelen talep bulunamadi.' });
    }

    if (requestDoc.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Yalnizca beklemedeki (pending) talepler yanitlanabilir.',
      });
    }

    const before = requestDoc.toJSON();
    requestDoc.status = status;
    requestDoc.rejectReason = rejectReason ? String(rejectReason).trim() : null;
    requestDoc.reviewedBy = req.user._id;
    requestDoc.reviewedByModel = 'Club';
    requestDoc.reviewedAt = new Date();
    await requestDoc.save();

    await logClubAudit(req, {
      action: status === 'approved' ? 'approve' : 'reject',
      entityType: 'Request',
      entityId: requestDoc._id,
      before,
      after: requestDoc.toJSON(),
    });

    return res.status(200).json({
      success: true,
      data: requestDoc,
      message:
        status === 'approved'
          ? 'Gelen talep onaylandi.'
          : 'Gelen talep reddedildi.',
    });
  } catch (err) {
    return next(err);
  }
};

const createOutgoingRequest = async (req, res, next) => {
  try {
    const { type, title, detail, date } = req.body || {};

    if (!type || !title || !detail) {
      return res.status(400).json({
        success: false,
        message: 'Talep turu (type), baslik (title) ve detay (detail) zorunludur.',
      });
    }

    if (!isValidId(type)) {
      return res.status(400).json({ success: false, message: 'Gecersiz talep turu ID.' });
    }

    const requestTypeDoc = await RequestType.findById(type);
    if (!requestTypeDoc) {
      return res.status(404).json({ success: false, message: 'Talep turu bulunamadi.' });
    }

    const fileUrl = toFileUrl(req.file) || req.body.fileUrl || null;

    const created = await Request.create({
      direction: 'club_to_sks',
      type,
      title: String(title).trim(),
      detail: String(detail).trim(),
      date: date || new Date(),
      status: 'pending',
      fileUrl,
      fromClub: req.user._id,
    });

    await created.populate('type', 'name');

    await logClubAudit(req, {
      action: 'create',
      entityType: 'Request',
      entityId: created._id,
      after: created.toJSON(),
    });

    return res.status(201).json({
      success: true,
      data: created,
      message: 'Giden talep olusturuldu.',
    });
  } catch (err) {
    return next(err);
  }
};

const getOutgoingRequests = async (req, res, next) => {
  try {
    const filter = { direction: 'club_to_sks', fromClub: req.user._id };
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const items = await Request.find(filter)
      .populate({ path: 'type', select: 'name', options: { withDeleted: true } })
      .populate({ path: 'reviewedBy', select: 'firstName lastName unit', options: { withDeleted: true } })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: items,
      message: 'Giden talepler listelendi.',
    });
  } catch (err) {
    return next(err);
  }
};

const updateOutgoingRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Gecersiz talep ID.' });
    }

    const requestDoc = await Request.findOne({
      _id: id,
      direction: 'club_to_sks',
      fromClub: req.user._id,
    });

    if (!requestDoc) {
      return res.status(404).json({ success: false, message: 'Giden talep bulunamadi.' });
    }

    if (requestDoc.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Yalnizca beklemedeki (pending) talepler guncellenebilir.',
      });
    }

    const before = requestDoc.toJSON();
    const { type, title, detail, date } = req.body || {};

    if (type !== undefined) {
      if (!isValidId(type)) {
        return res.status(400).json({ success: false, message: 'Gecersiz talep turu ID.' });
      }
      const reqType = await RequestType.findById(type);
      if (!reqType) {
        return res.status(404).json({ success: false, message: 'Talep turu bulunamadi.' });
      }
      requestDoc.type = type;
    }

    if (title !== undefined) requestDoc.title = String(title).trim();
    if (detail !== undefined) requestDoc.detail = String(detail).trim();
    if (date !== undefined) requestDoc.date = date;
    if (req.file) requestDoc.fileUrl = toFileUrl(req.file);

    await requestDoc.save();
    await requestDoc.populate('type', 'name');

    await logClubAudit(req, {
      action: 'update',
      entityType: 'Request',
      entityId: requestDoc._id,
      before,
      after: requestDoc.toJSON(),
    });

    return res.status(200).json({
      success: true,
      data: requestDoc,
      message: 'Giden talep guncellendi.',
    });
  } catch (err) {
    return next(err);
  }
};

const deleteOutgoingRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Gecersiz talep ID.' });
    }

    const requestDoc = await Request.findOne({
      _id: id,
      direction: 'club_to_sks',
      fromClub: req.user._id,
    });

    if (!requestDoc) {
      return res.status(404).json({ success: false, message: 'Giden talep bulunamadi.' });
    }

    if (requestDoc.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Yalnizca beklemedeki (pending) talepler silinebilir.',
      });
    }

    const before = requestDoc.toJSON();
    await requestDoc.softDelete(req.user._id);

    await logClubAudit(req, {
      action: 'delete',
      entityType: 'Request',
      entityId: requestDoc._id,
      before,
      after: requestDoc.toJSON(),
    });

    return res.status(200).json({
      success: true,
      data: requestDoc,
      message: 'Giden talep silindi (soft delete).',
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getDashboard,
  createDocument,
  getDocuments,
  updateDocument,
  deleteDocument,
  createActivityRequest,
  getActivityRequests,
  updateActivityRequest,
  deleteActivityRequest,
  createActivity,
  getActivities,
  updateActivity,
  deleteActivity,
  addMember,
  getMembers,
  removeMember,
  getIncomingRequests,
  updateIncomingRequestStatus,
  createOutgoingRequest,
  getOutgoingRequests,
  updateOutgoingRequest,
  deleteOutgoingRequest,
};
