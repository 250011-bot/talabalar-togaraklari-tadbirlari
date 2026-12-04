// ===== Xatolarni bir joyda ushlash =====
// Express 5 async funksiyalardagi xatolarni ham avtomatik shu yerga yuboradi
const AppError = require("../utils/AppError");
const { isObjectId } = require("../utils/helpers");

const DUPLICATE_MESSAGES = {
  email: "Bu email allaqachon ro'yxatdan o'tgan",
  name: "Bu nomdagi to'garak allaqachon mavjud",
};

// URL dagi :id parametrini tekshiradi (router.param bilan ishlatiladi)
exports.validateId = (req, res, next, id) => {
  if (!isObjectId(id)) return next(new AppError(400, "Noto'g'ri ID formati"));
  next();
};

// Mavjud bo'lmagan manzillar uchun
exports.notFound = (req, res, next) => {
  next(new AppError(404, `Bunday manzil topilmadi: ${req.method} ${req.originalUrl}`));
};

// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, req, res, next) => {
  let status = err.statusCode || err.status || 500;
  let message = err.message;
  let errors;

  if (err.name === "ValidationError") {
    // Mongoose validatsiya xatosi: har bir maydon uchun xabar
    status = 400;
    errors = {};
    for (const [field, detail] of Object.entries(err.errors)) {
      errors[field] = detail.name === "CastError" ? `${field} noto'g'ri formatda` : detail.message;
    }
    message = Object.values(errors)[0];
  } else if (err.name === "CastError") {
    status = 400;
    message = `${err.path} noto'g'ri formatda`;
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || err.keyPattern || {})[0];
    message = DUPLICATE_MESSAGES[field] || "Bu ma'lumot allaqachon mavjud";
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    message = "So'rov tanasi noto'g'ri JSON formatida";
  } else if (err.type === "entity.too.large") {
    status = 413;
    message = "So'rov hajmi juda katta";
  }

  // Kutilmagan xatolar tafsilotini foydalanuvchiga ko'rsatmaymiz, faqat logga yozamiz
  if (status >= 500) {
    console.error(err);
    message = "Serverda xatolik yuz berdi. Keyinroq urinib ko'ring";
  }

  res.status(status).json(errors ? { message, errors } : { message });
};
