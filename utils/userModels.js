const Admin = require('../models/Admin');
const SKSStaff = require('../models/SKSStaff');
const Advisor = require('../models/Advisor');
const Club = require('../models/Club');

const USER_MODELS = {
  Admin,
  SKSStaff,
  Advisor,
  Club,
};

const MODEL_TO_ROLE = {
  Admin: 'admin',
  SKSStaff: 'sks',
  Advisor: 'advisor',
  Club: 'club',
};

const ROLE_TO_MODEL = {
  admin: 'Admin',
  sks: 'SKSStaff',
  advisor: 'Advisor',
  club: 'Club',
};

/**
 * Verilen e-posta adresini belirtilen kullanici modelleri arasinda arar.
 * @param {string} email
 * @param {string[]} modelNames
 */
const findUserByEmail = async (
  email,
  modelNames = ['Admin', 'SKSStaff', 'Advisor', 'Club']
) => {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail) return null;

  for (const modelName of modelNames) {
    const Model = USER_MODELS[modelName];
    if (!Model) continue;

    const user = await Model.findOne({ email: normalizedEmail }).select(
      '+password'
    );
    if (user) {
      return {
        user,
        modelName,
        role: MODEL_TO_ROLE[modelName],
      };
    }
  }

  return null;
};

module.exports = {
  USER_MODELS,
  MODEL_TO_ROLE,
  ROLE_TO_MODEL,
  findUserByEmail,
};
