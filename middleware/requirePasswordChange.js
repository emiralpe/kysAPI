const ALLOWED_PATHS = [
  '/auth/change-password',
  '/auth/logout',
  '/auth/refresh',
];

/**
 * Ilk giris sifresini degistirmemis kullanicilarin korumali islemleri yapmasini engeller.
 */
const requirePasswordChange = (req, res, next) => {
  if (!req.user?.mustChangePassword) {
    return next();
  }

  const cleanPath = (req.originalUrl || req.path || '')
    .split('?')[0]
    .replace(/\/+$/, '');

  if (ALLOWED_PATHS.includes(cleanPath)) {
    return next();
  }

  return res.status(403).json({
    success: false,
    message:
      'Ilk giris sifrenizi degistirmeden bu islemi gerceklestiremezsiniz.',
  });
};

module.exports = requirePasswordChange;
