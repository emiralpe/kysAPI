const mongoose = require('mongoose');
const softDelete = require('./plugins/softDelete');
const toJSON = require('./plugins/toJSON');

const activitySchema = new mongoose.Schema(
  {
    club: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      required: [true, 'Kulup referansi zorunludur.'],
      index: true,
    },
    activityRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ActivityRequest',
      default: null,
    },
    name: {
      type: String,
      required: [true, 'Faaliyet adi zorunludur.'],
      trim: true,
    },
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
    startDate: {
      type: Date,
      required: [true, 'Baslangic tarihi zorunludur.'],
    },
    endDate: {
      type: Date,
      required: [true, 'Bitis tarihi zorunludur.'],
    },
    startTime: {
      type: String,
      required: [true, 'Baslangic saati zorunludur.'],
      trim: true,
    },
    endTime: {
      type: String,
      required: [true, 'Bitis saati zorunludur.'],
      trim: true,
    },
    photos: {
      type: [String],
      default: [],
    },
    videos: {
      type: [String],
      default: [],
    },
    socialMediaShared: {
      type: Boolean,
      default: false,
    },
    socialMediaLinks: {
      type: [String],
      default: [],
    },
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
      },
    ],
  },
  {
    timestamps: true,
  }
);

activitySchema.plugin(softDelete);
activitySchema.plugin(toJSON);

module.exports = mongoose.model('Activity', activitySchema);
