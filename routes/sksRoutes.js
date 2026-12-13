const express = require('express');
const auth = require('../middleware/auth');
const authorizeRoles = require('../middleware/role');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const { uploadSingle } = require('../middleware/upload');
const {
  createSksDocumentValidation,
  updateSksDocumentValidation,
} = require('../middleware/validation');
const {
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
} = require('../controllers/sksController');

const router = express.Router();

router.use(auth, authorizeRoles('sks'), requirePasswordChange);

/**
 * @swagger
 * tags:
 *   name: SKS
 *   description: SKS personeli dashboard, evrak onay/gonderim, faaliyet onay ve kulup izleme modulleri
 */

/**
 * @swagger
 * /sks/dashboard:
 *   get:
 *     summary: Tum kuluplerin toplu dashboard metriklerini getir
 *     tags: [SKS]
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
 *         description: Tum kuluplerin yillik ortalama ve aylik metrikleri
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/dashboard', getDashboard);

/**
 * @swagger
 * /sks/documents/incoming:
 *   get:
 *     summary: Kuluplerin SKS'ye gonderdigi gelen evraklari listele
 *     tags: [SKS]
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
 *         description: Gelen evraklar listelendi
 */
router.get('/documents/incoming', getIncomingDocuments);

/**
 * @swagger
 * /sks/documents/outgoing:
 *   get:
 *     summary: SKS tarafindan kuluplere gonderilen giden evraklari listele
 *     tags: [SKS]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: recipientClub
 *         schema:
 *           type: string
 *       - in: query
 *         name: mine
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Giden evraklar listelendi
 */
router.get('/documents/outgoing', getOutgoingDocuments);

/**
 * @swagger
 * /sks/documents/{id}/status:
 *   patch:
 *     summary: Kulupten gelen evragi onayla veya reddet (reddedilirse rejectReason zorunlu)
 *     tags: [SKS]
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
 *                 example: Evrak uzerinde danisman imzasi eksik.
 *     responses:
 *       200:
 *         description: Evrak durumu guncellendi
 *       400:
 *         description: Gecersiz durum veya eksik red nedeni
 *       404:
 *         description: Evrak bulunamadi
 */
router.patch('/documents/:id/status', updateDocumentStatus);

/**
 * @swagger
 * /sks/documents:
 *   post:
 *     summary: Hedef kulube giden evrak olustur (multipart/form-data)
 *     tags: [SKS]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [type, name, date, recipientClub]
 *             properties:
 *               type:
 *                 type: string
 *                 description: DocumentType ObjectId
 *               name:
 *                 type: string
 *                 example: Donem Basi Duyuru ve Yonerge
 *               date:
 *                 type: string
 *                 format: date
 *                 example: "2026-03-05"
 *               note:
 *                 type: string
 *                 example: Tum etkinlik basvurulari en az 15 gun once yapilmalidir.
 *               recipientClub:
 *                 type: string
 *                 description: Alici Club ObjectId
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Evrak eki (pdf, docx, xlsx, jpg, png, mp4 - maks 10MB)
 *     responses:
 *       201:
 *         description: Giden evrak olusturuldu
 *       400:
 *         description: Eksik veya gecersiz veri
 *       404:
 *         description: Evrak turu veya alici kulup bulunamadi
 */
router.post(
  '/documents',
  uploadSingle('file'),
  createSksDocumentValidation,
  createOutgoingDocument
);

/**
 * @swagger
 * /sks/documents/{id}:
 *   put:
 *     summary: SKS'nin kendi olusturdugu giden evragi guncelle
 *     tags: [SKS]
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
 *               recipientClub:
 *                 type: string
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Giden evrak guncellendi
 *       404:
 *         description: Evrak bulunamadi veya yetki yok
 *   delete:
 *     summary: SKS'nin kendi olusturdugu giden evragi soft delete ile sil
 *     tags: [SKS]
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
 *         description: Giden evrak silindi
 *       404:
 *         description: Evrak bulunamadi veya yetki yok
 */
router
  .route('/documents/:id')
  .put(
    uploadSingle('file'),
    updateSksDocumentValidation,
    updateOutgoingDocument
  )
  .delete(deleteOutgoingDocument);

/**
 * @swagger
 * /sks/activity-requests:
 *   get:
 *     summary: Kuluplerin faaliyet taleplerini listele (varsayilan pending)
 *     tags: [SKS]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, approved, rejected, all]
 *           default: pending
 *     responses:
 *       200:
 *         description: Faaliyet talepleri listelendi
 */
router.get('/activity-requests', getActivityRequests);

/**
 * @swagger
 * /sks/activity-requests/{id}/status:
 *   patch:
 *     summary: Faaliyet talebini onayla veya reddet (reddedilirse rejectReason zorunlu)
 *     tags: [SKS]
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
 *                 example: approved
 *               rejectReason:
 *                 type: string
 *                 example: Salon ayni tarihte baska etkinlik icin ayrilmistir.
 *               budgetItems:
 *                 type: array
 *                 description: Opsiyonel onaylanan butce miktarlari
 *                 items:
 *                   type: object
 *                   properties:
 *                     approvedQuantity:
 *                       type: number
 *                       example: 40
 *     responses:
 *       200:
 *         description: Faaliyet talebi durumu guncellendi
 *       400:
 *         description: Gecersiz durum veya eksik red nedeni
 *       404:
 *         description: Faaliyet talebi bulunamadi
 */
router.patch('/activity-requests/:id/status', updateActivityRequestStatus);

/**
 * @swagger
 * /sks/clubs:
 *   get:
 *     summary: Tum kulupleri uye sayisi ve faaliyet sayisiyla listele
 *     tags: [SKS]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Kulupler listelendi
 */
router.get('/clubs', getClubs);

/**
 * @swagger
 * /sks/clubs/{id}:
 *   get:
 *     summary: Belirli bir kulubun detayini, uyelerini ve faaliyetlerini getir
 *     tags: [SKS]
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
 *         description: Kulup detayi getirildi
 *       404:
 *         description: Kulup bulunamadi
 */
router.get('/clubs/:id', getClubDetail);

module.exports = router;
