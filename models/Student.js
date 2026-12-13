const mongoose = require('mongoose');
const softDelete = require('./plugins/softDelete');
const toJSON = require('./plugins/toJSON');

const studentSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: [true, 'Ogrenci adi zorunludur.'],
      trim: true,
    },
    lastName: {
      type: String,
      required: [true, 'Ogrenci soyadi zorunludur.'],
      trim: true,
    },
    studentNumber: {
      type: String,
      required: [true, 'Ogrenci numarasi zorunludur.'],
      unique: true,
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Telefon numarasi zorunludur.'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'E-posta adresi zorunludur.'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Faculty',
      required: [true, 'Fakulte zorunludur.'],
      index: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Bolum zorunludur.'],
      index: true,
    },
    classYear: {
      type: String,
      required: [true, 'Sinif bilgisi zorunludur.'],
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

studentSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`.trim();
});

studentSchema.plugin(softDelete);
studentSchema.plugin(toJSON);

module.exports = mongoose.model('Student', studentSchema);
