const mongoose = require('mongoose');
const { mongodbUri } = require('./env');

function redactUri(message) {
  return message.replace(/mongodb(\+srv)?:\/\/[^@\s]+@/g, 'mongodb$1://[redacted]@');
}

async function connectToMongoDB() {
  if (!mongodbUri) {
    throw new Error('MONGODB_URI is missing. Copy .env.example to .env and set it.');
  }

  try {
    await mongoose.connect(mongodbUri, { serverSelectionTimeoutMS: 10000 });
    console.log('You successfully connected to MongoDB!');
    return mongoose;
  } catch (err) {
    console.error('MongoDB connection failed:', redactUri(err.message));
    throw err;
  }
}

async function disconnectFromMongoDB() {
  await mongoose.connection.close();
}

module.exports = { connectToMongoDB, disconnectFromMongoDB };
