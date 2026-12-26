const mongoose = require('mongoose');

mongoose.set('bufferCommands', false);

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.warn(
      'MONGODB_URI not set — running without database connection; some features may not work'
    );
    return;
  }

  try {
    const connection = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2000,
    });

    console.log(
      `MongoDB connected successfully: ${connection.connection.host}`
    );
  } catch (error) {
    console.warn(
      'MongoDB not connected — some features may not work:',
      error.message
    );
  }
};

module.exports = connectDB;