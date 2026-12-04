// ===== Tadbirlar =====
const Event = require("../models/Event");
const Club = require("../models/Club");
const AppError = require("../utils/AppError");
const { pick, isObjectId, parseBoolean, parseDate } = require("../utils/helpers");
const { getOwnedClub } = require("../utils/clubAccess");
const { paginate, sendList } = require("../utils/pagination");

const EDITABLE_FIELDS = ["title", "description", "date", "location", "club", "capacity"];

function sameId(a, b) {
  return Boolean(a) && Boolean(b) && String(a._id || a) === String(b._id || b);
}

function toEventJSON(event, user) {
  const json = event.toJSON();
  json.isRegistered = Boolean(user) && event.participants.some((id) => sameId(id, user));
  return json;
}

function populateEvent(query) {
  return query.populate("club", "name category").populate("createdBy", "name");
}

async function findEventOr404(id) {
  const event = await populateEvent(Event.findById(id));
  if (!event) throw new AppError(404, "Tadbir topilmadi");
  return event;
}

// Tadbirni yaratgan rahbar yoki to'garak rahbari boshqara oladi
async function assertCanManage(event, user, message) {
  const club = await Club.findById(event.club._id || event.club).select("leader");
  const owners = [event.createdBy, club && club.leader].filter(Boolean);
  if (owners.length && !owners.some((owner) => sameId(owner, user))) {
    throw new AppError(403, message);
  }
}

// Yangi sana o'tgan vaqt bo'lmasligi kerak
function checkFutureDate(value) {
  const date = parseDate(value, "Tadbir sanasi");
  if (date.getTime() < Date.now()) {
    throw new AppError(400, "Tadbir sanasi o'tgan vaqt bo'lishi mumkin emas");
  }
  return date;
}

// "" yoki null kelsa — joylar cheklanmagan
function normalizeCapacity(data) {
  if (data.capacity === "" || data.capacity === null) data.capacity = null;
}

// GET /api/events?club=<id>&upcoming=true&from=2026-12-01&to=2026-12-31&page=1&limit=10
exports.getEvents = async (req, res) => {
  const { club, upcoming, from, to } = req.query;
  const filter = {};

  if (club !== undefined) {
    if (!isObjectId(club)) throw new AppError(400, "To'garak ID si noto'g'ri");
    filter.club = club;
  }

  const date = {};
  if (from !== undefined) date.$gte = parseDate(from, "from");
  if (to !== undefined) date.$lte = parseDate(to, "to");
  if (parseBoolean(upcoming)) {
    const now = new Date();
    date.$gte = date.$gte && date.$gte > now ? date.$gte : now;
  }
  if (Object.keys(date).length) filter.date = date;

  const query = populateEvent(Event.find(filter).sort({ date: 1, _id: 1 }));
  const { items, meta } = await paginate(req, query, Event, filter);
  sendList(res, items.map((event) => toEventJSON(event, req.user)), meta);
};

// GET /api/events/:id
exports.getEvent = async (req, res) => {
  const event = await findEventOr404(req.params.id);
  res.json(toEventJSON(event, req.user));
};

// POST /api/events (faqat rahbar, faqat o'z to'garagiga)
exports.createEvent = async (req, res) => {
  const data = pick(req.body, EDITABLE_FIELDS);
  normalizeCapacity(data);

  await getOwnedClub(data.club, req.user, "tadbir qo'sha olasiz");
  if (data.date !== undefined) data.date = checkFutureDate(data.date);

  const event = await Event.create({ ...data, createdBy: req.user._id });
  await event.populate([
    { path: "club", select: "name category" },
    { path: "createdBy", select: "name" },
  ]);
  res.status(201).json(toEventJSON(event, req.user));
};

// PUT/PATCH /api/events/:id
exports.updateEvent = async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new AppError(404, "Tadbir topilmadi");
  await assertCanManage(event, req.user, "Faqat o'zingiz qo'shgan tadbirni tahrirlay olasiz");

  const data = pick(req.body, EDITABLE_FIELDS);
  normalizeCapacity(data);

  if (data.club !== undefined && !sameId(data.club, event.club)) {
    await getOwnedClub(data.club, req.user, "tadbirni o'tkaza olasiz");
  }
  if (data.date !== undefined) data.date = checkFutureDate(data.date);
  if (data.capacity && Number(data.capacity) < event.participants.length) {
    throw new AppError(400, `Joylar soni ro'yxatdan o'tganlar sonidan (${event.participants.length}) kam bo'lishi mumkin emas`);
  }

  Object.assign(event, data);
  await event.save();

  const updated = await findEventOr404(event._id);
  res.json(toEventJSON(updated, req.user));
};

// DELETE /api/events/:id
exports.deleteEvent = async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new AppError(404, "Tadbir topilmadi");
  await assertCanManage(event, req.user, "Faqat o'zingiz qo'shgan tadbirni o'chira olasiz");

  await event.deleteOne();
  res.json({ message: "Tadbir o'chirildi" });
};

// POST /api/events/:id/register — tadbirga yozilish
exports.registerForEvent = async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new AppError(404, "Tadbir topilmadi");

  if (event.date.getTime() < Date.now()) {
    throw new AppError(400, "Bu tadbir allaqachon bo'lib o'tgan");
  }
  if (event.participants.some((id) => sameId(id, req.user))) {
    throw new AppError(409, "Siz bu tadbirga allaqachon ro'yxatdan o'tgansiz");
  }

  // Joy borligini tekshirish va yozish bitta amalda bajariladi:
  // bir vaqtda ko'p odam yozilsa ham chegara oshib ketmaydi
  const filter = { _id: event._id, participants: { $ne: req.user._id } };
  if (event.capacity) {
    filter.$expr = { $lt: [{ $size: { $ifNull: ["$participants", []] } }, "$capacity"] };
  }
  const result = await Event.updateOne(filter, { $addToSet: { participants: req.user._id } });
  if (result.modifiedCount === 0) {
    throw new AppError(409, "Afsuski, bo'sh joy qolmadi");
  }

  const updated = await findEventOr404(event._id);
  res.json({ message: "Tadbirga muvaffaqiyatli yozildingiz", event: toEventJSON(updated, req.user) });
};

// DELETE /api/events/:id/register — yozilishni bekor qilish
exports.unregisterFromEvent = async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new AppError(404, "Tadbir topilmadi");

  if (!event.participants.some((id) => sameId(id, req.user))) {
    throw new AppError(400, "Siz bu tadbirga ro'yxatdan o'tmagansiz");
  }

  await Event.updateOne({ _id: event._id }, { $pull: { participants: req.user._id } });
  const updated = await findEventOr404(event._id);
  res.json({ message: "Ro'yxatdan chiqdingiz", event: toEventJSON(updated, req.user) });
};

// GET /api/events/:id/participants — ishtirokchilar (faqat tadbir egasi)
exports.getParticipants = async (req, res) => {
  const event = await Event.findById(req.params.id).populate("participants", "name email");
  if (!event) throw new AppError(404, "Tadbir topilmadi");
  await assertCanManage(event, req.user, "Ishtirokchilar ro'yxatini faqat tadbir egasi ko'ra oladi");

  res.json(event.participants.map((p) => ({ _id: p._id, name: p.name, email: p.email })));
};
