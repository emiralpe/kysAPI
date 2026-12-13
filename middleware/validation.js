const { body, validationResult } = require('express-validator');

const isMongoIdList = (value) => {
  let values = value;

  if (typeof value === 'string') {
    try {
      values = JSON.parse(value);
    } catch {
      values = value.split(',').map((item) => item.trim());
    }
  }

  if (!Array.isArray(values) || values.length === 0) return false;

  return values.every(
    (item) =>
      typeof item === 'string' &&
      /^[a-f\d]{24}$/i.test(item)
  );
};

const isListValue = (value) => {
  if (Array.isArray(value)) {
    return value.length > 0 && value.every((item) => typeof item === 'string');
  }

  if (typeof value !== 'string' || !value.trim()) return false;

  try {
    const parsed = JSON.parse(value);
    return (
      Array.isArray(parsed) &&
      parsed.length > 0 &&
      parsed.every((item) => typeof item === 'string')
    );
  } catch {
    return value.split(',').every((item) => item.trim());
  }
};

const requiredText = (field) =>
  body(field)
    .exists({ checkFalsy: true })
    .withMessage(`${field} zorunludur.`)
    .bail()
    .isString()
    .withMessage(`${field} metin olmalidir.`)
    .bail()
    .trim()
    .notEmpty()
    .withMessage(`${field} bos olamaz.`);

const optionalText = (field) =>
  body(field)
    .optional({ nullable: true })
    .isString()
    .withMessage(`${field} metin olmalidir.`)
    .bail()
    .trim();

const requiredMongoId = (field) =>
  body(field)
    .exists({ checkFalsy: true })
    .withMessage(`${field} zorunludur.`)
    .bail()
    .isMongoId()
    .withMessage(`${field} gecersiz ObjectId formatinda.`);

const optionalMongoId = (field) =>
  body(field)
    .optional({ nullable: true })
    .custom((value) => value === '' || /^[a-f\d]{24}$/i.test(value))
    .withMessage(`${field} gecersiz ObjectId formatinda.`);

const requiredIsoDate = (field) =>
  body(field)
    .exists({ checkFalsy: true })
    .withMessage(`${field} zorunludur.`)
    .bail()
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage(`${field} gecersiz tarih formatinda.`);

const optionalIsoDate = (field) =>
  body(field)
    .optional({ nullable: true })
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage(`${field} gecersiz tarih formatinda.`);

const handleValidationErrors = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const error = new Error('Girdi dogrulama hatasi.');
  error.statusCode = 400;
  error.errors = result.array().map((item) => ({
    field: item.path,
    message: item.msg,
    value: item.value,
  }));
  return next(error);
};

const loginValidation = [
  body('email')
    .exists({ checkFalsy: true })
    .withMessage('email zorunludur.')
    .bail()
    .isEmail()
    .withMessage('Gecersiz e-posta formatı.')
    .bail()
    .normalizeEmail(),
  body('password')
    .exists({ checkFalsy: true })
    .withMessage('password zorunludur.')
    .bail()
    .isString()
    .withMessage('password metin olmalidir.')
    .bail()
    .notEmpty()
    .withMessage('password bos olamaz.'),
  handleValidationErrors,
];

const refreshValidation = [
  requiredText('refreshToken'),
  handleValidationErrors,
];

const logoutValidation = [
  body('refreshToken')
    .optional({ nullable: true })
    .isString()
    .withMessage('refreshToken metin olmalidir.')
    .bail()
    .trim(),
  handleValidationErrors,
];

const changePasswordValidation = [
  requiredText('currentPassword'),
  requiredText('newPassword'),
  handleValidationErrors,
];

const createClubValidation = [
  requiredText('name'),
  requiredText('authorityFirstName'),
  requiredText('authorityLastName'),
  requiredMongoId('advisor'),
  body('email')
    .exists({ checkFalsy: true })
    .withMessage('email zorunludur.')
    .bail()
    .isEmail()
    .withMessage('Gecersiz e-posta formatı.')
    .bail()
    .normalizeEmail(),
  requiredIsoDate('openingDate'),
  handleValidationErrors,
];

const createSKSStaffValidation = [
  requiredText('firstName'),
  requiredText('lastName'),
  body('email')
    .exists({ checkFalsy: true })
    .withMessage('email zorunludur.')
    .bail()
    .isEmail()
    .withMessage('Gecersiz e-posta formatı.')
    .bail()
    .normalizeEmail(),
  requiredText('unit'),
  optionalText('role'),
  handleValidationErrors,
];

const createAdvisorValidation = [
  requiredText('firstName'),
  requiredText('lastName'),
  requiredText('title'),
  body('email')
    .exists({ checkFalsy: true })
    .withMessage('email zorunludur.')
    .bail()
    .isEmail()
    .withMessage('Gecersiz e-posta formatı.')
    .bail()
    .normalizeEmail(),
  handleValidationErrors,
];

const createStudentValidation = [
  requiredText('firstName'),
  requiredText('lastName'),
  requiredText('studentNumber'),
  requiredText('phone'),
  body('email')
    .exists({ checkFalsy: true })
    .withMessage('email zorunludur.')
    .bail()
    .isEmail()
    .withMessage('Gecersiz e-posta formatı.')
    .bail()
    .normalizeEmail(),
  requiredMongoId('faculty'),
  requiredMongoId('department'),
  requiredText('classYear'),
  handleValidationErrors,
];

const updateStudentValidation = [
  optionalText('firstName'),
  optionalText('lastName'),
  optionalText('studentNumber'),
  optionalText('phone'),
  body('email')
    .optional({ nullable: true })
    .isEmail()
    .withMessage('Gecersiz e-posta formatı.')
    .bail()
    .normalizeEmail(),
  optionalMongoId('faculty'),
  optionalMongoId('department'),
  optionalText('classYear'),
  handleValidationErrors,
];

const createConfigValidation = [
  requiredText('name'),
  handleValidationErrors,
];

const createDepartmentValidation = [
  requiredText('name'),
  requiredMongoId('faculty'),
  handleValidationErrors,
];

const updateConfigValidation = [
  optionalText('name'),
  optionalMongoId('faculty'),
  handleValidationErrors,
];

const createDocumentValidation = [
  requiredMongoId('type'),
  requiredText('name'),
  requiredIsoDate('date'),
  optionalText('note'),
  handleValidationErrors,
];

const updateDocumentValidation = [
  optionalMongoId('type'),
  optionalText('name'),
  optionalIsoDate('date'),
  optionalText('note'),
  handleValidationErrors,
];

const createActivityRequestValidation = [
  body('requestingUnits')
    .exists({ checkFalsy: true })
    .withMessage('requestingUnits zorunludur.')
    .bail()
    .custom(isListValue)
    .withMessage('requestingUnits dizi veya virgulle ayrilmis liste olmalidir.'),
  requiredText('eventName'),
  requiredIsoDate('startDateTime'),
  requiredIsoDate('endDateTime'),
  body('eventTypes')
    .optional({ nullable: true })
    .custom(isMongoIdList)
    .withMessage('eventTypes gecersiz ObjectId listesi.'),
  optionalMongoId('venue'),
  handleValidationErrors,
];

const updateActivityRequestValidation = [
  body('requestingUnits')
    .optional({ nullable: true })
    .custom(isListValue)
    .withMessage('requestingUnits dizi veya virgulle ayrilmis liste olmalidir.'),
  optionalText('eventName'),
  optionalIsoDate('startDateTime'),
  optionalIsoDate('endDateTime'),
  body('eventTypes')
    .optional({ nullable: true })
    .custom(isMongoIdList)
    .withMessage('eventTypes gecersiz ObjectId listesi.'),
  optionalMongoId('venue'),
  handleValidationErrors,
];

const createActivityValidation = [
  requiredText('name'),
  requiredIsoDate('startDate'),
  requiredIsoDate('endDate'),
  body('startTime')
    .exists({ checkFalsy: true })
    .withMessage('startTime zorunludur.')
    .bail()
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('startTime HH:mm formatinda olmalidir.'),
  body('endTime')
    .exists({ checkFalsy: true })
    .withMessage('endTime zorunludur.')
    .bail()
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('endTime HH:mm formatinda olmalidir.'),
  optionalMongoId('activityRequest'),
  body('eventTypes')
    .optional({ nullable: true })
    .custom(isMongoIdList)
    .withMessage('eventTypes gecersiz ObjectId listesi.'),
  optionalMongoId('venue'),
  body('participants')
    .optional({ nullable: true })
    .custom(isMongoIdList)
    .withMessage('participants gecersiz ObjectId listesi.'),
  handleValidationErrors,
];

const updateActivityValidation = [
  optionalText('name'),
  optionalIsoDate('startDate'),
  optionalIsoDate('endDate'),
  body('startTime')
    .optional({ nullable: true })
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('startTime HH:mm formatinda olmalidir.'),
  body('endTime')
    .optional({ nullable: true })
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('endTime HH:mm formatinda olmalidir.'),
  optionalMongoId('activityRequest'),
  body('eventTypes')
    .optional({ nullable: true })
    .custom(isMongoIdList)
    .withMessage('eventTypes gecersiz ObjectId listesi.'),
  optionalMongoId('venue'),
  body('participants')
    .optional({ nullable: true })
    .custom(isMongoIdList)
    .withMessage('participants gecersiz ObjectId listesi.'),
  handleValidationErrors,
];

const addMemberValidation = [
  requiredText('studentNumber'),
  optionalIsoDate('joinDate'),
  handleValidationErrors,
];

const createOutgoingRequestValidation = [
  requiredMongoId('type'),
  requiredText('title'),
  requiredText('detail'),
  optionalIsoDate('date'),
  handleValidationErrors,
];

const updateOutgoingRequestValidation = [
  optionalMongoId('type'),
  optionalText('title'),
  optionalText('detail'),
  optionalIsoDate('date'),
  handleValidationErrors,
];

const createSksDocumentValidation = [
  requiredMongoId('type'),
  requiredText('name'),
  requiredIsoDate('date'),
  requiredMongoId('recipientClub'),
  optionalText('note'),
  handleValidationErrors,
];

const updateSksDocumentValidation = [
  optionalMongoId('type'),
  optionalText('name'),
  optionalIsoDate('date'),
  optionalMongoId('recipientClub'),
  optionalText('note'),
  handleValidationErrors,
];

module.exports = {
  loginValidation,
  refreshValidation,
  logoutValidation,
  changePasswordValidation,
  createClubValidation,
  createSKSStaffValidation,
  createAdvisorValidation,
  createStudentValidation,
  updateStudentValidation,
  createConfigValidation,
  createDepartmentValidation,
  updateConfigValidation,
  createDocumentValidation,
  updateDocumentValidation,
  createActivityRequestValidation,
  updateActivityRequestValidation,
  createActivityValidation,
  updateActivityValidation,
  addMemberValidation,
  createOutgoingRequestValidation,
  updateOutgoingRequestValidation,
  createSksDocumentValidation,
  updateSksDocumentValidation,
};
