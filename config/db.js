const mongoose = require('mongoose');

/**
 * MongoDB baglantisini baslatir.
 * MONGO_URI tanimli degilse hata firlatir.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI ortam degiskeni tanimli degil.');
  }

  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB baglandi: ${conn.connection.host}`);
  return conn;
};

module.exports = connectDB;
