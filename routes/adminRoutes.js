const express = require('express');
const auth = require('../middleware/auth');
const authorizeRoles = require('../middleware/role');
const {
  createClubValidation,
  createSKSStaffValidation,
  createAdvisorValidation,
  createStudentValidation,
  updateStudentValidation,
} = require('../middleware/validation');
const {
  createClub,
  createSKSStaff,
  createAdvisor,
  getClubs,
  getSKSStaff,
  getAdvisors,
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent,
  restoreStudent,
  getAuditLogs,
} = require('../controllers/adminController');

const router = express.Router();

router.use(auth, authorizeRoles('admin'));

/**
 * @swagger
 * tags:
 *   name: Admin
 *   description: Admin hesap yonetimi, ogrenci islemleri ve audit log izleme
 */

/**
 * @swagger
 * /admin/clubs:
 *   get:
 *     summary: Tum kulup hesaplarini listele
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: includeDeleted
 *         schema:
 *           type: boolean
 *         description: Silinmis kulupleri dahil etmek icin true gonderin
 *     responses:
 *       200:
 *         description: Kulupler listelendi
 *       401:
 *         description: Yetkisiz
 *       403:
 *         description: Yetersiz rol yetkisi
 *   post:
 *     summary: Yeni ogrenci kulubu hesabi olustur (otomatik sifre + mail + rollback)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, authorityFirstName, authorityLastName, advisor, email, openingDate]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Yapay Zeka Kulubu
 *               authorityFirstName:
 *                 type: string
 *                 example: Zeynep
 *               authorityLastName:
 *                 type: string
 *                 example: Arslan
 *               advisor:
 *                 type: string
 *                 example: 65a1b2c3d4e5f67890123456
 *               email:
 *                 type: string
 *                 format: email
 *                 example: yzkulup@kys.edu.tr
 *               openingDate:
 *                 type: string
 *                 format: date
 *                 example: "2024-10-15"
 *     responses:
 *       201:
 *         description: Kulup hesabi olusturuldu ve giris bilgileri mail ile gonderildi
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       409:
 *         description: E-posta veya kulup adi zaten kayitli
 *       502:
 *         description: Mail gonderilemedigi icin hesap olusturma geri alindi (rollback)
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router
  .route('/clubs')
  .get(getClubs)
  .post(createClubValidation, createClub);

/**
 * @swagger
 * /admin/sks:
 *   get:
 *     summary: Tum SKS personellerini listele
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: includeDeleted
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: SKS personelleri listelendi
 *   post:
 *     summary: Yeni SKS personeli hesabi olustur (otomatik sifre + mail + rollback)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, email, unit]
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: Mehmet
 *               lastName:
 *                 type: string
 *                 example: Ozdemir
 *               email:
 *                 type: string
 *                 format: email
 *                 example: mehmet.sks@kys.edu.tr
 *               unit:
 *                 type: string
 *                 example: Kultur ve Spor Sube Mudurlugu
 *               role:
 *                 type: string
 *                 example: sks
 *     responses:
 *       201:
 *         description: SKS personeli olusturuldu ve mail gonderildi
 *       400:
 *         description: Eksik veya gecersiz veri
 *       409:
 *         description: E-posta zaten kayitli
 *       502:
 *         description: Mail gonderilemedigi icin islem geri alindi (rollback)
 */
router
  .route('/sks')
  .get(getSKSStaff)
  .post(createSKSStaffValidation, createSKSStaff);

/**
 * @swagger
 * /admin/advisors:
 *   get:
 *     summary: Tum kulup danismanlarini listele
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: includeDeleted
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Danismanlar listelendi
 *   post:
 *     summary: Yeni kulup danismani hesabi olustur (otomatik sifre + mail + rollback)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, title, email]
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: Ahmet
 *               lastName:
 *                 type: string
 *                 example: Yilmaz
 *               title:
 *                 type: string
 *                 example: Prof. Dr.
 *               email:
 *                 type: string
 *                 format: email
 *                 example: ahmet.yilmaz@kys.edu.tr
 *     responses:
 *       201:
 *         description: Danisman hesabi olusturuldu ve mail gonderildi
 *       400:
 *         description: Eksik veya gecersiz veri
 *       409:
 *         description: E-posta zaten kayitli
 *       502:
 *         description: Mail gonderilemedigi icin islem geri alindi (rollback)
 */
router
  .route('/advisors')
  .get(getAdvisors)
  .post(createAdvisorValidation, createAdvisor);

/**
 * @swagger
 * /admin/students:
 *   get:
 *     summary: Ogrencileri filtreleyerek listele
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: faculty
 *         schema:
 *           type: string
 *       - in: query
 *         name: department
 *         schema:
 *           type: string
 *       - in: query
 *         name: classYear
 *         schema:
 *           type: string
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: includeDeleted
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Ogrenciler listelendi
 *   post:
 *     summary: Yeni ogrenci kaydi olustur
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, studentNumber, phone, email, faculty, department, classYear]
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: Elif
 *               lastName:
 *                 type: string
 *                 example: Sahin
 *               studentNumber:
 *                 type: string
 *                 example: "20220105"
 *               phone:
 *                 type: string
 *                 example: "05551234567"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: elif.sahin@ogr.kys.edu.tr
 *               faculty:
 *                 type: string
 *                 example: 65a1b2c3d4e5f67890123401
 *               department:
 *                 type: string
 *                 example: 65a1b2c3d4e5f67890123402
 *               classYear:
 *                 type: string
 *                 example: "3"
 *     responses:
 *       201:
 *         description: Ogrenci olusturuldu
 */
router
  .route('/students')
  .get(getStudents)
  .post(createStudentValidation, createStudent);

/**
 * @swagger
 * /admin/students/{id}:
 *   put:
 *     summary: Ogrenci bilgilerini guncelle
 *     tags: [Admin]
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
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               studentNumber:
 *                 type: string
 *               phone:
 *                 type: string
 *               email:
 *                 type: string
 *               faculty:
 *                 type: string
 *               department:
 *                 type: string
 *               classYear:
 *                 type: string
 *     responses:
 *       200:
 *         description: Ogrenci guncellendi
 *       404:
 *         description: Ogrenci bulunamadi
 *   delete:
 *     summary: Ogrenciyi soft delete ile sil
 *     tags: [Admin]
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
 *         description: Ogrenci soft delete ile silindi
 *       404:
 *         description: Ogrenci bulunamadi
 */
router
  .route('/students/:id')
  .put(updateStudentValidation, updateStudent)
  .delete(deleteStudent);

/**
 * @swagger
 * /admin/students/{id}/restore:
 *   patch:
 *     summary: Soft delete edilmis ogrenciyi geri yukle
 *     tags: [Admin]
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
 *         description: Ogrenci geri yuklendi
 *       400:
 *         description: Ogrenci zaten aktif
 *       404:
 *         description: Ogrenci bulunamadi
 */
router.patch('/students/:id/restore', restoreStudent);

/**
 * @swagger
 * /admin/audit-logs:
 *   get:
 *     summary: Tum audit log kayitlarini filtreleyerek ve sayfalayarak listele
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: actor
 *         schema:
 *           type: string
 *       - in: query
 *         name: entityType
 *         schema:
 *           type: string
 *         example: Club
 *       - in: query
 *         name: entityId
 *         schema:
 *           type: string
 *       - in: query
 *         name: action
 *         schema:
 *           type: string
 *           enum: [create, update, delete, restore, approve, reject, login, logout, password_change]
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Audit log kayitlari listelendi
 */
router.get('/audit-logs', getAuditLogs);

module.exports = router;
