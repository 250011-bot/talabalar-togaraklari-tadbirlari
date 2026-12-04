// ===== E'lonlar =====
const Announcement = require("../models/Announcement");
const AppError = require("../utils/AppError");
const { pick, isObjectId, assertOwner, parseBoolean } = require("../utils/helpers");
const { getOwnedClub } = require("../utils/clubAccess");

const EDITABLE_FIELDS = ["title", "text", "important", "club"];

function populateAnnouncement(query) {
  return query.populate("club", "name category").populate("author", "name");
}

async function findAnnouncementOr404(id) {
  const announcement = await populateAnnouncement(Announcement.findById(id));
  if (!announcement) throw new AppError(404, "E'lon topilmadi");
  return announcement;
}

// To'garak ixtiyoriy: bo'sh bo'lsa umumiy e'lon hisoblanadi
async function normalizeClub(data, user) {
  if (data.club === undefined) return;
  if (data.club === "" || data.club === null) {
    data.club = null;
    return;
  }
  await getOwnedClub(data.club, user, "e'lon joylay olasiz");
}

// GET /api/announcements?important=true&club=<id>&limit=10
exports.getAnnouncements = async (req, res) => {
  const { important, club, limit } = req.query;
  const filter = {};

  if (parseBoolean(important) !== undefined) filter.important = parseBoolean(important);

  if (club !== undefined) {
    if (!isObjectId(club)) throw new AppError(400, "To'garak ID si noto'g'ri");
    filter.club = club;
  }

  let query = Announcement.find(filter).sort({ createdAt: -1, _id: -1 });
  if (limit !== undefined) {
    const n = Number(limit);
    if (!Number.isInteger(n) || n < 1 || n > 100) {
      throw new AppError(400, "limit 1 dan 100 gacha butun son bo'lishi kerak");
    }
    query = query.limit(n);
  }

  res.json(await populateAnnouncement(query));
};

// GET /api/announcements/:id
exports.getAnnouncement = async (req, res) => {
  res.json(await findAnnouncementOr404(req.params.id));
};

// POST /api/announcements (faqat rahbar)
exports.createAnnouncement = async (req, res) => {
  const data = pick(req.body, EDITABLE_FIELDS);
  await normalizeClub(data, req.user);

  const announcement = await Announcement.create({ ...data, author: req.user._id });
  res.status(201).json(await findAnnouncementOr404(announcement._id));
};

// PUT/PATCH /api/announcements/:id (faqat muallif)
exports.updateAnnouncement = async (req, res) => {
  const announcement = await Announcement.findById(req.params.id);
  if (!announcement) throw new AppError(404, "E'lon topilmadi");
  assertOwner(announcement.author, req.user, "Faqat o'zingiz joylagan e'lonni tahrirlay olasiz");

  const data = pick(req.body, EDITABLE_FIELDS);
  await normalizeClub(data, req.user);

  Object.assign(announcement, data);
  await announcement.save();
  res.json(await findAnnouncementOr404(announcement._id));
};

// DELETE /api/announcements/:id (faqat muallif)
exports.deleteAnnouncement = async (req, res) => {
  const announcement = await Announcement.findById(req.params.id);
  if (!announcement) throw new AppError(404, "E'lon topilmadi");
  assertOwner(announcement.author, req.user, "Faqat o'zingiz joylagan e'lonni o'chira olasiz");

  await announcement.deleteOne();
  res.json({ message: "E'lon o'chirildi" });
};
