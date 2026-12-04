// ===== So'rovlar sonini cheklash (parolni taxmin qilish va spamdan himoya) =====
const { rateLimit } = require("express-rate-limit");
const config = require("../config");

const skip = () => config.env === "test";
const message = (text) => ({ message: text });

// Kirish va ro'yxatdan o'tish: 15 daqiqada 20 ta MUVAFFAQIYATSIZ urinish.
// Muvaffaqiyatli kirishlar hisoblanmaydi — aks holda bitta Wi-Fi (bitta IP) dan
// kirayotgan butun guruh 20 ta kirishdan keyin bloklanib qolardi.
exports.authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip,
  message: message("Juda ko'p urinish. 15 daqiqadan keyin qayta urinib ko'ring"),
});

// Umumiy API: 15 daqiqada 1000 ta so'rov
exports.apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip,
  message: message("So'rovlar soni juda ko'p. Birozdan keyin urinib ko'ring"),
});
