const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/foodie';
  await mongoose.connect(uri, { dbName: 'foodie' });
  console.log(`MongoDB connected (db: ${mongoose.connection.name})`);
}

module.exports = connectDB;
