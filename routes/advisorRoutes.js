const express = require('express');
const auth = require('../middleware/auth');
const authorizeRoles = require('../middleware/role');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const {
  getDashboard,
  getClubs,
  getClubDetail,
} = require('../controllers/advisorController');

const router = express.Router();

router.use(auth, authorizeRoles('advisor'), requirePasswordChange);

/**
 * @swagger
 * tags:
 *   name: Advisor
 *   description: Kulup danismani dashboard ve sorumlu kulup izleme modulleri
 */

/**
 * @swagger
 * /advisor/dashboard:
 *   get:
 *     summary: Danismanin sorumlu oldugu kuluplerin dashboard metriklerini getir
 *     tags: [Advisor]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *           example: 2026
 *         description: Metriklerin hesaplanacagi yil
 *     responses:
 *       200:
 *         description: Danismanin kuluplerine ait yillik ve aylik dashboard metrikleri
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     year:
 *                       type: integer
 *                     totalActivities:
 *                       type: integer
 *                     yearlyAverageMonthlyActivities:
 *                       type: number
 *                     totalMembers:
 *                       type: integer
 *                     yearlyAverageMonthlyMemberChange:
 *                       type: number
 *                 message:
 *                   type: string
 *       401:
 *         description: Geçersiz veya eksik Bearer token
 *       403:
 *         description: Advisor rolu gerekli veya ilk sifre degistirilmemis
 */
router.get('/dashboard', getDashboard);

/**
 * @swagger
 * /advisor/clubs:
 *   get:
 *     summary: Danismanin sorumlu oldugu kulupleri uye ve faaliyet sayilariyla listele
 *     tags: [Advisor]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Sorumlu kulupler listelendi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       name:
 *                         type: string
 *                       openingDate:
 *                         type: string
 *                         format: date-time
 *                       memberCount:
 *                         type: integer
 *                       activityCount:
 *                         type: integer
 *                 message:
 *                   type: string
 *       401:
 *         description: Geçersiz veya eksik Bearer token
 *       403:
 *         description: Advisor rolu gerekli veya ilk sifre degistirilmemis
 */
router.get('/clubs', getClubs);

/**
 * @swagger
 * /advisor/clubs/{id}:
 *   get:
 *     summary: Sorumlu olunan kulubun detayini, aktif uyelerini ve faaliyetlerini getir
 *     tags: [Advisor]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Club ObjectId
 *     responses:
 *       200:
 *         description: Kulup detayi, aktif uyeleri ve faaliyetleri getirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     club:
 *                       type: object
 *                     memberCount:
 *                       type: integer
 *                     activityCount:
 *                       type: integer
 *                     members:
 *                       type: array
 *                       items:
 *                         type: object
 *                     activities:
 *                       type: array
 *                       items:
 *                         type: object
 *                 message:
 *                   type: string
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
router.get('/clubs/:id', getClubDetail);

module.exports = router;
