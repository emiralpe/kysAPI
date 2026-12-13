const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const getAccessSecret = () => {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) {
    throw new Error('JWT_ACCESS_SECRET ortam degiskeni tanimli degil.');
  }
  return secret;
};

/**
 * Kisa omurlu JWT Access Token uretir.
 * @param {object} payload { id, role, model, tokenVersion }
 * @returns {string}
 */
const generateAccessToken = (payload) => {
  return jwt.sign(payload, getAccessSecret(), {
    expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m',
  });
};

/**
 * JWT Access Token dogrular ve decode edilmis payload doner.
 * @param {string} token
 * @returns {object}
 */
const verifyAccessToken = (token) => {
  return jwt.verify(token, getAccessSecret());
};

/**
 * Kriptografik olarak rastgele ham Refresh Token uretir.
 * @returns {string}
 */
const generateRefreshToken = () => {
  return crypto.randomBytes(40).toString('hex');
};

/**
 * Ham Refresh Token degerini SHA-256 ile hash'ler.
 * @param {string} rawToken
 * @returns {string}
 */
const hashRefreshToken = (rawToken) => {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
};

/**
 * Ham Refresh Token ile veritabanindaki hash'i zamanlama saldirisina karsi guvenli dogrular.
 * @param {string} rawToken
 * @param {string} storedHash
 * @returns {boolean}
 */
const verifyRefreshToken = (rawToken, storedHash) => {
  if (!rawToken || !storedHash) return false;
  const candidateHash = hashRefreshToken(rawToken);
  const candidateBuf = Buffer.from(candidateHash, 'utf8');
  const storedBuf = Buffer.from(String(storedHash), 'utf8');
  if (candidateBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(candidateBuf, storedBuf);
};

/**
 * JWT_REFRESH_EXPIRES degerini (orn. 7d, 12h, 30m) Date nesnesine cevirir.
 * @returns {Date}
 */
const getRefreshTokenExpiresAt = () => {
  const raw = (process.env.JWT_REFRESH_EXPIRES || '7d').trim();
  const match = raw.match(/^(\d+)([smhd])$/i);

  let ms = 7 * 24 * 60 * 60 * 1000;
  if (match) {
    const value = Number(match[1]);
    const unit = match[2].toLowerCase();
    const multipliers = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };
    ms = value * multipliers[unit];
  } else if (!Number.isNaN(Number(raw))) {
    ms = Number(raw) * 1000;
  }

  return new Date(Date.now() + ms);
};

module.exports = {
  generateAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  verifyRefreshToken,
  getRefreshTokenExpiresAt,
};
