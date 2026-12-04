// ===== Ilova sozlamalari (.env fayldan o'qiladi) =====
const config = {
  env: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  // Bir nechta manzil vergul bilan yoziladi: http://localhost:5500,http://127.0.0.1:5500
  corsOrigin: process.env.CORS_ORIGIN || "*",
};

// Server ishga tushishidan oldin majburiy sozlamalarni tekshiradi
config.validate = () => {
  const missing = ["MONGO_URI", "JWT_SECRET"].filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`.env faylda quyidagilar yo'q: ${missing.join(", ")} (.env.example ga qarang)`);
  }
  if (config.env === "production" && config.jwtSecret.length < 32) {
    throw new Error("Production rejimida JWT_SECRET kamida 32 ta belgidan iborat bo'lishi kerak");
  }
};

module.exports = config;
