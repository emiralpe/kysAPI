const mongoose = require('mongoose');
const passwordHash = require('./plugins/passwordHash');
const toJSON = require('./plugins/toJSON');

const adminSchema = new mongoose.Schema(
  {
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
      enum: ['admin'],
      default: 'admin',
      immutable: true,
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

adminSchema.plugin(passwordHash);
adminSchema.plugin(toJSON);

module.exports = mongoose.model('Admin', adminSchema);
