const mongoose = require('mongoose');
const Club = require('../models/Club');
const SKSStaff = require('../models/SKSStaff');
const Advisor = require('../models/Advisor');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const Department = require('../models/Department');
const AuditLog = require('../models/AuditLog');
const generatePassword = require('../utils/generatePassword');
const { sendCredentialsMail } = require('../utils/sendMail');
const { findUserByEmail } = require('../utils/userModels');
const { createAuditLog } = require('../middleware/auditLogger');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const handleMongooseError = (err, res, next) => {
  return next(err);
};

/**
 * Hesap olusturma, sifre uretme, mail gonderme (hata durumunda rollback) ve AuditLog yazma ortak yardimcisi.
 */
const createManagedAccount = async ({
  req,
  res,
  next,
  Model,
  entityType,
  roleLabel,
  payload,
  displayName,
  successMessage,
}) => {
  let createdAccount = null;

  try {
    const existing = await findUserByEmail(payload.email);
    if (existing) {
      const duplicateError = new Error(
        'Bu e-posta adresi sistemde zaten kayitli.'
      );
      duplicateError.code = 11000;
      duplicateError.keyPattern = { email: 1 };
      duplicateError.keyValue = { email: payload.email };
      return next(duplicateError);
    }

    const tempPassword = generatePassword(12);

    createdAccount = await Model.create({
      ...payload,
      password: tempPassword,
      mustChangePassword: true,
    });

    try {
      await sendCredentialsMail({
        to: createdAccount.email,
        fullName: displayName,
        roleLabel,
        password: tempPassword,
      });
    } catch (mailErr) {
      // Rollback: Mail gonderilemezse olusturulan kullaniciyi veritabanindan sil
      await Model.deleteOne({ _id: createdAccount._id });
      return res.status(502).json({
        success: false,
        message: `Giris bilgileri e-posta ile gonderilemedigi icin hesap olusturma geri alindi: ${mailErr.message}`,
      });
    }

    await createAuditLog({
      actor: req.user._id,
      actorModel: req.user.model,
      actorEmail: req.user.email,
      action: 'create',
      entityType,
      entityId: createdAccount._id,
      before: null,
      after: createdAccount.toJSON(),
      req,
    });

    return res.status(201).json({
      success: true,
      data: createdAccount,
      message: successMessage,
    });
  } catch (err) {
    if (createdAccount?._id) {
      await Model.deleteOne({ _id: createdAccount._id }).catch(() => {});
    }
    return handleMongooseError(err, res, next);
  }
};

// --- 3.A Hesap Yonetimi ---

const createClub = async (req, res, next) => {
  const {
    name,
    authorityFirstName,
    authorityLastName,
    advisor,
    email,
    openingDate,
  } = req.body || {};

  if (
    !name ||
    !authorityFirstName ||
    !authorityLastName ||
    !advisor ||
    !email ||
    !openingDate
  ) {
    return res.status(400).json({
      success: false,
      message:
        'Kulup adi, yetkili ad/soyad, danisman, e-posta ve acilis tarihi zorunludur.',
    });
  }

  if (!isValidId(advisor)) {
    return res.status(400).json({
      success: false,
      message: 'Gecersiz danisman ID formati.',
    });
  }

  const advisorDoc = await Advisor.findById(advisor);
  if (!advisorDoc) {
    return res.status(404).json({
      success: false,
      message: 'Secilen kulup danismani bulunamadi.',
    });
  }

  return createManagedAccount({
    req,
    res,
    next,
    Model: Club,
    entityType: 'Club',
    roleLabel: 'Ogrenci Kulubu',
    payload: {
      name,
      authorityFirstName,
      authorityLastName,
      advisor,
      email,
      openingDate,
    },
    displayName: `${name} (${authorityFirstName} ${authorityLastName})`,
    successMessage: 'Kulup hesabi olusturuldu ve giris bilgileri mail ile gonderildi.',
  });
};

const createSKSStaff = async (req, res, next) => {
  const { firstName, lastName, email, unit, role } = req.body || {};

  if (!firstName || !lastName || !email || !unit) {
    return res.status(400).json({
      success: false,
      message: 'Ad, soyad, e-posta ve birim alanlari zorunludur.',
    });
  }

  return createManagedAccount({
    req,
    res,
    next,
    Model: SKSStaff,
    entityType: 'SKSStaff',
    roleLabel: 'SKS Personeli',
    payload: {
      firstName,
      lastName,
      email,
      unit,
      role: role || 'sks',
    },
    displayName: `${firstName} ${lastName}`,
    successMessage: 'SKS personeli hesabi olusturuldu ve giris bilgileri mail ile gonderildi.',
  });
};

const createAdvisor = async (req, res, next) => {
  const { firstName, lastName, title, email } = req.body || {};

  if (!firstName || !lastName || !title || !email) {
    return res.status(400).json({
      success: false,
      message: 'Ad, soyad, unvan ve e-posta alanlari zorunludur.',
    });
  }

  return createManagedAccount({
    req,
    res,
    next,
    Model: Advisor,
    entityType: 'Advisor',
    roleLabel: 'Kulup Danismani',
    payload: {
      firstName,
      lastName,
      title,
      email,
    },
    displayName: `${title} ${firstName} ${lastName}`,
    successMessage: 'Danisman hesabi olusturuldu ve giris bilgileri mail ile gonderildi.',
  });
};

const getClubs = async (req, res, next) => {
  try {
    const query = Club.find().populate({
      path: 'advisor',
      select: 'firstName lastName title email',
      options: { withDeleted: true },
    });

    if (req.query.includeDeleted === 'true') {
      query.withDeleted();
    }

    const clubs = await query.sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      data: clubs,
      message: 'Kulupler listelendi.',
    });
  } catch (err) {
    return next(err);
  }
};

const getSKSStaff = async (req, res, next) => {
  try {
    const query = SKSStaff.find();
    if (req.query.includeDeleted === 'true') {
      query.withDeleted();
    }

    const staff = await query.sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      data: staff,
      message: 'SKS personelleri listelendi.',
    });
  } catch (err) {
    return next(err);
  }
};

const getAdvisors = async (req, res, next) => {
  try {
    const query = Advisor.find();
    if (req.query.includeDeleted === 'true') {
      query.withDeleted();
    }

    const advisors = await query.sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      data: advisors,
      message: 'Danismanlar listelendi.',
    });
  } catch (err) {
    return next(err);
  }
};

// --- 3.C Ogrenci Yonetimi ---

const validateFacultyAndDepartment = async (facultyId, departmentId) => {
  if (!isValidId(facultyId) || !isValidId(departmentId)) {
    return { error: 'Gecersiz fakulte veya bolum ID formati.', status: 400 };
  }

  const [facultyDoc, departmentDoc] = await Promise.all([
    Faculty.findById(facultyId),
    Department.findById(departmentId),
  ]);

  if (!facultyDoc) {
    return { error: 'Belirtilen fakulte bulunamadi.', status: 404 };
  }
  if (!departmentDoc) {
    return { error: 'Belirtilen bolum bulunamadi.', status: 404 };
  }
  if (departmentDoc.faculty.toString() !== facultyDoc._id.toString()) {
    return { error: 'Secilen bolum bu fakulteye ait degil.', status: 400 };
  }

  return { facultyDoc, departmentDoc };
};

const getStudents = async (req, res, next) => {
  try {
    const filter = {};
    const { faculty, department, classYear, search, includeDeleted } = req.query;

    if (faculty) {
      if (!isValidId(faculty)) {
        return res.status(400).json({ success: false, message: 'Gecersiz fakulte ID.' });
      }
      filter.faculty = faculty;
    }

    if (department) {
      if (!isValidId(department)) {
        return res.status(400).json({ success: false, message: 'Gecersiz bolum ID.' });
      }
      filter.department = department;
    }

    if (classYear) {
      filter.classYear = String(classYear).trim();
    }

    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [
        { firstName: regex },
        { lastName: regex },
        { studentNumber: regex },
        { email: regex },
      ];
    }

    const query = Student.find(filter)
      .populate({
        path: 'faculty',
        select: 'name isDeleted',
        options: { withDeleted: true },
      })
      .populate({
        path: 'department',
        select: 'name isDeleted',
        options: { withDeleted: true },
      })
      .sort({ createdAt: -1 });

    if (includeDeleted === 'true') {
      query.withDeleted();
    }

    const students = await query;
    return res.status(200).json({
      success: true,
      data: students,
      message: 'Ogrenciler listelendi.',
    });
  } catch (err) {
    return next(err);
  }
};

const createStudent = async (req, res, next) => {
  try {
    const {
      firstName,
      lastName,
      studentNumber,
      phone,
      email,
      faculty,
      department,
      classYear,
    } = req.body || {};

    if (
      !firstName ||
      !lastName ||
      !studentNumber ||
      !phone ||
      !email ||
      !faculty ||
      !department ||
      !classYear
    ) {
      return res.status(400).json({
        success: false,
        message: 'Tum ogrenci alanlari zorunludur.',
      });
    }

    const refCheck = await validateFacultyAndDepartment(faculty, department);
    if (refCheck.error) {
      return res.status(refCheck.status).json({
        success: false,
        message: refCheck.error,
      });
    }

    const student = await Student.create({
      firstName,
      lastName,
      studentNumber,
      phone,
      email,
      faculty,
      department,
      classYear,
    });

    await student.populate([
      { path: 'faculty', select: 'name' },
      { path: 'department', select: 'name' },
    ]);

    await createAuditLog({
      actor: req.user._id,
      actorModel: req.user.model,
      actorEmail: req.user.email,
      action: 'create',
      entityType: 'Student',
      entityId: student._id,
      before: null,
      after: student.toJSON(),
      req,
    });

    return res.status(201).json({
      success: true,
      data: student,
      message: 'Ogrenci olusturuldu.',
    });
  } catch (err) {
    return handleMongooseError(err, res, next);
  }
};

const updateStudent = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Gecersiz ogrenci ID.' });
    }

    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Ogrenci bulunamadi.' });
    }

    const before = student.toJSON();
    const {
      firstName,
      lastName,
      studentNumber,
      phone,
      email,
      faculty,
      department,
      classYear,
    } = req.body || {};

    const nextFaculty = faculty || student.faculty;
    const nextDepartment = department || student.department;

    if (faculty || department) {
      const refCheck = await validateFacultyAndDepartment(
        nextFaculty,
        nextDepartment
      );
      if (refCheck.error) {
        return res.status(refCheck.status).json({
          success: false,
          message: refCheck.error,
        });
      }
    }

    if (firstName !== undefined) student.firstName = firstName;
    if (lastName !== undefined) student.lastName = lastName;
    if (studentNumber !== undefined) student.studentNumber = studentNumber;
    if (phone !== undefined) student.phone = phone;
    if (email !== undefined) student.email = email;
    if (faculty !== undefined) student.faculty = faculty;
    if (department !== undefined) student.department = department;
    if (classYear !== undefined) student.classYear = classYear;

    await student.save();
    await student.populate([
      { path: 'faculty', select: 'name' },
      { path: 'department', select: 'name' },
    ]);

    await createAuditLog({
      actor: req.user._id,
      actorModel: req.user.model,
      actorEmail: req.user.email,
      action: 'update',
      entityType: 'Student',
      entityId: student._id,
      before,
      after: student.toJSON(),
      req,
    });

    return res.status(200).json({
      success: true,
      data: student,
      message: 'Ogrenci guncellendi.',
    });
  } catch (err) {
    return handleMongooseError(err, res, next);
  }
};

const deleteStudent = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Gecersiz ogrenci ID.' });
    }

    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Ogrenci bulunamadi.' });
    }

    const before = student.toJSON();
    await student.softDelete(req.user._id);

    await createAuditLog({
      actor: req.user._id,
      actorModel: req.user.model,
      actorEmail: req.user.email,
      action: 'delete',
      entityType: 'Student',
      entityId: student._id,
      before,
      after: student.toJSON(),
      req,
    });

    return res.status(200).json({
      success: true,
      data: student,
      message: 'Ogrenci silindi (soft delete).',
    });
  } catch (err) {
    return next(err);
  }
};

const restoreStudent = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Gecersiz ogrenci ID.' });
    }

    const student = await Student.findOne({ _id: id }).withDeleted();
    if (!student) {
      return res.status(404).json({ success: false, message: 'Ogrenci bulunamadi.' });
    }

    if (!student.isDeleted) {
      return res.status(400).json({
        success: false,
        message: 'Ogrenci zaten aktif durumda.',
      });
    }

    const before = student.toJSON();
    await student.restore();

    await createAuditLog({
      actor: req.user._id,
      actorModel: req.user.model,
      actorEmail: req.user.email,
      action: 'restore',
      entityType: 'Student',
      entityId: student._id,
      before,
      after: student.toJSON(),
      req,
    });

    return res.status(200).json({
      success: true,
      data: student,
      message: 'Ogrenci geri yuklendi.',
    });
  } catch (err) {
    return next(err);
  }
};

// --- 3.D Audit Log Izleme ---

const getAuditLogs = async (req, res, next) => {
  try {
    const {
      actor,
      entityType,
      entityId,
      action,
      startDate,
      endDate,
      page = 1,
      limit = 20,
    } = req.query;

    const filter = {};

    if (actor) {
      if (!isValidId(actor)) {
        return res.status(400).json({ success: false, message: 'Gecersiz actor ID.' });
      }
      filter.actor = actor;
    }

    if (entityType) {
      filter.entityType = String(entityType).trim();
    }

    if (entityId) {
      if (!isValidId(entityId)) {
        return res.status(400).json({ success: false, message: 'Gecersiz entityId.' });
      }
      filter.entityId = entityId;
    }

    if (action) {
      filter.action = String(action).trim();
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) {
        const start = new Date(startDate);
        if (Number.isNaN(start.getTime())) {
          return res.status(400).json({ success: false, message: 'Gecersiz startDate formati.' });
        }
        filter.createdAt.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        if (Number.isNaN(end.getTime())) {
          return res.status(400).json({ success: false, message: 'Gecersiz endDate formati.' });
        }
        filter.createdAt.$lte = end;
      }
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
      AuditLog.find(filter)
        .populate({
          path: 'actor',
          select: 'email firstName lastName name',
          options: { withDeleted: true },
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      AuditLog.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        items,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum),
        },
      },
      message: 'Audit log kayitlari listelendi.',
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createClub,
  createSKSStaff,
  createAdvisor,
  getClubs,
  getSKSStaff,
  getAdvisors,
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent,
  restoreStudent,
  getAuditLogs,
};
