const RefreshToken = require('../models/RefreshToken');
const { createAuditLog } = require('../middleware/auditLogger');
const {
  USER_MODELS,
  MODEL_TO_ROLE,
  findUserByEmail,
} = require('../utils/userModels');
const {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  getRefreshTokenExpiresAt,
} = require('../utils/tokenUtils');

const issueTokenPair = async ({ user, modelName, role, req }) => {
  const accessToken = generateAccessToken({
    id: user._id.toString(),
    role,
    model: modelName,
    tokenVersion: user.tokenVersion,
  });

  const rawRefreshToken = generateRefreshToken();
  const hashedToken = hashRefreshToken(rawRefreshToken);

  await RefreshToken.create({
    user: user._id,
    userModel: modelName,
    token: hashedToken,
    expiresAt: getRefreshTokenExpiresAt(),
    createdByIp: req.ip || null,
    userAgent: req.get('user-agent') || null,
  });

  return { accessToken, refreshToken: rawRefreshToken };
};

const handleLogin = async (req, res, allowedModels) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'E-posta ve sifre alanlari zorunludur.',
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const found = await findUserByEmail(normalizedEmail, allowedModels);

  if (!found || !(await found.user.comparePassword(password))) {
    await createAuditLog({
      actor: null,
      actorModel: null,
      actorEmail: normalizedEmail,
      action: 'login',
      entityType: allowedModels.length === 1 ? 'Admin' : 'Auth',
      entityId: null,
      after: { success: false, reason: 'invalid_credentials' },
      req,
    });

    return res.status(401).json({
      success: false,
      message: 'E-posta veya sifre hatali.',
    });
  }

  const { user, modelName, role } = found;
  const tokens = await issueTokenPair({ user, modelName, role, req });

  await createAuditLog({
    actor: user._id,
    actorModel: modelName,
    actorEmail: user.email,
    action: 'login',
    entityType: modelName,
    entityId: user._id,
    after: { success: true, role },
    req,
  });

  return res.status(200).json({
    success: true,
    data: {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: user._id.toString(),
        email: user.email,
        role,
        mustChangePassword: Boolean(user.mustChangePassword),
      },
    },
    message: 'Giris basarili.',
  });
};

const login = async (req, res, next) => {
  try {
    return await handleLogin(req, res, [
      'Admin',
      'SKSStaff',
      'Advisor',
      'Club',
    ]);
  } catch (err) {
    return next(err);
  }
};

const adminLogin = async (req, res, next) => {
  try {
    return await handleLogin(req, res, ['Admin']);
  } catch (err) {
    return next(err);
  }
};

const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body || {};

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token zorunludur.',
      });
    }

    const tokenHash = hashRefreshToken(refreshToken);
    const existingToken = await RefreshToken.findOne({ token: tokenHash });

    if (!existingToken) {
      return res.status(401).json({
        success: false,
        message: 'Gecersiz refresh token.',
      });
    }

    // Daha once iptal edilmis/kullanilmis token tekrar gonderilirse tum aktif tokenlari iptal et
    if (existingToken.revokedAt) {
      await RefreshToken.updateMany(
        {
          user: existingToken.user,
          userModel: existingToken.userModel,
          revokedAt: null,
        },
        { revokedAt: new Date() }
      );

      return res.status(401).json({
        success: false,
        message: 'Refresh token daha once kullanilmis veya iptal edilmis.',
      });
    }

    if (existingToken.expiresAt <= new Date()) {
      existingToken.revokedAt = new Date();
      await existingToken.save();

      return res.status(401).json({
        success: false,
        message: 'Refresh token suresi dolmus.',
      });
    }

    const Model = USER_MODELS[existingToken.userModel];
    const user = Model ? await Model.findById(existingToken.user) : null;

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Kullanici bulunamadi veya silinmis.',
      });
    }

    const role = MODEL_TO_ROLE[existingToken.userModel];
    const newTokens = await issueTokenPair({
      user,
      modelName: existingToken.userModel,
      role,
      req,
    });

    existingToken.revokedAt = new Date();
    existingToken.replacedByToken = hashRefreshToken(newTokens.refreshToken);
    await existingToken.save();

    return res.status(200).json({
      success: true,
      data: {
        accessToken: newTokens.accessToken,
        refreshToken: newTokens.refreshToken,
      },
      message: 'Token basariyla yenilendi.',
    });
  } catch (err) {
    return next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body || {};

    if (refreshToken) {
      const tokenHash = hashRefreshToken(refreshToken);
      await RefreshToken.updateOne(
        { token: tokenHash, revokedAt: null },
        { revokedAt: new Date() }
      );
    }

    await RefreshToken.updateMany(
      {
        user: req.user._id,
        userModel: req.user.model,
        revokedAt: null,
      },
      { revokedAt: new Date() }
    );

    req.user.doc.tokenVersion += 1;
    await req.user.doc.save();

    await createAuditLog({
      actor: req.user._id,
      actorModel: req.user.model,
      actorEmail: req.user.email,
      action: 'logout',
      entityType: req.user.model,
      entityId: req.user._id,
      after: { success: true },
      req,
    });

    return res.status(200).json({
      success: true,
      data: null,
      message: 'Cikis basariyla yapildi.',
    });
  } catch (err) {
    return next(err);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Mevcut sifre ve yeni sifre zorunludur.',
      });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Yeni sifre en az 6 karakter olmalidir.',
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Yeni sifre mevcut sifre ile ayni olamaz.',
      });
    }

    const Model = USER_MODELS[req.user.model];
    const user = await Model.findById(req.user._id).select('+password');

    if (!user || !(await user.comparePassword(currentPassword))) {
      return res.status(400).json({
        success: false,
        message: 'Mevcut sifre hatali.',
      });
    }

    const beforeMustChange = Boolean(user.mustChangePassword);

    user.password = newPassword;
    if (user.mustChangePassword !== undefined) {
      user.mustChangePassword = false;
    }
    user.tokenVersion += 1;
    await user.save();

    await RefreshToken.updateMany(
      {
        user: user._id,
        userModel: req.user.model,
        revokedAt: null,
      },
      { revokedAt: new Date() }
    );

    await createAuditLog({
      actor: user._id,
      actorModel: req.user.model,
      actorEmail: user.email,
      action: 'password_change',
      entityType: req.user.model,
      entityId: user._id,
      before: { mustChangePassword: beforeMustChange },
      after: { mustChangePassword: false },
      req,
    });

    return res.status(200).json({
      success: true,
      data: null,
      message: 'Sifre basariyla degistirildi. Lutfen yeni sifrenizle tekrar giris yapin.',
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  login,
  adminLogin,
  refresh,
  logout,
  changePassword,
};
