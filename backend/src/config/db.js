const mongoose = require("mongoose");
const { getMongoUri } = require("../utils/env");

async function connectDB() {
  const uri = getMongoUri();

  mongoose.set("strictQuery", true);
  const connection = await mongoose.connect(uri);
  console.log(`MongoDB connected: ${connection.connection.host}`);
}

module.exports = connectDB;
