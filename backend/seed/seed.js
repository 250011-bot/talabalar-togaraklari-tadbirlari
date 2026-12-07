// ===== Demo ma'lumotlarni bazaga yozish (seed) =====
//
//   npm run seed                    — demo ma'lumotlarni yaratadi yoki yangilaydi
//   npm run seed -- --reset         — DIQQAT: bazani TO'LIQ tozalaydi, keyin demo yozadi
//   npm run seed -- --reset --yes   — so'ramasdan tozalaydi (faqat ishonchingiz komil bo'lsa)
//
// Oddiy rejimda skript hech narsani o'chirmaydi va faqat o'zining demo ma'lumotlariga tegadi:
//  - demo foydalanuvchilar email orqali topiladi;
//  - to'garak, tadbir va e'lonlar demo rahbarga tegishli ekani orqali topiladi.
// Boshqa foydalanuvchilar yaratgan ma'lumotlar o'zgarmaydi.

const path = require("path");
const readline = require("readline");
const mongoose = require("mongoose");
const User = require("../models/User");
const Club = require("../models/Club");
const Event = require("../models/Event");
const Announcement = require("../models/Announcement");
const demo = require("./demoData");

const MODELS = [User, Club, Event, Announcement];

// Hujjat topilsa — yangilaydi, topilmasa — yaratadi.
// save() ishlatilgani uchun model validatsiyasi va parol xeshlash ham ishlaydi.
async function upsert(Model, filter, data) {
  const doc = (await Model.findOne(filter)) || new Model(filter);
  Object.assign(doc, data);
  await doc.save();
  return doc;
}

async function seedDemo() {
  // 1. Foydalanuvchilar
  const users = {};
  for (const u of demo.USERS) {
    users[u.key] = await upsert(User, { email: u.email }, { name: u.name, role: u.role, password: u.password });
  }
  const leader = users.rahbar;

  // 2. To'garaklar (hammasining rahbari — demo rahbar).
  // Saytda eng yangi to'garak birinchi chiqadi, shuning uchun teskari tartibda yaratiladi:
  // ro'yxatdagi birinchi to'garak saytda ham birinchi ko'rinadi.
  const clubs = {};
  const skipped = [];
  for (const c of [...demo.CLUBS].reverse()) {
    try {
      clubs[c.name] = await upsert(
        Club,
        { name: c.name, leader: leader._id },
        { category: c.category, description: c.description }
      );
    } catch (err) {
      // Shu nomli to'garakni boshqa rahbar yaratgan — unga tegmaymiz
      if (err.code === 11000) {
        skipped.unshift(c.name); // ro'yxatdagi tartibda qolsin
        continue;
      }
      throw err;
    }
  }

  // 3. Tadbirlar
  let eventCount = 0;
  for (const e of demo.EVENTS) {
    const club = clubs[e.club];
    if (!club) continue; // to'garagi o'tkazib yuborilgan bo'lsa
    await upsert(
      Event,
      { title: e.title, createdBy: leader._id },
      {
        club: club._id,
        date: new Date(e.date),
        location: e.location,
        description: e.description,
        capacity: e.capacity || null,
      }
    );
    eventCount += 1;
  }

  // 4. E'lonlar (createdAt — demo sanasi, faqat birinchi yaratilganda yoziladi)
  for (const a of demo.ANNOUNCEMENTS) {
    const club = clubs[a.club];
    await upsert(
      Announcement,
      { title: a.title, author: leader._id },
      {
        text: a.text,
        important: a.important,
        club: club ? club._id : null,
        createdAt: new Date(a.createdAt),
      }
    );
  }

  // 5. A'zoliklar va tadbirga yozilishlar ($addToSet — takror qo'shilmaydi)
  for (const [userKey, clubNames] of Object.entries(demo.MEMBERSHIPS)) {
    for (const name of clubNames) {
      if (!clubs[name]) continue;
      await Club.updateOne({ _id: clubs[name]._id }, { $addToSet: { members: users[userKey]._id } });
    }
  }
  for (const [userKey, titles] of Object.entries(demo.REGISTRATIONS)) {
    for (const title of titles) {
      await Event.updateOne(
        { title, createdBy: leader._id },
        { $addToSet: { participants: users[userKey]._id } }
      );
    }
  }

  return {
    users: demo.USERS.length,
    clubs: Object.keys(clubs).length,
    events: eventCount,
    announcements: demo.ANNOUNCEMENTS.length,
    skipped,
  };
}

// Bazadagi BARCHA foydalanuvchi, to'garak, tadbir va e'lonlarni o'chiradi
async function resetDatabase() {
  await Promise.all(MODELS.map((Model) => Model.deleteMany({})));
}

async function countAll() {
  const [users, clubs, events, announcements] = await Promise.all(MODELS.map((M) => M.countDocuments()));
  return { users, clubs, events, announcements };
}

// Terminalda "ha" deb yozilsagina true qaytaradi
function confirm(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    let answered = false;
    rl.question(question, (answer) => {
      answered = true;
      rl.close();
      resolve(answer.trim().toLowerCase() === "ha");
    });
    rl.on("close", () => {
      if (!answered) resolve(false); // kiritish yopilsa — bekor qilinadi
    });
  });
}

async function main() {
  require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });
  const args = process.argv.slice(2);
  const reset = args.includes("--reset");
  const yes = args.includes("--yes");

  if (!process.env.MONGO_URI) {
    console.error(".env faylda MONGO_URI yo'q (.env.example ga qarang)");
    process.exitCode = 1;
    return;
  }

  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  await Promise.all(MODELS.map((Model) => Model.init())); // unique indekslar tayyor bo'lsin
  const dbName = mongoose.connection.name;
  console.log(`"${dbName}" bazasiga ulandi`);

  try {
    if (reset) {
      const c = await countAll();
      console.warn(
        `\nDIQQAT! "${dbName}" bazasidagi BARCHA ma'lumotlar o'chiriladi:\n` +
          `  ${c.users} foydalanuvchi, ${c.clubs} to'garak, ${c.events} tadbir, ${c.announcements} e'lon.\n` +
          "  Bu amalni ortga qaytarib bo'lmaydi.\n"
      );
      if (!yes && !(await confirm("Davom etish uchun 'ha' deb yozing: "))) {
        console.log("Bekor qilindi. Hech narsa o'chirilmadi.");
        return;
      }
      await resetDatabase();
      console.log("Baza tozalandi.");
    }

    const result = await seedDemo();
    console.log(
      `Tayyor: ${result.users} foydalanuvchi, ${result.clubs} to'garak, ` +
        `${result.events} tadbir, ${result.announcements} e'lon.`
    );
    if (result.skipped.length) {
      console.warn(`Bu nomdagi to'garaklar boshqa rahbarda bor, o'tkazib yuborildi: ${result.skipped.join(", ")}`);
    }
    console.log("\nDemo akkauntlar:");
    for (const u of demo.USERS) console.log(`  ${u.role.padEnd(7)} ${u.email}  /  ${u.password}`);
  } finally {
    await mongoose.disconnect();
  }
}

// Fayl to'g'ridan-to'g'ri ishga tushirilsa (npm run seed)
if (require.main === module) {
  main().catch(async (err) => {
    console.error("Seed xatosi:", err.message);
    await mongoose.disconnect();
    process.exit(1);
  });
}

module.exports = { seedDemo, resetDatabase };
