const mongoose = require('mongoose');

/**
 * Yumusak silme (soft delete) eklentisi.
 * isDeleted, deletedAt, deletedBy alanlarini ekler ve sorgulari varsayilan olarak
 * { isDeleted: false } ile filtreler.
 */
const softDelete = (schema) => {
  schema.add({
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
  });

  const applyNotDeletedFilter = function (next) {
    const options = this.getOptions();
    if (!options.withDeleted) {
      const filter = this.getFilter();
      if (filter.isDeleted === undefined) {
        this.where({ isDeleted: false });
      }
    }
    next();
  };

  ['find', 'findOne', 'findOneAndUpdate', 'count', 'countDocuments'].forEach(
    (hook) => {
      schema.pre(hook, applyNotDeletedFilter);
    }
  );

  schema.query.withDeleted = function () {
    return this.setOptions({ withDeleted: true });
  };

  schema.methods.softDelete = function (userId = null) {
    this.isDeleted = true;
    this.deletedAt = new Date();
    this.deletedBy = userId || null;
    return this.save();
  };

  schema.methods.restore = function () {
    this.isDeleted = false;
    this.deletedAt = null;
    this.deletedBy = null;
    return this.save();
  };
};

module.exports = softDelete;
