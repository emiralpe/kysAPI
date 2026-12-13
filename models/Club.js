const mongoose = require('mongoose');
const softDelete = require('./plugins/softDelete');
const passwordHash = require('./plugins/passwordHash');
const toJSON = require('./plugins/toJSON');

const clubSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Kulup adi zorunludur.'],
      unique: true,
      trim: true,
    },
    authorityFirstName: {
      type: String,
      required: [true, 'Kulup yetkilisi adi zorunludur.'],
      trim: true,
    },
    authorityLastName: {
      type: String,
      required: [true, 'Kulup yetkilisi soyadi zorunludur.'],
      trim: true,
    },
    advisor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Advisor',
      required: [true, 'Kulup danismani zorunludur.'],
      index: true,
    },
    email: {
      type: String,
      required: [true, 'Kulup e-posta adresi zorunludur.'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    openingDate: {
      type: Date,
      required: [true, 'Kulup acilis tarihi zorunludur.'],
    },
    password: {
      type: String,
      required: [true, 'Sifre zorunludur.'],
      select: false,
      private: true,
    },
    role: {
      type: String,
      enum: ['club'],
      default: 'club',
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

clubSchema.plugin(softDelete);
clubSchema.plugin(passwordHash);
clubSchema.plugin(toJSON);

module.exports = mongoose.model('Club', clubSchema);
