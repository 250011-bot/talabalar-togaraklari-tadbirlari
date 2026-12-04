// ===== Umumiy statistika (bosh sahifa va boshqaruv paneli uchun) =====
const Club = require("../models/Club");
const Event = require("../models/Event");
const Announcement = require("../models/Announcement");
const User = require("../models/User");

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// GET /api/stats
exports.getStats = async (req, res) => {
  const now = new Date();
  const weekLater = new Date(now.getTime() + WEEK_MS);

  const [clubs, events, upcomingWeek, pastEvents, announcements, students] = await Promise.all([
    Club.countDocuments(),
    Event.countDocuments(),
    Event.countDocuments({ date: { $gte: now, $lte: weekLater } }),
    Event.countDocuments({ date: { $lt: now } }),
    Announcement.countDocuments(),
    User.countDocuments({ role: "talaba" }),
  ]);

  res.json({ clubs, events, upcomingWeek, pastEvents, announcements, students });
};
