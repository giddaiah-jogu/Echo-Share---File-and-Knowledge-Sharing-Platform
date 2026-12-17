const mongoose = require('mongoose');

const connectDB = async () => {
  let uri = process.env.USE_MEMORY_DB === 'true'
    ? null
    : process.env.MONGODB_URI;
  if (!uri && process.env.NODE_ENV !== 'production') {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    process.env.MONGODB_MEMORY_SERVER = 'true';
  }
  if (!uri) throw new Error('MONGODB_URI is required');
  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.host}`);
};

module.exports = connectDB;
