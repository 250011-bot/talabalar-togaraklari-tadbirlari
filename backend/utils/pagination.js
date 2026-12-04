// ===== Sahifalash (pagination) =====
// ?page=2&limit=10 berilsa  → { data: [...], page, limit, total, totalPages }
// page berilmasa             → avvalgidek oddiy massiv (frontend buzilmasligi uchun)
// faqat limit berilsa        → massiv, lekin eng ko'pi bilan limit ta element
const AppError = require("./AppError");

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

function readPositiveInt(value, name, max) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1 || number > max) {
    throw new AppError(400, `${name} 1 dan ${max} gacha butun son bo'lishi kerak`);
  }
  return number;
}

// query  — tayyor mongoose so'rovi (find + sort + populate)
// Model, filter — umumiy sonni (total) hisoblash uchun
async function paginate(req, query, Model, filter) {
  const { page, limit } = req.query;
  const size = limit === undefined ? undefined : readPositiveInt(limit, "limit", MAX_LIMIT);

  if (page === undefined) {
    if (size) query.limit(size);
    return { items: await query, meta: null };
  }

  const pageNumber = readPositiveInt(page, "page", 100000);
  const perPage = size || DEFAULT_LIMIT;
  const [items, total] = await Promise.all([
    query.skip((pageNumber - 1) * perPage).limit(perPage),
    Model.countDocuments(filter),
  ]);

  return {
    items,
    meta: { page: pageNumber, limit: perPage, total, totalPages: Math.ceil(total / perPage) },
  };
}

// Natijani kerakli shaklda yuboradi
function sendList(res, items, meta) {
  res.json(meta ? { data: items, ...meta } : items);
}

module.exports = { paginate, sendList };
