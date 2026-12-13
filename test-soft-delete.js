require('dotenv').config();

const assert = require('assert');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Advisor = require('./models/Advisor');
const Club = require('./models/Club');

const runSoftDeleteTest = async () => {
  let advisor;
  let club;

  try {
    await connectDB();

    const suffix = Date.now();
    advisor = await Advisor.create({
      firstName: 'Test',
      lastName: 'Danisman',
      title: 'Dr. Ogr. Uyesi',
      email: `test.advisor.${suffix}@kys.edu.tr`,
      password: 'TempPassword123!',
    });

    club = await Club.create({
      name: `Test Kulup ${suffix}`,
      authorityFirstName: 'Ali',
      authorityLastName: 'Yilmaz',
      advisor: advisor._id,
      email: `test.club.${suffix}@kys.edu.tr`,
      openingDate: new Date(),
      password: 'TempPassword123!',
    });

    // 1. Silinmeden once normal find ile gelmeli
    const beforeDelete = await Club.find({ _id: club._id });
    assert.strictEqual(beforeDelete.length, 1, 'Kulup silinmeden once bulunamadi');
    console.log('1. Silinmeden once Club.find():', beforeDelete.length);

    // 2. Soft delete uygula
    await club.softDelete(advisor._id);

    // 3. Normal find ile gelmemeli
    const afterDelete = await Club.find({ _id: club._id });
    assert.strictEqual(afterDelete.length, 0, 'Silinen kulup normal find ile geldi');
    console.log('2. Soft delete sonrasi Club.find():', afterDelete.length);

    // 4. withDeleted() ile gelmeli
    const withDeleted = await Club.find({ _id: club._id }).withDeleted();
    assert.strictEqual(withDeleted.length, 1, 'Silinen kulup withDeleted() ile gelmedi');
    assert.strictEqual(withDeleted[0].isDeleted, true);
    console.log('3. Soft delete sonrasi Club.find().withDeleted():', withDeleted.length);

    // 5. Restore sonrasi tekrar normal find ile gelmeli
    await club.restore();
    const afterRestore = await Club.find({ _id: club._id });
    assert.strictEqual(afterRestore.length, 1, 'Restore edilen kulup normal find ile gelmedi');
    console.log('4. Restore sonrasi Club.find():', afterRestore.length);

    console.log('Tum soft delete kontrolleri basariyla gecti.');
  } finally {
    if (club?._id) {
      await Club.deleteOne({ _id: club._id });
    }
    if (advisor?._id) {
      await Advisor.deleteOne({ _id: advisor._id });
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  }
};

runSoftDeleteTest().catch((err) => {
  console.error('Soft delete testi basarisiz:', err.message);
  process.exit(1);
});
