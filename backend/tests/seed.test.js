const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { spawn } = require("child_process");
const { startDb, stopDb, clearDb, dbUri, api, createUser, auth } = require("./helpers");
const { seedDemo, resetDatabase } = require("../seed/seed");
const demo = require("../seed/demoData");
const User = require("../models/User");
const Club = require("../models/Club");
const Event = require("../models/Event");
const Announcement = require("../models/Announcement");

before(startDb);
after(stopDb);
beforeEach(clearDb);

async function counts() {
  const [users, clubs, events, announcements] = await Promise.all(
    [User, Club, Event, Announcement].map((M) => M.countDocuments())
  );
  return { users, clubs, events, announcements };
}

// seed skriptini alohida jarayonda, vaqtinchalik test bazasi bilan ishga tushiradi
function runSeedCli(args, input = "") {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(__dirname, "..", "seed", "seed.js"), ...args], {
      // MONGO_URI aniq berilgan: .env dagi Atlas manzili ishlatilmaydi (dotenv mavjud qiymatni almashtirmaydi)
      env: { ...process.env, MONGO_URI: dbUri() },
    });
    let output = "";
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));
    child.on("close", (code) => resolve({ code, output }));
    child.stdin.end(input);
  });
}

describe("Seed", () => {
  it("talab qilingan miqdorda demo ma'lumot yaratadi", async () => {
    const result = await seedDemo();
    assert.deepEqual(await counts(), { users: 3, clubs: 12, events: 10, announcements: 6 });
    assert.deepEqual(result.skipped, []);

    // Barcha 5 kategoriya bor
    const categories = await Club.distinct("category");
    assert.deepEqual(categories.sort(), ["Fan", "IT", "San'at", "Sport", "Til"].sort());

    // Tadbirlar 2026-yil dekabr – 2027-yil yanvar oralig'ida
    const events = await Event.find();
    for (const e of events) {
      assert.ok(e.date >= new Date("2026-12-01T00:00:00+05:00") && e.date < new Date("2027-02-01T00:00:00+05:00"), e.title);
    }

    // E'lonlarning bir qismi muhim
    const important = await Announcement.countDocuments({ important: true });
    assert.ok(important > 0 && important < 6);

    // Rollar: 1 rahbar, 2 talaba
    assert.equal(await User.countDocuments({ role: "rahbar" }), 1);
    assert.equal(await User.countDocuments({ role: "talaba" }), 2);
  });

  it("demo akkauntlar bilan kirish mumkin, API javoblari to'g'ri", async () => {
    await seedDemo();
    const [leaderData, studentData] = demo.USERS;

    const leader = await api().post("/api/auth/login").send({ email: leaderData.email, password: leaderData.password });
    assert.equal(leader.status, 200);
    assert.equal(leader.body.user.role, "rahbar");

    const student = await api().post("/api/auth/login").send({ email: studentData.email, password: studentData.password });
    assert.equal(student.status, 200);

    // Talaba a'zo bo'lgan to'garaklar
    const mine = await api().get("/api/clubs?mine=true").set(auth(student.body.token));
    assert.deepEqual(mine.body.map((c) => c.name).sort(), [...demo.MEMBERSHIPS.talaba1].sort());

    // Tadbirlarda club.name, e'lonlarda demo sana
    const events = await api().get("/api/events");
    assert.ok(events.body.every((e) => e.club && e.club.name));
    const anns = await api().get("/api/announcements");
    assert.equal(anns.body[0].title, "Hackathon uchun ro'yxat ochildi!");
    assert.equal(new Date(anns.body[0].createdAt).toISOString(), new Date("2026-12-03T09:00:00+05:00").toISOString());

    // Demo rahbar o'z to'garagini boshqara oladi
    const club = (await api().get("/api/clubs")).body[0];
    const upd = await api().patch(`/api/clubs/${club._id}`).set(auth(leader.body.token)).send({ description: "Yangi" });
    assert.equal(upd.status, 200);
  });

  it("to'garaklar saytda demo ro'yxatidagi tartibda chiqadi", async () => {
    await seedDemo();
    const res = await api().get("/api/clubs");
    assert.deepEqual(res.body.map((c) => c.name), demo.CLUBS.map((c) => c.name));
  });

  it("qayta ishga tushirilsa takror yaratmaydi", async () => {
    await seedDemo();
    await seedDemo();
    assert.deepEqual(await counts(), { users: 3, clubs: 12, events: 10, announcements: 6 });

    const hackathon = await Event.findOne({ title: "Hackathon 2026" });
    assert.equal(hackathon.participants.length, demo.REGISTRATIONS.talaba1.includes("Hackathon 2026") ? 1 : 0);
  });

  it("boshqa foydalanuvchilarning ma'lumotlariga tegmaydi", async () => {
    // Haqiqiy rahbar o'z ma'lumotlarini yaratadi, biri demo nomi bilan bir xil
    const real = await createUser("rahbar");
    const own = await api().post("/api/clubs").set(auth(real.token)).send({ name: "Mening to'garagim", category: "IT" });
    await api().post("/api/clubs").set(auth(real.token)).send({ name: "Shaxmat to'garagi", category: "Sport", description: "Haqiqiy" });
    await api().post("/api/announcements").set(auth(real.token)).send({ title: "Haqiqiy e'lon", text: "Matn" });

    const result = await seedDemo();
    await seedDemo();

    assert.deepEqual(result.skipped, ["Shaxmat to'garagi"]);
    const realChess = await Club.findOne({ name: "Shaxmat to'garagi" });
    assert.equal(String(realChess.leader), real.user.id);
    assert.equal(realChess.description, "Haqiqiy");
    assert.ok(await Club.exists({ _id: own.body._id }));
    assert.ok(await Announcement.exists({ title: "Haqiqiy e'lon" }));
    assert.ok(await User.exists({ email: real.user.email }));

    // 11 demo + 2 haqiqiy to'garak; shaxmat tadbiri o'tkazib yuborildi
    assert.equal(await Club.countDocuments(), 13);
    assert.equal(await Event.countDocuments(), 9);
  });

  it("resetDatabase hammasini tozalaydi", async () => {
    await seedDemo();
    await resetDatabase();
    assert.deepEqual(await counts(), { users: 0, clubs: 0, events: 0, announcements: 0 });
  });
});

describe("Seed CLI (npm run seed)", () => {
  it("oddiy rejimda demo ma'lumotlarni yozadi va akkauntlarni ko'rsatadi", async () => {
    const { code, output } = await runSeedCli([]);
    assert.equal(code, 0, output);
    assert.match(output, /Tayyor: 3 foydalanuvchi, 12 to'garak, 10 tadbir, 6 e'lon/);
    assert.match(output, /demo\.rahbar@univ\.uz/);
    assert.doesNotMatch(output, /mongodb:\/\//); // ulanish manzili ekranga chiqmaydi
  });

  it("--reset ogohlantiradi va 'ha' yozilmasa hech narsa o'chirmaydi", async () => {
    const real = await createUser("talaba");
    const { code, output } = await runSeedCli(["--reset"], "yo'q\n");
    assert.equal(code, 0, output);
    assert.match(output, /DIQQAT!/);
    assert.match(output, /1 foydalanuvchi/);
    assert.match(output, /Bekor qilindi/);
    assert.ok(await User.exists({ email: real.user.email }));
    assert.equal(await Club.countDocuments(), 0);
  });

  it("--reset va 'ha' bilan bazani tozalab, demo yozadi", async () => {
    const real = await createUser("talaba");
    const { code, output } = await runSeedCli(["--reset"], "ha\n");
    assert.equal(code, 0, output);
    assert.match(output, /Baza tozalandi/);
    assert.equal(await User.exists({ email: real.user.email }), null);
    assert.deepEqual(await counts(), { users: 3, clubs: 12, events: 10, announcements: 6 });
  });
});
