// Bazani demo ma'lumotlar bilan to'ldiradi.
//   npm run seed   — baza bo'sh bo'lsa to'ldiradi, ma'lumot bo'lsa to'xtaydi
//   npm run reset  — HAMMASINI o'chirib, qaytadan to'ldiradi
const bcrypt = require("bcryptjs");
const data = require("../seed-data");
const { setupDatabase } = require("./setup");

async function seedDatabase(connection, models, { force = false, log = () => {} } = {}) {
  const { User, Club, Event, Announcement, Membership, Registration } = models;
  const all = [Registration, Membership, Announcement, Event, Club, User];

  const counts = await Promise.all(all.map((m) => m.estimatedDocumentCount()));
  if (!force && counts.some((n) => n > 0)) {
    throw new Error(
      "Bazada allaqachon ma'lumot bor, hech narsa o'zgartirilmadi.\n" +
        "   Hammasini o'chirib qaytadan to'ldirish uchun: npm run reset"
    );
  }

  await setupDatabase(connection, models);
  for (const model of all) await model.collection.deleteMany({});

  // Bitta hash hamma demo foydalanuvchi uchun (bcrypt sekin, 26 marta hisoblash shart emas)
  const password = await bcrypt.hash(data.DEMO_PASSWORD, 10);

  const leaders = await User.insertMany(
    data.leaders.map(({ name, email }) => ({ name, email, password, role: "rahbar" }))
  );
  const students = await User.insertMany(
    data.students.map(({ name, email }) => ({ name, email, password, role: "talaba" }))
  );

  const leaderOf = {};
  data.leaders.forEach((l, i) => l.clubs.forEach((club) => (leaderOf[club] = leaders[i]._id)));

  const clubs = await Club.insertMany(data.clubs.map((c) => ({ ...c, leader: leaderOf[c.name] })));
  const clubId = Object.fromEntries(clubs.map((c) => [c.name, c._id]));

  const events = await Event.insertMany(
    data.events.map((e) => ({
      ...e,
      date: new Date(e.date),
      club: clubId[e.club],
      createdBy: leaderOf[e.club],
    }))
  );

  await Announcement.insertMany(
    data.announcements.map((a) => ({
      ...a,
      club: clubId[a.club],
      author: leaderOf[a.club],
      createdAt: new Date(a.createdAt),
      updatedAt: new Date(a.createdAt),
    })),
    { timestamps: false }
  );

  // Har bir talaba 2–3 ta to'garakka a'zo va 2 ta tadbirga yozilgan (har safar bir xil natija)
  const memberships = [];
  const registrations = [];
  students.forEach((s, i) => {
    const clubIdx = new Set([i % clubs.length, (i * 5 + 3) % clubs.length]);
    if (i % 3 === 0) clubIdx.add((i * 7 + 1) % clubs.length);
    clubIdx.forEach((c) => memberships.push({ user: s._id, club: clubs[c]._id }));

    const eventIdx = new Set([i % events.length, (i * 3 + 2) % events.length]);
    eventIdx.forEach((e) => registrations.push({ user: s._id, event: events[e]._id }));
  });
  await Membership.insertMany(memberships);
  await Registration.insertMany(registrations);

  const summary = {
    users: leaders.length + students.length,
    clubs: clubs.length,
    events: events.length,
    announcements: data.announcements.length,
    memberships: memberships.length,
    registrations: registrations.length,
  };
  log(summary);
  return summary;
}

module.exports = { seedDatabase };

if (require.main === module) {
  const { connect, runScript } = require("../db");
  runScript(async () => {
    const force = process.argv.includes("--force");
    const { mongoose, models, uri } = await connect();
    console.log(`🔌 Ulandi: ${uri}`);
    if (force) console.log("🧹 --force: eski ma'lumotlar o'chiriladi");

    const s = await seedDatabase(mongoose.connection, models, { force });
    console.log(
      "🌱 Demo ma'lumotlar yozildi:\n" +
        `   👤 foydalanuvchilar: ${s.users} (rahbar: ${data.leaders.length}, talaba: ${data.students.length})\n` +
        `   🏛  to'garaklar:     ${s.clubs}\n` +
        `   📅 tadbirlar:       ${s.events}\n` +
        `   📢 e'lonlar:        ${s.announcements}\n` +
        `   🤝 a'zoliklar:      ${s.memberships}\n` +
        `   🎟  yozilishlar:     ${s.registrations}\n\n` +
        `🔑 Kirish uchun: rahbar@univ.uz yoki talaba@univ.uz, parol: ${data.DEMO_PASSWORD}`
    );
  });
}
