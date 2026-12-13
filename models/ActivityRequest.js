const mongoose = require('mongoose');
const softDelete = require('./plugins/softDelete');
const toJSON = require('./plugins/toJSON');

const guestSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true },
  title: { type: String, trim: true, default: '' },
  institution: { type: String, trim: true, default: '' },
  topicTitle: { type: String, trim: true, default: '' },
  cvFileUrl: { type: String, trim: true, default: null },
});

const guestLogisticsSchema = new mongoose.Schema({
  guestName: { type: String, required: true, trim: true },
  accommodationRequested: { type: Boolean, default: false },
  accommodationPayingUnit: { type: String, trim: true, default: '' },
  transportationRequested: { type: Boolean, default: false },
  transportationPayingUnit: { type: String, trim: true, default: '' },
});

const budgetItemSchema = new mongoose.Schema({
  requestedItem: { type: String, required: true, trim: true },
  requestedQuantity: { type: Number, required: true, min: 0 },
  approvedQuantity: { type: Number, default: 0, min: 0 },
  payingUnit: { type: String, trim: true, default: '' },
});

const activityRequestSchema = new mongoose.Schema(
  {
    club: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      required: [true, 'Kulup referansi zorunludur.'],
      index: true,
    },

    // A. Etkinlik bilgileri
    requestingUnits: {
      type: [String],
      required: [true, 'Talepte bulunan birim/birimler zorunludur.'],
    },
    requestDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    eventName: {
      type: String,
      required: [true, 'Etkinlik adi zorunludur.'],
      trim: true,
    },
    startDateTime: {
      type: Date,
      required: [true, 'Baslangic tarihi ve saati zorunludur.'],
    },
    endDateTime: {
      type: Date,
      required: [true, 'Bitis tarihi ve saati zorunludur.'],
    },
    rehearsalRequested: {
      type: Boolean,
      default: false,
    },
    rehearsalDateTime: {
      type: Date,
      default: null,
    },

    // B. Etkinlik turu ve yeri (referansli veya manuel)
    eventTypes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'EventType',
      },
    ],
    manualEventTypes: {
      type: [String],
      default: [],
    },
    venue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Venue',
      default: null,
    },
    manualVenue: {
      type: String,
      trim: true,
      default: null,
    },

    // C. Teknik ve iletisim talepleri
    technicalRequests: {
      newsCoverage: { type: Boolean, default: false },
      photo: { type: Boolean, default: false },
      video: { type: Boolean, default: false },
    },

    // D. Etkinlik detaylari
    protocolParticipation: {
      type: Boolean,
      default: false,
    },
    vipLoungeUsage: {
      type: Boolean,
      default: false,
    },
    guests: {
      type: [guestSchema],
      default: [],
    },

    // E. Ulasim ve konaklama
    guestLogistics: {
      type: [guestLogisticsSchema],
      default: [],
    },

    // F. Etkinlik butcesi
    budgetItems: {
      type: [budgetItemSchema],
      default: [],
    },

    // SKS Onay / Red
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

activityRequestSchema.plugin(softDelete);
activityRequestSchema.plugin(toJSON);

module.exports = mongoose.model('ActivityRequest', activityRequestSchema);
