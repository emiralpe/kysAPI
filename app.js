require('dotenv').config();

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const mongoose = require('mongoose');
const swaggerUi = require('swagger-ui-express');
const connectDB = require('./config/db');
const swaggerSpec = require('./config/swagger');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const configRoutes = require('./routes/configRoutes');
const clubRoutes = require('./routes/clubRoutes');
const sksRoutes = require('./routes/sksRoutes');
const advisorRoutes = require('./routes/advisorRoutes');
const notFoundHandler = require('./middleware/notFound');
const { errorHandler } = require('./middleware/errorHandler');
const standardResponse = require('./middleware/standardResponse');

const app = express();

const corsOrigin = process.env.CORS_ORIGIN?.trim();
const allowedCorsOrigin =
  corsOrigin && corsOrigin !== '*' ? corsOrigin : false;

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, !origin || origin === allowedCorsOrigin);
    },
    credentials: Boolean(allowedCorsOrigin),
  })
);
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(mongoSanitize());
app.use(standardResponse);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Cok fazla giris denemesi. Lutfen 15 dakika sonra tekrar deneyin.',
  },
});

const refreshLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Cok fazla token yenileme istegi. Lutfen biraz sonra tekrar deneyin.',
  },
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Cok fazla istek. Lutfen 15 dakika sonra tekrar deneyin.',
  },
});

app.use('/auth/login', loginLimiter);
app.use('/admin/login', loginLimiter);
app.use('/auth/refresh', refreshLimiter);
app.use(apiLimiter);
app.use(authRoutes);
app.use('/admin', adminRoutes);
app.use('/admin', configRoutes);
app.use('/club', clubRoutes);
app.use('/sks', sksRoutes);
app.use('/advisor', advisorRoutes);

const isSwaggerEnabled =
  process.env.SWAGGER_ENABLED === 'true' ||
  (process.env.NODE_ENV !== 'production' &&
    process.env.SWAGGER_ENABLED !== 'false');

if (isSwaggerEnabled) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Sunucu ve veritabani saglik kontrolu
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Sunucu ayakta ve durum bilgisi doner
 */
app.get('/health', (req, res) => {
  const db = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';

  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      db,
      uptime: process.uptime(),
    },
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
let server;
let isShuttingDown = false;

const shutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`${signal} sinyali alindi, sunucu kapatiliyor...`);

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }

    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }

    console.log('Sunucu ve veritabani baglantisi kapatildi.');
    process.exit(0);
  } catch (err) {
    console.error('Kapatma sirasinda hata:', err);
    process.exit(1);
  }
};

const startServer = async () => {
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  try {
    await connectDB();
    server = app.listen(PORT, () => {
      console.log(`Sunucu ${PORT} portunda calisiyor.`);
    });
  } catch (err) {
    console.error('Sunucu baslatilamadi:', err.message);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;
