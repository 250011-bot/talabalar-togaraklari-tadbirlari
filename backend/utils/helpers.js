const AppError = require("./AppError");

// So'rov tanasidan faqat ruxsat berilgan maydonlarni oladi
// (masalan, foydalanuvchi "leader" yoki "members" ni o'zi yuborib qo'ya olmaydi)
function pick(source = {}, keys) {
  const result = {};
  for (const key of keys) {
    if (source[key] !== undefined) result[key] = source[key];
  }
  return result;
}

// MongoDB ObjectId formatidagi qatorni tekshiradi
function isObjectId(value) {
  return typeof value === "string" && /^[a-f\d]{24}$/i.test(value);
}

// Qidiruv matnidagi maxsus belgilarni zararsizlantiradi
function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Hujjat egasi yoki yo'qligini tekshiradi.
// Egasi yozilmagan eski yozuvlarni istalgan rahbar boshqara oladi.
function assertOwner(owner, user, message) {
  if (!owner) return;
  const ownerId = owner._id || owner;
  if (String(ownerId) !== String(user._id)) {
    throw new AppError(403, message);
  }
}

// ?important=true kabi query qiymatlarini boolean ga aylantiradi
function parseBoolean(value) {
  if (value === "true" || value === "1") return true;
  if (value === "false" || value === "0") return false;
  return undefined;
}

// Sana qatorini tekshiradi va Date qaytaradi
function parseDate(value, fieldName) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, `${fieldName} noto'g'ri formatda`);
  }
  return date;
}

module.exports = { pick, isObjectId, escapeRegex, assertOwner, parseBoolean, parseDate };
