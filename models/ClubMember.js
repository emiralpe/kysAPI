const mongoose = require('mongoose');
const softDelete = require('./plugins/softDelete');
const toJSON = require('./plugins/toJSON');

const clubMemberSchema = new mongoose.Schema(
  {
    club: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      required: [true, 'Kulup referansi zorunludur.'],
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Ogrenci referansi zorunludur.'],
      index: true,
    },
    joinDate: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    leaveDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

clubMemberSchema.index({ club: 1, student: 1 });

clubMemberSchema.plugin(softDelete);
clubMemberSchema.plugin(toJSON);

module.exports = mongoose.model('ClubMember', clubMemberSchema);
