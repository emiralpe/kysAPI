const express = require('express');
const auth = require('../middleware/auth');
const authorizeRoles = require('../middleware/role');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const {
  uploadSingle,
  uploadFields,
  uploadAny,
} = require('../middleware/upload');
const {
  createDocumentValidation,
  updateDocumentValidation,
  createActivityRequestValidation,
  updateActivityRequestValidation,
  createActivityValidation,
  updateActivityValidation,
  addMemberValidation,
  createOutgoingRequestValidation,
  updateOutgoingRequestValidation,
} = require('../middleware/validation');
const {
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
} = require('../controllers/clubController');

const router = express.Router();

router.use(auth, authorizeRoles('club'), requirePasswordChange);

const activityMediaUpload = uploadFields([
  { name: 'photos', maxCount: 15 },
  { name: 'videos', maxCount: 5 },
]);

/**
 * @swagger
 * tags:
 *   name: Club
 *   description: Ogrenci kulubu dashboard, evrak, faaliyet, uye ve talep modulleri
 */

/**
 * @swagger
 * /club/dashboard:
 *   get:
 *     summary: Kulup dashboard metriklerini getir (4 metrik, ay ay aggregation)
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *           example: 2026
 *     responses:
 *       200:
 *         description: Yillik ortalama faaliyet, toplam faaliyet, aylik uye artis/azalis ve toplam uye sayisi
 *       401:
 *         description: Yetkisiz
 *       403:
 *         description: Ilk giris sifresi degistirilmemis veya yetkisiz rol
 */
router.get('/dashboard', getDashboard);

/**
 * @swagger
 * /club/documents:
 *   get:
 *     summary: Kulube ait evraklari listele
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: ownerType
 *         schema:
 *           type: string
 *           enum: [Club, SKSStaff]
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, approved, rejected]
 *     responses:
 *       200:
 *         description: Evraklar listelendi
 *   post:
 *     summary: Yeni evrak yukle (multipart/form-data)
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [type, name, date]
 *             properties:
 *               type:
 *                 type: string
 *                 description: DocumentType ObjectId
 *                 example: 65a1b2c3d4e5f67890123401
 *               name:
 *                 type: string
 *                 example: Yillik Faaliyet Raporu
 *               date:
 *                 type: string
 *                 format: date
 *                 example: "2026-03-01"
 *               note:
 *                 type: string
 *                 example: 2025-2026 guz donemi raporu
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Evrak eki (pdf, docx, xlsx, jpg, png, mp4 - maks 10MB)
 *     responses:
 *       201:
 *         description: Evrak olusturuldu
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router
  .route('/documents')
  .get(getDocuments)
  .post(
    uploadSingle('file'),
    createDocumentValidation,
    createDocument
  );

/**
 * @swagger
 * /club/documents/{id}:
 *   put:
 *     summary: Kulubun kendi evragini guncelle
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               type:
 *                 type: string
 *               name:
 *                 type: string
 *               date:
 *                 type: string
 *                 format: date
 *               note:
 *                 type: string
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Evrak guncellendi
 *       404:
 *         description: Evrak bulunamadi
 *   delete:
 *     summary: Kulubun kendi evragini soft delete ile sil
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Evrak silindi
 */
router
  .route('/documents/:id')
  .put(
    uploadSingle('file'),
    updateDocumentValidation,
    updateDocument
  )
  .delete(deleteDocument);

/**
 * @swagger
 * /club/activity-requests:
 *   get:
 *     summary: Kulubun faaliyet taleplerini listele
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, approved, rejected]
 *     responses:
 *       200:
 *         description: Faaliyet talepleri listelendi
 *   post:
 *     summary: Yeni faaliyet talebi olustur (PDF A-F tum bolumler)
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [requestingUnits, eventName, startDateTime, endDateTime]
 *             properties:
 *               requestingUnits:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["Yazilim ve Inovasyon Kulubu"]
 *               requestDate:
 *                 type: string
 *                 format: date-time
 *               eventName:
 *                 type: string
 *                 example: Yapay Zeka ve Kariyer Zirvesi
 *               startDateTime:
 *                 type: string
 *                 format: date-time
 *                 example: "2026-04-15T10:00:00.000Z"
 *               endDateTime:
 *                 type: string
 *                 format: date-time
 *                 example: "2026-04-15T17:00:00.000Z"
 *               rehearsalRequested:
 *                 type: boolean
 *                 example: true
 *               rehearsalDateTime:
 *                 type: string
 *                 format: date-time
 *                 example: "2026-04-14T14:00:00.000Z"
 *               eventTypes:
 *                 type: array
 *                 items:
 *                   type: string
 *               manualEventTypes:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["Teknoloji Zirvesi"]
 *               venue:
 *                 type: string
 *               manualVenue:
 *                 type: string
 *                 example: Ana Konferans Salonu
 *               technicalRequests:
 *                 type: object
 *                 properties:
 *                   newsCoverage:
 *                     type: boolean
 *                   photo:
 *                     type: boolean
 *                   video:
 *                     type: boolean
 *               protocolParticipation:
 *                 type: boolean
 *               vipLoungeUsage:
 *                 type: boolean
 *               guests:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     fullName:
 *                       type: string
 *                     title:
 *                       type: string
 *                     institution:
 *                       type: string
 *                     topicTitle:
 *                       type: string
 *                     cvFileUrl:
 *                       type: string
 *               guestLogistics:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     guestName:
 *                       type: string
 *                     accommodationRequested:
 *                       type: boolean
 *                     accommodationPayingUnit:
 *                       type: string
 *                     transportationRequested:
 *                       type: boolean
 *                     transportationPayingUnit:
 *                       type: string
 *               budgetItems:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     requestedItem:
 *                       type: string
 *                     requestedQuantity:
 *                       type: number
 *                     payingUnit:
 *                       type: string
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [requestingUnits, eventName, startDateTime, endDateTime]
 *             properties:
 *               requestingUnits:
 *                 type: string
 *                 description: JSON array veya virgul ile ayrilmis birim listesi
 *               eventName:
 *                 type: string
 *               startDateTime:
 *                 type: string
 *               endDateTime:
 *                 type: string
 *               guests:
 *                 type: string
 *                 description: JSON array string
 *               guestLogistics:
 *                 type: string
 *                 description: JSON array string
 *               budgetItems:
 *                 type: string
 *                 description: JSON array string
 *               guestCvs:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       201:
 *         description: Faaliyet talebi olusturuldu
 */
router
  .route('/activity-requests')
  .get(getActivityRequests)
  .post(
    uploadAny(),
    createActivityRequestValidation,
    createActivityRequest
  );

/**
 * @swagger
 * /club/activity-requests/{id}:
 *   put:
 *     summary: Sadece pending durumundaki faaliyet talebini guncelle
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Faaliyet talebi guncellendi
 *       400:
 *         description: Pending disindaki talep guncellenemez
 *   delete:
 *     summary: Sadece pending durumundaki faaliyet talebini sil (soft delete)
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Faaliyet talebi silindi
 *       400:
 *         description: Pending disindaki talep silinemez
 */
router
  .route('/activity-requests/:id')
  .put(
    uploadAny(),
    updateActivityRequestValidation,
    updateActivityRequest
  )
  .delete(deleteActivityRequest);

/**
 * @swagger
 * /club/activities:
 *   get:
 *     summary: Kulubun gerceklestirdigi faaliyetleri listele
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Faaliyetler listelendi
 *   post:
 *     summary: Gerceklestirilen faaliyet girisi (multipart/form-data)
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name, startDate, endDate, startTime, endTime]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Bahar Hackathonu 2026
 *               activityRequest:
 *                 type: string
 *               eventTypes:
 *                 type: string
 *                 description: EventType ID dizisi (JSON array veya virgul ile ayrilmis)
 *               manualEventTypes:
 *                 type: string
 *               venue:
 *                 type: string
 *               manualVenue:
 *                 type: string
 *               startDate:
 *                 type: string
 *                 format: date
 *                 example: "2026-04-20"
 *               endDate:
 *                 type: string
 *                 format: date
 *                 example: "2026-04-21"
 *               startTime:
 *                 type: string
 *                 example: "09:00"
 *               endTime:
 *                 type: string
 *                 example: "18:00"
 *               socialMediaShared:
 *                 type: boolean
 *               socialMediaLinks:
 *                 type: string
 *                 description: JSON array veya virgul ile ayrilmis URL listesi
 *               participants:
 *                 type: string
 *                 description: Student ObjectId dizisi (JSON array veya virgul ile ayrilmis)
 *               photos:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *               videos:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       201:
 *         description: Faaliyet kaydedildi
 */
router
  .route('/activities')
  .get(getActivities)
  .post(activityMediaUpload, createActivityValidation, createActivity);

/**
 * @swagger
 * /club/activities/{id}:
 *   put:
 *     summary: Gerceklestirilen faaliyeti guncelle
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               photos:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *               videos:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       200:
 *         description: Faaliyet guncellendi
 *   delete:
 *     summary: Gerceklestirilen faaliyeti soft delete ile sil
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Faaliyet silindi
 */
router
  .route('/activities/:id')
  .put(activityMediaUpload, updateActivityValidation, updateActivity)
  .delete(deleteActivity);

/**
 * @swagger
 * /club/members:
 *   get:
 *     summary: Kulup uyelerini listele
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Uyeler listelendi
 *   post:
 *     summary: Ogrenci numarasina gore kulube uye ekle
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [studentNumber]
 *             properties:
 *               studentNumber:
 *                 type: string
 *                 example: "20220105"
 *               joinDate:
 *                 type: string
 *                 format: date
 *     responses:
 *       201:
 *         description: Uye eklendi
 *       404:
 *         description: Ogrenci bulunamadi
 *       409:
 *         description: Ogrenci zaten aktif uye
 */
router
  .route('/members')
  .get(getMembers)
  .post(addMemberValidation, addMember);

/**
 * @swagger
 * /club/members/{id}:
 *   delete:
 *     summary: Uyeyi kulupten cikar (soft delete)
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Uye cikarildi
 */
router.delete('/members/:id', removeMember);

/**
 * @swagger
 * /club/requests/incoming:
 *   get:
 *     summary: SKS'den kulube gelen talepleri listele
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, approved, rejected]
 *     responses:
 *       200:
 *         description: Gelen talepler listelendi
 */
router.get('/requests/incoming', getIncomingRequests);

/**
 * @swagger
 * /club/requests/outgoing:
 *   get:
 *     summary: Kulubun SKS'ye gonderdigi talepleri listele
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, approved, rejected]
 *     responses:
 *       200:
 *         description: Giden talepler listelendi
 */
router.get('/requests/outgoing', getOutgoingRequests);

/**
 * @swagger
 * /club/requests/{id}/status:
 *   patch:
 *     summary: Gelen talebi onayla veya reddet (reddedilirse rejectReason zorunlu)
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [approved, rejected]
 *                 example: rejected
 *               rejectReason:
 *                 type: string
 *                 example: Etkinlik takvimimizle cakismaktadir.
 *     responses:
 *       200:
 *         description: Talep durumu guncellendi
 *       400:
 *         description: Gecersiz durum veya eksik red nedeni
 */
router.patch('/requests/:id/status', updateIncomingRequestStatus);

/**
 * @swagger
 * /club/requests:
 *   post:
 *     summary: SKS'ye giden talep olustur (dosya eki destekli)
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [type, title, detail]
 *             properties:
 *               type:
 *                 type: string
 *                 description: RequestType ObjectId
 *               title:
 *                 type: string
 *                 example: Stand Tahsis Talebi
 *               detail:
 *                 type: string
 *                 example: 10-12 Nisan tarihleri icin merkez fuayede stand talebi
 *               date:
 *                 type: string
 *                 format: date
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Giden talep olusturuldu
 */
router.post(
  '/requests',
  uploadSingle('file'),
  createOutgoingRequestValidation,
  createOutgoingRequest
);

/**
 * @swagger
 * /club/requests/{id}:
 *   put:
 *     summary: Pending durumundaki giden talebi guncelle
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               type:
 *                 type: string
 *               title:
 *                 type: string
 *               detail:
 *                 type: string
 *               date:
 *                 type: string
 *                 format: date
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Giden talep guncellendi
 *   delete:
 *     summary: Pending durumundaki giden talebi soft delete ile sil
 *     tags: [Club]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Giden talep silindi
 */
router
  .route('/requests/:id')
  .put(
    uploadSingle('file'),
    updateOutgoingRequestValidation,
    updateOutgoingRequest
  )
  .delete(deleteOutgoingRequest);

module.exports = router;
