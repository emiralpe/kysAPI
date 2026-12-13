/**
 * Belirtilen rollere sahip kullanicilarin erisimine izin verir.
 * @param  {...string} roles Izin verilen roller ('admin', 'sks', 'club', 'advisor')
 */
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Bu islem icin yetkiniz bulunmamaktadir.',
      });
    }

    return next();
  };
};

module.exports = authorizeRoles;
