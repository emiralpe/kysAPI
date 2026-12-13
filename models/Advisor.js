const mongoose = require('mongoose');
const softDelete = require('./plugins/softDelete');
const passwordHash = require('./plugins/passwordHash');
const toJSON = require('./plugins/toJSON');

const advisorSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: [true, 'Danisman adi zorunludur.'],
      trim: true,
    },
    lastName: {
      type: String,
      required: [true, 'Danisman soyadi zorunludur.'],
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Unvani zorunludur.'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'E-posta adresi zorunludur.'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Sifre zorunludur.'],
      select: false,
      private: true,
    },
    role: {
      type: String,
      enum: ['advisor'],
      default: 'advisor',
      immutable: true,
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

advisorSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`.trim();
});

advisorSchema.plugin(softDelete);
advisorSchema.plugin(passwordHash);
advisorSchema.plugin(toJSON);

module.exports = mongoose.model('Advisor', advisorSchema);
