require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Admin = require('./models/Admin');
const SKSStaff = require('./models/SKSStaff');
const Advisor = require('./models/Advisor');
const Club = require('./models/Club');
const generatePassword = require('./utils/generatePassword');

const upsertUser = async (Model, query, data, useWithDeleted = true) => {
  const findQuery = Model.findOne(query);
  if (useWithDeleted && typeof findQuery.withDeleted === 'function') {
    findQuery.withDeleted();
  }

  let doc = await findQuery;
  if (!doc) {
    doc = new Model(data);
  } else {
    Object.assign(doc, data);
    if ('isDeleted' in doc) {
      doc.isDeleted = false;
      doc.deletedAt = null;
      doc.deletedBy = null;
    }
  }

  await doc.save();
  return doc;
};

const seedAuthUsers = async () => {
  try {
    await connectDB();

    const adminEmail = (
      process.env.ADMIN_EMAIL || 'admin@kys.edu.tr'
    ).toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || generatePassword(12);
    const sksPassword = generatePassword(12);
    const advisorPassword = generatePassword(12);
    const clubPassword = generatePassword(12);

    await upsertUser(
      Admin,
      { email: adminEmail },
      {
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
        tokenVersion: 0,
      },
      false
    );

    await upsertUser(SKSStaff, { email: 'sks@kys.edu.tr' }, {
      firstName: 'Ayse',
      lastName: 'Demir',
      email: 'sks@kys.edu.tr',
      role: 'sks',
      unit: 'SKS Daire Baskanligi',
      password: sksPassword,
      mustChangePassword: true,
      tokenVersion: 0,
    });

    const advisor = await upsertUser(Advisor, { email: 'danisman@kys.edu.tr' }, {
      firstName: 'Mehmet',
      lastName: 'Kaya',
      title: 'Dr. Ogr. Uyesi',
      email: 'danisman@kys.edu.tr',
      password: advisorPassword,
      mustChangePassword: true,
      tokenVersion: 0,
    });

    await upsertUser(Club, { email: 'kulup@kys.edu.tr' }, {
      name: 'Yazilim ve Inovasyon Kulubu',
      authorityFirstName: 'Can',
      authorityLastName: 'Yilmaz',
      advisor: advisor._id,
      email: 'kulup@kys.edu.tr',
      openingDate: new Date('2021-10-01'),
      password: clubPassword,
      mustChangePassword: true,
      tokenVersion: 0,
    });

    console.log('\n=== FAZ 2 Test Kullanicilari Hazir ===');
    console.table([
      {
        Rol: 'admin',
        Email: adminEmail,
        Sifre: adminPassword,
        mustChangePassword: false,
      },
      {
        Rol: 'sks',
        Email: 'sks@kys.edu.tr',
        Sifre: sksPassword,
        mustChangePassword: true,
      },
      {
        Rol: 'advisor (Club ref icin)',
        Email: 'danisman@kys.edu.tr',
        Sifre: advisorPassword,
        mustChangePassword: true,
      },
      {
        Rol: 'club',
        Email: 'kulup@kys.edu.tr',
        Sifre: clubPassword,
        mustChangePassword: true,
      },
    ]);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  }
};

seedAuthUsers().catch((err) => {
  console.error('Seed islemi basarisiz:', err.message);
  process.exit(1);
});
