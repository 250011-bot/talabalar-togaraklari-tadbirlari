// ===== To'garaklar =====
const Club = require("../models/Club");
const Event = require("../models/Event");
const Announcement = require("../models/Announcement");
const AppError = require("../utils/AppError");
const { pick, escapeRegex, assertOwner, parseBoolean } = require("../utils/helpers");
const { paginate, sendList } = require("../utils/pagination");

const EDITABLE_FIELDS = ["name", "description", "category"];

function sameId(a, b) {
  return Boolean(a) && Boolean(b) && String(a._id || a) === String(b._id || b);
}

// Javobga joriy foydalanuvchi uchun qo'shimcha maydonlar qo'shiladi
function toClubJSON(club, user) {
  const json = club.toJSON();
  json.isMember = Boolean(user) && club.members.some((id) => sameId(id, user));
  json.isLeader = Boolean(user) && sameId(club.leader, user);
  return json;
}

async function findClubOr404(id) {
  const club = await Club.findById(id).populate("leader", "name");
  if (!club) throw new AppError(404, "To'garak topilmadi");
  return club;
}

// GET /api/clubs?category=IT&search=dastur&mine=true&page=1&limit=10
exports.getClubs = async (req, res) => {
  const { category, search, mine } = req.query;
  const filter = {};

  if (category !== undefined) {
    if (!Club.CATEGORIES.includes(category)) {
      throw new AppError(400, `Kategoriya quyidagilardan biri bo'lishi kerak: ${Club.CATEGORIES.join(", ")}`);
    }
    filter.category = category;
  }

  if (typeof search === "string" && search.trim()) {
    filter.name = { $regex: escapeRegex(search.trim().slice(0, 100)), $options: "i" };
  }

  // Faqat men a'zo yoki rahbar bo'lgan to'garaklar
  if (parseBoolean(mine)) {
    if (!req.user) throw new AppError(401, "Avval tizimga kiring");
    filter.$or = [{ members: req.user._id }, { leader: req.user._id }];
  }

  const query = Club.find(filter).sort({ createdAt: -1, _id: -1 }).populate("leader", "name");
  const { items, meta } = await paginate(req, query, Club, filter);
  sendList(res, items.map((club) => toClubJSON(club, req.user)), meta);
};

// GET /api/clubs/:id
exports.getClub = async (req, res) => {
  const club = await findClubOr404(req.params.id);
  res.json(toClubJSON(club, req.user));
};

// POST /api/clubs (faqat rahbar)
exports.createClub = async (req, res) => {
  const data = pick(req.body, EDITABLE_FIELDS);
  const club = await Club.create({ ...data, leader: req.user._id });
  await club.populate("leader", "name");
  res.status(201).json(toClubJSON(club, req.user));
};

// PUT/PATCH /api/clubs/:id (faqat o'z to'garagi)
exports.updateClub = async (req, res) => {
  const club = await findClubOr404(req.params.id);
  assertOwner(club.leader, req.user, "Faqat o'zingiz rahbar bo'lgan to'garakni tahrirlay olasiz");

  Object.assign(club, pick(req.body, EDITABLE_FIELDS));
  await club.save();
  res.json(toClubJSON(club, req.user));
};

// DELETE /api/clubs/:id (faqat o'z to'garagi)
// To'garak bilan birga uning tadbirlari va e'lonlari ham o'chiriladi
exports.deleteClub = async (req, res) => {
  const club = await findClubOr404(req.params.id);
  assertOwner(club.leader, req.user, "Faqat o'zingiz rahbar bo'lgan to'garakni o'chira olasiz");

  await Promise.all([
    Event.deleteMany({ club: club._id }),
    Announcement.deleteMany({ club: club._id }),
  ]);
  await club.deleteOne();

  res.json({ message: "To'garak o'chirildi" });
};

// POST /api/clubs/:id/join — a'zo bo'lish
exports.joinClub = async (req, res) => {
  const club = await findClubOr404(req.params.id);
  if (club.members.some((id) => sameId(id, req.user))) {
    throw new AppError(409, "Siz bu to'garakka allaqachon a'zosiz");
  }

  await Club.updateOne({ _id: club._id }, { $addToSet: { members: req.user._id } });
  const updated = await findClubOr404(club._id);
  res.json({ message: "To'garakka a'zo bo'ldingiz", club: toClubJSON(updated, req.user) });
};

// DELETE /api/clubs/:id/join — a'zolikdan chiqish
exports.leaveClub = async (req, res) => {
  const club = await findClubOr404(req.params.id);
  if (!club.members.some((id) => sameId(id, req.user))) {
    throw new AppError(400, "Siz bu to'garak a'zosi emassiz");
  }

  await Club.updateOne({ _id: club._id }, { $pull: { members: req.user._id } });
  const updated = await findClubOr404(club._id);
  res.json({ message: "To'garakdan chiqdingiz", club: toClubJSON(updated, req.user) });
};

// GET /api/clubs/:id/members — a'zolar ro'yxati (faqat to'garak rahbari)
exports.getMembers = async (req, res) => {
  const club = await Club.findById(req.params.id).populate("members", "name email");
  if (!club) throw new AppError(404, "To'garak topilmadi");
  assertOwner(club.leader, req.user, "A'zolar ro'yxatini faqat to'garak rahbari ko'ra oladi");

  res.json(club.members.map((m) => ({ _id: m._id, name: m.name, email: m.email })));
};
