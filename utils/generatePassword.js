const crypto = require('crypto');

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';
const SYMBOLS = '!@#$%^&*-_+=';
const ALL_CHARS = UPPER + LOWER + DIGITS + SYMBOLS;

const pickChar = (charset) => charset[crypto.randomInt(0, charset.length)];

/**
 * Kriptografik olarak guvenli rastgele guclu sifre uretir.
 * @param {number} length Sifre uzunlugu (en az 8, varsayilan 12)
 * @returns {string}
 */
const generatePassword = (length = 12) => {
  const safeLength = Math.max(8, Number(length) || 12);

  const chars = [
    pickChar(UPPER),
    pickChar(LOWER),
    pickChar(DIGITS),
    pickChar(SYMBOLS),
  ];

  for (let i = chars.length; i < safeLength; i += 1) {
    chars.push(pickChar(ALL_CHARS));
  }

  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
};

module.exports = generatePassword;
