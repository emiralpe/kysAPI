const bcrypt = require('bcryptjs');

/**
 * Kullanici modelleri icin pre-save bcrypt hash ve comparePassword metodu ekler.
 */
const passwordHash = (schema) => {
  schema.pre('save', async function (next) {
    if (!this.isModified('password') || !this.password) {
      return next();
    }

    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    return next();
  });

  schema.methods.comparePassword = async function (candidatePassword) {
    if (!this.password) return false;
    return bcrypt.compare(candidatePassword, this.password);
  };
};

module.exports = passwordHash;
