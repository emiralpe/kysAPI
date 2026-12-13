const { verifyAccessToken } = require('../utils/tokenUtils');
const {
  USER_MODELS,
  MODEL_TO_ROLE,
  ROLE_TO_MODEL,
} = require('../utils/userModels');

/**
 * Bearer Access Token dogrular, kullaniciyi ve tokenVersion eslesmesini kontrol eder.
 */
const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      const error = new Error(
        'Yetkilendirme basligi (Bearer token) eksik.'
      );
      error.statusCode = 401;
      return next(error);
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      const error = new Error('Token bulunamadi.');
      error.statusCode = 401;
      return next(error);
    }

    const decoded = verifyAccessToken(token);
    const modelName = decoded.model || ROLE_TO_MODEL[decoded.role];
    const Model = USER_MODELS[modelName];

    if (!Model || !decoded.id) {
      const error = new Error('Gecersiz token icerigi.');
      error.statusCode = 401;
      return next(error);
    }

    const user = await Model.findById(decoded.id);
    if (!user) {
      const error = new Error('Kullanici bulunamadi veya silinmis.');
      error.statusCode = 401;
      return next(error);
    }

    if (user.tokenVersion !== decoded.tokenVersion) {
      const error = new Error(
        'Oturum suresi dolmus veya sonlandirilmis.'
      );
      error.statusCode = 401;
      return next(error);
    }

    req.user = {
      id: user._id.toString(),
      _id: user._id,
      email: user.email,
      role: MODEL_TO_ROLE[modelName],
      model: modelName,
      mustChangePassword: Boolean(user.mustChangePassword),
      tokenVersion: user.tokenVersion,
      doc: user,
    };

    return next();
  } catch (err) {
    err.statusCode = 401;
    return next(err);
  }
};

module.exports = auth;
