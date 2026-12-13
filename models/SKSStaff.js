const mongoose = require('mongoose');
const softDelete = require('./plugins/softDelete');
const passwordHash = require('./plugins/passwordHash');
const toJSON = require('./plugins/toJSON');

const sksStaffSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: [true, 'Personel adi zorunludur.'],
      trim: true,
    },
    lastName: {
      type: String,
      required: [true, 'Personel soyadi zorunludur.'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'E-posta adresi zorunludur.'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    role: {
      type: String,
      default: 'sks',
      trim: true,
    },
    unit: {
      type: String,
      required: [true, 'Birimi zorunludur.'],
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Sifre zorunludur.'],
      select: false,
      private: true,
    },
    mustChangePassword: {
      type: Boolean,
      default: true,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

sksStaffSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`.trim();
});

sksStaffSchema.plugin(softDelete);
sksStaffSchema.plugin(passwordHash);
sksStaffSchema.plugin(toJSON);

module.exports = mongoose.model('SKSStaff', sksStaffSchema);
