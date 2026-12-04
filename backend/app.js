// ===== Express ilovasi (server.js dan alohida — testlarda ham ishlatiladi) =====
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");
const config = require("./config");
const { apiLimiter } = require("./middleware/rateLimit");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const { getStats } = require("./controllers/statsController");

const app = express();

// Hostingda (Render) foydalanuvchining haqiqiy IP sini bilish uchun —
// aks holda rate limit hamma foydalanuvchini bitta odam deb hisoblaydi
if (config.trustProxy) app.set("trust proxy", config.trustProxy);

// Xavfsizlik sarlavhalari. API boshqa manzildan (frontend) chaqiriladi,
// shuning uchun resurslarni boshqa originlarga berishga ruxsat beramiz
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

// CORS: brauzer faqat ruxsat berilgan saytlardan API ga so'rov yubora oladi.
// Origin bo'lmasa (Postman, curl, REST Client) — ruxsat beriladi.
app.use(
  cors({
    origin(origin, callback) {
      const allowed = !origin || config.clientUrls.includes(origin);
      callback(null, allowed);
    },
  })
);

app.use(express.json({ limit: "100kb" }));

app.get("/", (req, res) => {
  res.json({ message: "Talabalar to'garaklari API ishlayapti!" });
});

// Server va baza holatini tekshirish
app.get("/api/health", (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? "ok" : "error",
    database: dbConnected ? "connected" : "disconnected",
    uptime: Math.round(process.uptime()),
  });
});

app.use("/api", apiLimiter);
app.use("/api/auth", require("./routes/auth"));
app.use("/api/clubs", require("./routes/clubs"));
app.use("/api/events", require("./routes/events"));
app.use("/api/announcements", require("./routes/announcements"));
app.get("/api/stats", getStats);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
