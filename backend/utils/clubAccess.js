const Club = require("../models/Club");
const AppError = require("./AppError");
const { isObjectId, assertOwner } = require("./helpers");

// To'garak mavjudligini va foydalanuvchi uning rahbari ekanini tekshiradi.
// Tadbir va e'lon qo'shishda ishlatiladi.
async function getOwnedClub(clubId, user, actionText) {
  if (!clubId) throw new AppError(400, "To'garak tanlanishi majburiy");
  if (!isObjectId(clubId)) throw new AppError(400, "To'garak noto'g'ri tanlangan");

  const club = await Club.findById(clubId);
  if (!club) throw new AppError(404, "Tanlangan to'garak topilmadi");

  assertOwner(club.leader, user, `Faqat o'zingiz rahbar bo'lgan to'garakka ${actionText}`);
  return club;
}

module.exports = { getOwnedClub };
