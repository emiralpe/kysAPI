/**
 * Multer dosya objesini /uploads/<dosya> URL'sine donusturur.
 */
const toFileUrl = (file) => {
  if (!file || !file.filename) return null;
  return `/uploads/${file.filename}`;
};

/**
 * Multer dosya dizisini URL dizisine donusturur.
 */
const toFileUrls = (files) => {
  if (!Array.isArray(files)) return [];
  return files.map(toFileUrl).filter(Boolean);
};

/**
 * Raw JSON (obje/dizi) veya multipart string olarak gelen JSON alanini guvenle parse eder.
 */
const parseJsonField = (value, fallback = undefined, fieldName = 'alan') => {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }

  if (typeof value === 'object') {
    return value;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return fallback;
    try {
      return JSON.parse(trimmed);
    } catch (err) {
      const parseErr = new Error(`${fieldName} alani gecerli bir JSON formatinda olmalidir.`);
      parseErr.statusCode = 400;
      throw parseErr;
    }
  }

  return fallback;
};

/**
 * Multipart form-data'dan gelen string/boolean degerleri boolean'a cevirir.
 */
const parseBooleanField = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'evet'].includes(normalized)) return true;
  if (['false', '0', 'no', 'hayir'].includes(normalized)) return false;
  return fallback;
};

/**
 * Dizi veya JSON string veya virgul ile ayrilmis string olarak gelen alanlari diziye donusturur.
 */
const parseArrayField = (value, fallback = [], fieldName = 'alan') => {
  if (value === undefined || value === null || value === '') return fallback;
  if (Array.isArray(value)) return value;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return fallback;
    if (trimmed.startsWith('[')) {
      const parsed = parseJsonField(trimmed, fallback, fieldName);
      return Array.isArray(parsed) ? parsed : [parsed];
    }
    return trimmed
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [value];
};

module.exports = {
  toFileUrl,
  toFileUrls,
  parseJsonField,
  parseBooleanField,
  parseArrayField,
};
