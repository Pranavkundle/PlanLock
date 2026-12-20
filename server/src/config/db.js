const mongoose = require("mongoose");

async function connectDb(uri = process.env.MONGODB_URI) {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri);
  return mongoose.connection;
}

module.exports = { connectDb };
