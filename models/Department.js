const mongoose = require('mongoose');
const softDelete = require('./plugins/softDelete');
const toJSON = require('./plugins/toJSON');

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Bolum adi zorunludur.'],
      trim: true,
    },
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Faculty',
      required: [true, 'Fakulte referansi zorunludur.'],
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

departmentSchema.index({ name: 1, faculty: 1 }, { unique: true });

departmentSchema.plugin(softDelete);
departmentSchema.plugin(toJSON);

module.exports = mongoose.model('Department', departmentSchema);
