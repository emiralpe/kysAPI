const mongoose = require('mongoose');
const softDelete = require('./plugins/softDelete');
const toJSON = require('./plugins/toJSON');

const requestSchema = new mongoose.Schema(
  {
    direction: {
      type: String,
      enum: ['club_to_sks', 'sks_to_club'],
      required: true,
      default: 'club_to_sks',
      index: true,
    },
    type: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RequestType',
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Talep basligi zorunludur.'],
      trim: true,
    },
    detail: {
      type: String,
      required: [true, 'Talep detayi zorunludur.'],
      trim: true,
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    fileUrl: {
      type: String,
      trim: true,
      default: null,
    },
    rejectReason: {
      type: String,
      trim: true,
      default: null,
    },
    fromClub: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      default: null,
      index: true,
    },
    toClub: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      default: null,
      index: true,
    },
    fromSKS: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SKSStaff',
      default: null,
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'reviewedByModel',
      default: null,
    },
    reviewedByModel: {
      type: String,
      enum: ['Club', 'SKSStaff', null],
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

requestSchema.plugin(softDelete);
requestSchema.plugin(toJSON);

module.exports = mongoose.model('Request', requestSchema);
