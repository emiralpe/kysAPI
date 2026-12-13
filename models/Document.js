const mongoose = require('mongoose');
const softDelete = require('./plugins/softDelete');
const toJSON = require('./plugins/toJSON');

const documentSchema = new mongoose.Schema(
  {
    type: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DocumentType',
      required: [true, 'Evrak turu zorunludur.'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Evrak adi zorunludur.'],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, 'Evrak tarihi zorunludur.'],
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
    fileUrl: {
      type: String,
      trim: true,
      default: null,
    },
    ownerType: {
      type: String,
      enum: ['Club', 'SKSStaff'],
      required: true,
      index: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'ownerType',
      required: true,
      index: true,
    },
    recipientClub: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    rejectReason: {
      type: String,
      trim: true,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'ownerType',
      default: null,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SKSStaff',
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

documentSchema.plugin(softDelete);
documentSchema.plugin(toJSON);

module.exports = mongoose.model('Document', documentSchema);
