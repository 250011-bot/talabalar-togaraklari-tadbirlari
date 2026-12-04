// ===== Ilova sozlamalari (.env fayldan o'qiladi) =====

// Frontend Live Server manzillari — har doim ruxsat etiladi
const DEFAULT_CLIENT_URLS = ["http://127.0.0.1:5500", "http://localhost:5500"];

// CLIENT_URL da vergul bilan bir nechta manzil yozish mumkin:
// CLIENT_URL=https://uniclub.netlify.app,https://uniclub.uz
function readClientUrls() {
  const extra = (process.env.CLIENT_URL || "")
    .split(",")
    .map((url) => url.trim().replace(/\/$/, "")) // oxiridagi "/" belgisini olib tashlaymiz
    .filter(Boolean);
  return [...DEFAULT_CLIENT_URLS, ...extra];
}

const config = {
  env: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientUrls: readClientUrls(),
  // Rahbar bo'lib ro'yxatdan o'tish uchun maxfiy kod
  rahbarCode: process.env.RAHBAR_CODE || "",
  // Render kabi hostinglarda server proksi ortida turadi: TRUST_PROXY=1
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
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
  if (!config.rahbarCode) {
    console.warn("Ogohlantirish: RAHBAR_CODE yo'q — rahbar sifatida ro'yxatdan o'tish yopiq bo'ladi");
  }
};

module.exports = config;
