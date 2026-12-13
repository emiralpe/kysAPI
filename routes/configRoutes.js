const express = require('express');
const auth = require('../middleware/auth');
const authorizeRoles = require('../middleware/role');
const configController = require('../controllers/configController');
const {
  createConfigValidation,
  createDepartmentValidation,
  updateConfigValidation,
} = require('../middleware/validation');

const router = express.Router();

router.use(auth, authorizeRoles('admin'));

/**
 * @swagger
 * tags:
 *   name: Config
 *   description: Admin konfigurasyon tablolari (Evrak, Etkinlik, Mekan, Fakulte, Bolum, Talep Turleri)
 */

/**
 * @swagger
 * /admin/document-types:
 *   get:
 *     summary: Evrak turlerini listele
 *     tags: [Config]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: includeDeleted
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Evrak turleri listelendi
 *   post:
 *     summary: Yeni evrak turu ekle
 *     tags: [Config]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Yillik Faaliyet Raporu
 *     responses:
 *       201:
 *         description: Evrak turu olusturuldu
 *
 * /admin/document-types/{id}:
 *   put:
 *     summary: Evrak turunu guncelle
 *     tags: [Config]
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
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Guncel Evrak Turu
 *     responses:
 *       200:
 *         description: Evrak turu guncellendi
 *   delete:
 *     summary: Evrak turunu soft delete ile sil
 *     tags: [Config]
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
 *         description: Evrak turu silindi
 */

/**
 * @swagger
 * /admin/event-types:
 *   get:
 *     summary: Etkinlik turlerini listele
 *     tags: [Config]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: includeDeleted
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Etkinlik turleri listelendi
 *   post:
 *     summary: Yeni etkinlik turu ekle
 *     tags: [Config]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Seminer
 *     responses:
 *       201:
 *         description: Etkinlik turu olusturuldu
 *
 * /admin/event-types/{id}:
 *   put:
 *     summary: Etkinlik turunu guncelle
 *     tags: [Config]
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
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Panel
 *     responses:
 *       200:
 *         description: Etkinlik turu guncellendi
 *   delete:
 *     summary: Etkinlik turunu soft delete ile sil
 *     tags: [Config]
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
 *         description: Etkinlik turu silindi
 */

/**
 * @swagger
 * /admin/venues:
 *   get:
 *     summary: Mekanlari listele
 *     tags: [Config]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: includeDeleted
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Mekanlar listelendi
 *   post:
 *     summary: Yeni mekan ekle
 *     tags: [Config]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Ana Konferans Salonu
 *     responses:
 *       201:
 *         description: Mekan olusturuldu
 *
 * /admin/venues/{id}:
 *   put:
 *     summary: Mekani guncelle
 *     tags: [Config]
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
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Fuaye Alani A
 *     responses:
 *       200:
 *         description: Mekan guncellendi
 *   delete:
 *     summary: Mekani soft delete ile sil
 *     tags: [Config]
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
 *         description: Mekan silindi
 */

/**
 * @swagger
 * /admin/faculties:
 *   get:
 *     summary: Fakulteleri listele
 *     tags: [Config]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: includeDeleted
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Fakulteler listelendi
 *   post:
 *     summary: Yeni fakulte ekle
 *     tags: [Config]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Muhendislik Fakultesi
 *     responses:
 *       201:
 *         description: Fakulte olusturuldu
 *
 * /admin/faculties/{id}:
 *   put:
 *     summary: Fakulteyi guncelle
 *     tags: [Config]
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
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Muhendislik ve Doga Bilimleri Fakultesi
 *     responses:
 *       200:
 *         description: Fakulte guncellendi
 *   delete:
 *     summary: Fakulteyi soft delete ile sil
 *     tags: [Config]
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
 *         description: Fakulte silindi
 */

/**
 * @swagger
 * /admin/departments:
 *   get:
 *     summary: Bolumleri listele
 *     tags: [Config]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: faculty
 *         schema:
 *           type: string
 *         description: Fakulte ID ile filtrele
 *       - in: query
 *         name: includeDeleted
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Bolumler listelendi
 *   post:
 *     summary: Yeni bolum ekle
 *     tags: [Config]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, faculty]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Bilgisayar Muhendisligi
 *               faculty:
 *                 type: string
 *                 example: 65a1b2c3d4e5f67890123401
 *     responses:
 *       201:
 *         description: Bolum olusturuldu
 *
 * /admin/departments/{id}:
 *   put:
 *     summary: Bolumu guncelle
 *     tags: [Config]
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
 *             properties:
 *               name:
 *                 type: string
 *               faculty:
 *                 type: string
 *     responses:
 *       200:
 *         description: Bolum guncellendi
 *   delete:
 *     summary: Bolumu soft delete ile sil
 *     tags: [Config]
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
 *         description: Bolum silindi
 */

/**
 * @swagger
 * /admin/request-types:
 *   get:
 *     summary: Talep turlerini listele
 *     tags: [Config]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: includeDeleted
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Talep turleri listelendi
 *   post:
 *     summary: Yeni talep turu ekle
 *     tags: [Config]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Stand Tahsisi
 *     responses:
 *       201:
 *         description: Talep turu olusturuldu
 *
 * /admin/request-types/{id}:
 *   put:
 *     summary: Talep turunu guncelle
 *     tags: [Config]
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
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Afis Asma Izni
 *     responses:
 *       200:
 *         description: Talep turu guncellendi
 *   delete:
 *     summary: Talep turunu soft delete ile sil
 *     tags: [Config]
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
 *         description: Talep turu silindi
 */

const RESOURCE_ROUTES = [
  ['/document-types', configController.documentTypes, createConfigValidation],
  ['/event-types', configController.eventTypes, createConfigValidation],
  ['/venues', configController.venues, createConfigValidation],
  ['/faculties', configController.faculties, createConfigValidation],
  [
    '/departments',
    configController.departments,
    createDepartmentValidation,
  ],
  ['/request-types', configController.requestTypes, createConfigValidation],
];

RESOURCE_ROUTES.forEach(([path, handler, createValidation]) => {
  router
    .route(path)
    .get(handler.list)
    .post(createValidation, handler.create);
  router
    .route(`${path}/:id`)
    .put(updateConfigValidation, handler.update)
    .delete(handler.remove);
});

module.exports = router;
