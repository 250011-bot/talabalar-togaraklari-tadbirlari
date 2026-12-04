// ===== Avtorizatsiya: JWT tokenni tekshirish va rollar =====
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const config = require("../config");

// "Authorization: Bearer <token>" sarlavhasidan tokenni oladi
function readToken(req) {
  const [type, token] = (req.headers.authorization || "").split(" ");
  return type === "Bearer" && token ? token : null;
}

async function findUserByToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"] });
  } catch {
    throw new AppError(401, "Sessiya muddati tugagan yoki token noto'g'ri. Qaytadan kiring");
  }

  // Rol tokendan emas, bazadan olinadi: rol o'zgarsa darhol kuchga kiradi
  const user = await User.findById(payload.id);
  if (!user) {
    throw new AppError(401, "Foydalanuvchi topilmadi. Qaytadan kiring");
  }
  return user;
}

// Faqat tizimga kirganlar uchun
exports.protect = async (req, res, next) => {
  const token = readToken(req);
  if (!token) throw new AppError(401, "Avval tizimga kiring");
  req.user = await findUserByToken(token);
  next();
};

// Token bo'lsa foydalanuvchini aniqlaydi, bo'lmasa ham davom etadi.
// Ochiq sahifalar eski token tufayli buzilib qolmasligi uchun xatoni e'tiborsiz qoldiradi.
exports.optionalAuth = async (req, res, next) => {
  const token = readToken(req);
  if (token) {
    try {
      req.user = await findUserByToken(token);
    } catch {
      req.user = undefined;
    }
  }
  next();
};

// Faqat ko'rsatilgan rollar uchun (protect dan keyin ishlatiladi)
exports.requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    throw new AppError(403, "Bu amal faqat to'garak rahbarlari uchun");
  }
  next();
};

exports.createToken = (user) =>
  jwt.sign({ id: String(user._id), role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
    algorithm: "HS256",
  });
