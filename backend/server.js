// ===== Serverni ishga tushirish =====
// .env shu papkadan o'qiladi (server qaysi papkadan ishga tushirilsa ham).
// Render kabi hostingda .env bo'lmaydi — qiymatlar Environment Variables dan keladi.
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env"), quiet: true });

const config = require("./config");
const app = require("./app");
const { connectDB, disconnectDB } = require("./config/db");

async function start() {
  try {
    config.validate();
    // Avval bazaga ulanamiz, keyin so'rovlarni qabul qilamiz
    await connectDB(config.mongoUri);
  } catch (err) {
    console.error("Server ishga tushmadi:", err.message);
    process.exit(1);
  }

  const server = app.listen(config.port, () => {
    console.log(`Server ${config.port}-portda ishlayapti (${config.env})`);
  });

  // Ctrl+C yoki hosting to'xtatganda ulanishlarni to'g'ri yopish
  const shutdown = (signal) => {
    console.log(`${signal} qabul qilindi, server to'xtatilmoqda...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

process.on("unhandledRejection", (err) => {
  console.error("Kutilmagan xato:", err);
});

start();
