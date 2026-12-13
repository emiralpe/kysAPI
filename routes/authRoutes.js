const express = require('express');
const auth = require('../middleware/auth');
const {
  loginValidation,
  refreshValidation,
  logoutValidation,
  changePasswordValidation,
} = require('../middleware/validation');
const {
  login,
  adminLogin,
  refresh,
  logout,
  changePassword,
} = require('../controllers/authController');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Kimlik dogrulama, token rotasyonu ve sifre yonetimi
 */

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Genel kullanici girisi (Admin, SKS, Danisman, Kulup)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: kulup@kys.edu.tr
 *               password:
 *                 type: string
 *                 format: password
 *                 example: TempPass123!
 *     responses:
 *       200:
 *         description: Giris basarili, accessToken ve refreshToken doner
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       429:
 *         description: Cok fazla giris denemesi
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post('/auth/login', loginValidation, login);

/**
 * @swagger
 * /admin/login:
 *   post:
 *     summary: Sistem yoneticisi (Admin) girisi
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: admin@kys.edu.tr
 *               password:
 *                 type: string
 *                 format: password
 *                 example: AdminPass123!
 *     responses:
 *       200:
 *         description: Admin girisi basarili
 *       400:
 *         description: Eksik e-posta veya sifre
 *       401:
 *         description: E-posta veya sifre hatali
 *       429:
 *         description: Cok fazla giris denemesi
 */
router.post('/admin/login', loginValidation, adminLogin);

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Refresh Token ile yeni Access ve Refresh Token al (Rotasyon)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [refreshToken]
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 example: 8f2a9c...
 *     responses:
 *       200:
 *         description: Yeni token cifti doner, eski refresh token iptal edilir
 *       400:
 *         description: Refresh token eksik
 *       401:
 *         description: Gecersiz, iptal edilmis veya suresi dolmus refresh token
 *       429:
 *         description: Cok fazla token yenileme istegi
 */
router.post('/auth/refresh', refreshValidation, refresh);

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Oturumu sonlandir ve Refresh Token'i iptal et
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 example: 8f2a9c...
 *     responses:
 *       200:
 *         description: Basariyla cikis yapildi
 *       401:
 *         description: Yetkisiz istek
 */
router.post('/auth/logout', auth, logoutValidation, logout);

/**
 * @swagger
 * /auth/change-password:
 *   patch:
 *     summary: Mevcut sifreyi dogrulayarak yeni sifre belirle
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword:
 *                 type: string
 *                 format: password
 *                 example: TempPass123!
 *               newPassword:
 *                 type: string
 *                 format: password
 *                 example: YeniGucluSifre123!
 *     responses:
 *       200:
 *         description: Sifre degistirildi, mustChangePassword false yapildi ve eski oturumlar dusuruldu
 *       400:
 *         description: Mevcut sifre hatali veya gecersiz yeni sifre
 *       401:
 *         description: Yetkisiz istek
 */
router.patch(
  '/auth/change-password',
  auth,
  changePasswordValidation,
  changePassword
);

module.exports = router;
