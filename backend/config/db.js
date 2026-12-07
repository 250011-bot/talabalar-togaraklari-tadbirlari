// ===== MongoDB ga ulanish =====
const mongoose = require("mongoose");

async function connectDB(uri) {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  } catch (err) {
    // "querySrv ENOTFOUND ..." kabi xabardan sababni tushunish qiyin — yo'l-yo'riq qo'shamiz
    err.message = `MongoDB ga ulanib bo'lmadi (${err.message}). backend/.env dagi MONGO_URI to'liq va to'g'ri ekanini tekshiring`;
    throw err;
  }
  console.log("MongoDB ga ulandi");
}

async function disconnectDB() {
  await mongoose.connection.close();
}

module.exports = { connectDB, disconnectDB };
