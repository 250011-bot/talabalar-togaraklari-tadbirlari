// Bazaga ulanish. MONGO_URI quyidagi tartibda qidiriladi:
//   1) terminaldagi MONGO_URI   2) database/.env   3) backend/.env   4) kompyuterdagi MongoDB
const path = require("path");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const registerModels = require("./models");

dotenv.config({ path: path.join(__dirname, ".env"), quiet: true });
dotenv.config({ path: path.join(__dirname, "..", "backend", ".env"), quiet: true });

const DEFAULT_URI = "mongodb://127.0.0.1:27017/uniclub";

// Login/parolni ekranga chiqarmaslik uchun
function hidePassword(uri) {
  return uri.replace(/\/\/([^:/@]+):([^@]+)@/, "//$1:****@");
}

async function connect(uri = process.env.MONGO_URI || DEFAULT_URI) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  const dbName = mongoose.connection.db.databaseName;
  if (dbName === "test") {
    console.warn(
      "⚠️  MONGO_URI ichida baza nomi yo'q, shuning uchun 'test' bazasi ishlatilmoqda.\n" +
        "   Manzil oxiriga /uniclub qo'shing (backend ham shu manzildan foydalanishi kerak)."
    );
  }
  return { mongoose, models: registerModels(mongoose), uri: hidePassword(uri), dbName };
}

async function disconnect() {
  await mongoose.disconnect();
}

// Skriptlarni bir xil tarzda ishga tushirish: xato bo'lsa tushunarli xabar va exit code 1
function runScript(main) {
  main()
    .then((code) => disconnect().then(() => process.exit(code || 0)))
    .catch(async (err) => {
      if (err.name === "MongooseServerSelectionError" || err.name === "MongoServerSelectionError") {
        console.error(
          "❌ MongoDB'ga ulanib bo'lmadi.\n" +
            "   MONGO_URI to'g'riligini va MongoDB ishlab turganini tekshiring (database/.env)."
        );
      } else {
        console.error("❌", err.message);
      }
      await disconnect().catch(() => {});
      process.exit(1);
    });
}

module.exports = { connect, disconnect, runScript, hidePassword, DEFAULT_URI };
