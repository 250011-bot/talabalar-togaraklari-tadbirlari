// Bazani to'liq tekshiruvchi testlar. Haqiqiy MongoDB shart emas:
// testlar vaqtinchalik (xotirada ishlaydigan) MongoDB ishga tushiradi.
//   npm test
const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server-core");

const registerModels = require("../models");
const { setupDatabase } = require("../scripts/setup");
const { seedDatabase } = require("../scripts/seed");
const { checkDatabase } = require("../scripts/check");
const data = require("../seed-data");

let server;
let models;
let db;

before(async () => {
  server = await MongoMemoryServer.create();
  await mongoose.connect(server.getUri("uniclub_test"));
  models = registerModels(mongoose);
  db = mongoose.connection.db;
  await setupDatabase(mongoose.connection, models);
  await seedDatabase(mongoose.connection, models);
});

after(async () => {
  await mongoose.disconnect();
  if (server) await server.stop();
});

// Har bir test o'zi yaratgan narsani o'zi tozalaydi, shuning uchun seed holati saqlanadi
async function reseed() {
  await seedDatabase(mongoose.connection, models, { force: true });
}

const rejects = (promise, pattern) => assert.rejects(promise, pattern);
const hash = () => bcrypt.hash("parol123", 4);

describe("Demo ma'lumotlar (seed)", () => {
  it("saytdagi demo ma'lumotlar bilan bir xil sonda yoziladi", async () => {
    const { User, Club, Event, Announcement, Membership, Registration } = models;
    assert.equal(await User.countDocuments(), data.leaders.length + data.students.length);
    assert.equal(await User.countDocuments({ role: "rahbar" }), data.leaders.length);
    assert.equal(await Club.countDocuments(), 12);
    assert.equal(await Event.countDocuments(), 10);
    assert.equal(await Announcement.countDocuments(), 6);
    assert.ok((await Membership.countDocuments()) >= data.students.length * 2);
    assert.ok((await Registration.countDocuments()) >= data.students.length);
  });

  it("har bir to'garakning rahbari bor va u 'rahbar' rolida", async () => {
    const clubs = await models.Club.find().populate("leader");
    for (const club of clubs) assert.equal(club.leader.role, "rahbar");
  });

  it("e'lonlarning sanasi saytdagidek saqlanadi (o'zgarib ketmaydi)", async () => {
    const a = await models.Announcement.findOne({ title: "Hackathon uchun ro'yxat ochildi!" });
    assert.equal(a.createdAt.toISOString(), new Date("2026-12-03T09:00:00+05:00").toISOString());
  });

  it("baza bo'sh bo'lmasa, --force'siz hech narsani o'chirmaydi", async () => {
    await rejects(seedDatabase(mongoose.connection, models), /allaqachon ma'lumot bor/);
    assert.equal(await models.Club.countDocuments(), 12);
  });

  it("seed'dan keyin check hech qanday muammo topmaydi", async () => {
    const { issues } = await checkDatabase(mongoose.connection, models);
    assert.deepEqual(issues, []);
  });
});

describe("Sayt kutgan ma'lumot shakli", () => {
  it("tadbirda to'garak nomi bor: event.club.name (events.js)", async () => {
    const events = await models.Event.find().populate("club").sort({ date: 1 });
    const json = JSON.parse(JSON.stringify(events));
    assert.equal(json[0].title, "Hackathon 2026");
    assert.equal(json[0].club.name, "Dasturlash to'garagi");
    assert.ok(json[0]._id);
    assert.equal(json[0].__v, undefined);
  });

  it("e'londa _id, title, text, important, createdAt va club.name bor (announcements.js)", async () => {
    const [a] = JSON.parse(
      JSON.stringify(await models.Announcement.find().populate("club").sort({ createdAt: -1 }).limit(1))
    );
    for (const key of ["_id", "title", "text", "important", "createdAt"]) assert.ok(key in a, key);
    assert.equal(a.club.name, "Dasturlash to'garagi");
  });

  it("foydalanuvchi JSON'ga aylanganda parol chiqmaydi", async () => {
    const user = await models.User.findOne({ email: "talaba@univ.uz" });
    assert.equal(JSON.parse(JSON.stringify(user)).password, undefined);
    assert.ok(user.password, "lekin login uchun parol hash'i o'qiladi");
  });
});

describe("Backend ishlatadigan amallar bilan moslik", () => {
  it("ro'yxatdan o'tish va kirish (authController kabi)", async () => {
    const hashed = await bcrypt.hash("sirli123", 10);
    const created = await models.User.create({
      name: "Yangi Talaba",
      email: "Yangi.Talaba@Univ.uz",
      password: hashed,
      role: undefined,
    });
    assert.equal(created.role, "talaba");
    assert.equal(created.email, "yangi.talaba@univ.uz");

    const found = await models.User.findOne({ email: "yangi.talaba@univ.uz" });
    assert.ok(await bcrypt.compare("sirli123", found.password));
    await models.User.deleteOne({ _id: created._id });
  });

  it("dashboard formalaridan kelgan ma'lumot qabul qilinadi", async () => {
    const club = await models.Club.create({ name: "Mobil dasturlash", category: "IT", description: "" });
    const event = await models.Event.create({
      title: "Flutter workshop",
      club: String(club._id),
      date: "2026-12-30T14:00",
      location: "A-blok",
      description: "",
    });
    const ann = await models.Announcement.create({ title: "Yangi to'garak", text: "Qo'shiling!", important: false });
    assert.ok(ann.createdAt instanceof Date);

    const updated = await models.Event.findByIdAndUpdate(
      event._id,
      { location: "B-blok" },
      { returnDocument: "after", runValidators: true }
    );
    assert.equal(updated.location, "B-blok");

    await models.Club.findByIdAndDelete(club._id);
    await models.Announcement.deleteOne({ _id: ann._id });
  });
});

describe("Mongoose qoidalari (tushunarli o'zbekcha xabarlar)", () => {
  it("ochiq parol saqlanmaydi", async () => {
    await rejects(
      models.User.create({ name: "Hacker", email: "h@univ.uz", password: "parol123" }),
      /Parol ochiq holda saqlanmaydi/
    );
  });

  it("noto'g'ri rol, email va kategoriya qabul qilinmaydi", async () => {
    const password = await hash();
    await rejects(models.User.create({ name: "Ali", email: "x@univ.uz", password, role: "admin" }), /Rol faqat/);
    await rejects(models.User.create({ name: "Ali", email: "bu-email-emas", password }), /Email noto'g'ri/);
    await rejects(models.Club.create({ name: "Boks", category: "Boshqa" }), /Kategoriya faqat/);
  });

  it("mavjud bo'lmagan to'garakka tadbir qo'shib bo'lmaydi", async () => {
    await rejects(
      models.Event.create({
        title: "Arvoh tadbir",
        club: new mongoose.Types.ObjectId(),
        date: new Date(),
        location: "Hech qayer",
      }),
      /Bunday to'garak mavjud emas/
    );
  });

  it("to'garak rahbari faqat 'rahbar' bo'la oladi", async () => {
    const student = await models.User.findOne({ role: "talaba" });
    await rejects(
      models.Club.create({ name: "Yangi klub", category: "Fan", leader: student._id }),
      /faqat 'rahbar' rolidagi/
    );
  });

  it("noto'g'ri sana qabul qilinmaydi", async () => {
    const club = await models.Club.findOne();
    await rejects(
      models.Event.create({ title: "Eski tadbir", club: club._id, date: "1999-01-01", location: "Zal" }),
      /Sana noto'g'ri/
    );
  });
});

describe("Takrorlanmaslik (unique indekslar)", () => {
  it("bir email bilan ikki marta ro'yxatdan o'tib bo'lmaydi (katta harf bilan ham)", async () => {
    await rejects(
      models.User.create({ name: "Nusxa", email: "TALABA@univ.uz", password: await hash() }),
      /E11000/
    );
  });

  it("bir xil nomli ikkita to'garak bo'lmaydi (katta-kichik harf farqsiz)", async () => {
    await rejects(models.Club.create({ name: "SHAXMAT TO'GARAGI", category: "Sport" }), /E11000/);
  });

  it("talaba bitta to'garakka ikki marta a'zo bo'la olmaydi", async () => {
    const m = await models.Membership.findOne();
    await rejects(models.Membership.create({ user: m.user, club: m.club }), /E11000/);
  });

  it("talaba bitta tadbirga ikki marta yozila olmaydi", async () => {
    const r = await models.Registration.findOne();
    await rejects(models.Registration.create({ user: r.user, event: r.event }), /E11000/);
  });
});

describe("MongoDB'ning o'zidagi himoya (backend'ni chetlab o'tganda ham)", () => {
  const raw = (name) => db.collection(name);
  const failsValidation = (promise) => rejects(promise, /Document failed validation/);

  it("ochiq parolli foydalanuvchini to'g'ridan-to'g'ri yozib bo'lmaydi", async () => {
    await failsValidation(
      raw("users").insertOne({ name: "Ali", email: "ali@univ.uz", password: "123456", role: "talaba" })
    );
  });

  it("katta harfli email, noto'g'ri rol va kategoriya o'tmaydi", async () => {
    const password = await hash();
    await failsValidation(raw("users").insertOne({ name: "Ali", email: "Ali@univ.uz", password, role: "talaba" }));
    await failsValidation(raw("users").insertOne({ name: "Ali", email: "ali@univ.uz", password, role: "admin" }));
    await failsValidation(raw("clubs").insertOne({ name: "Boks", category: "Boshqa" }));
  });

  it("to'garaksiz tadbir va sanasiz e'lon o'tmaydi", async () => {
    await failsValidation(raw("events").insertOne({ title: "Tadbir", date: new Date(), location: "Zal" }));
    await failsValidation(raw("announcements").insertOne({ title: "E'lon", text: "Matn", important: true }));
  });

  it("tahrirlashda ham qoidalar ishlaydi", async () => {
    await failsValidation(raw("clubs").updateOne({}, { $set: { category: "Noma'lum" } }));
    await failsValidation(raw("events").updateOne({}, { $unset: { club: "" } }));
  });

  it("backend yozadigan hujjatlarni baza qabul qiladi (umumiy e'lon, qisqa matn va joy)", async () => {
    const now = new Date();
    const club = await models.Club.findOne();
    const announcement = await raw("announcements").insertOne({
      title: "Umumiy e'lon", text: "Ok", important: false, club: null, author: club.leader,
      createdAt: now, updatedAt: now,
    });
    const event = await raw("events").insertOne({
      title: "Tadbir", date: now, location: "A", club: club._id, capacity: null, participants: [],
      createdAt: now, updatedAt: now,
    });
    await raw("announcements").deleteOne({ _id: announcement.insertedId });
    await raw("events").deleteOne({ _id: event.insertedId });
  });

  it("to'garak nomi indeksi backend'dagi bilan bir xil nomda (name_1)", async () => {
    const nameIndex = (await raw("clubs").indexes()).find((i) => i.key.name === 1);
    assert.equal(nameIndex.name, "name_1");
    assert.equal(nameIndex.unique, true);
  });

  it("setup necha marta ishga tushirilsa ham xavfsiz", async () => {
    await setupDatabase(mongoose.connection, models);
    await setupDatabase(mongoose.connection, models);
    assert.equal(await models.Club.countDocuments(), 12);
  });
});

describe("Bog'liq ma'lumotlarni avtomatik tozalash", () => {
  it("to'garak o'chirilsa: tadbirlari, ularga yozilishlar, e'lonlari va a'zoliklari ham o'chadi", async () => {
    const { Club, Event, Announcement, Membership, Registration } = models;
    const club = await Club.findOne({ name: "Dasturlash to'garagi" });
    const eventIds = await Event.distinct("_id", { club: club._id });
    assert.ok(eventIds.length > 0);
    assert.ok((await Registration.countDocuments({ event: { $in: eventIds } })) > 0);

    await Club.findByIdAndDelete(club._id); // backend'dagi deleteClub shunday o'chiradi

    assert.equal(await Event.countDocuments({ club: club._id }), 0);
    assert.equal(await Registration.countDocuments({ event: { $in: eventIds } }), 0);
    assert.equal(await Announcement.countDocuments({ club: club._id }), 0);
    assert.equal(await Membership.countDocuments({ club: club._id }), 0);
    assert.deepEqual((await checkDatabase(mongoose.connection, models)).issues, []);
    await reseed();
  });

  it("deleteMany va doc.deleteOne() bilan o'chirilganda ham tozalanadi", async () => {
    const { Club, Event, Registration } = models;
    await Club.deleteMany({ category: "Sport" });
    const ev = await Event.findOne();
    await ev.deleteOne();
    assert.equal(await Registration.countDocuments({ event: ev._id }), 0);
    assert.deepEqual((await checkDatabase(mongoose.connection, models)).issues, []);
    await reseed();
  });

  it("foydalanuvchi o'chirilsa: a'zolik va yozilishlari o'chadi, rahbarligi olib tashlanadi", async () => {
    const { User, Club, Membership, Registration } = models;
    const leader = await User.findOne({ email: "rahbar@univ.uz" });
    const student = await User.findOne({ email: "talaba@univ.uz" });

    await User.findByIdAndDelete(leader._id);
    await User.deleteOne({ _id: student._id });

    assert.equal(await Club.countDocuments({ leader: leader._id }), 0);
    assert.equal(await Membership.countDocuments({ user: student._id }), 0);
    assert.equal(await Registration.countDocuments({ user: student._id }), 0);
    assert.deepEqual((await checkDatabase(mongoose.connection, models)).issues, []);
    await reseed();
  });
});

describe("check: buzilgan ma'lumotni topadi", () => {
  it("yetim tadbir va hash'siz parolni ko'rsatadi", async () => {
    await db.collection("events").insertOne({
      title: "Yetim tadbir",
      date: new Date(),
      location: "Zal",
      club: new mongoose.Types.ObjectId(),
    });
    await db
      .collection("users")
      .insertOne(
        { name: "Eski", email: "eski@univ.uz", password: "ochiq", role: "talaba" },
        { bypassDocumentValidation: true }
      );

    const { issues } = await checkDatabase(mongoose.connection, models);
    assert.ok(issues.some((i) => i.includes("Mavjud bo'lmagan to'garakka bog'langan tadbirlar: 1")));
    assert.ok(issues.some((i) => i.includes("Paroli hash qilinmagan foydalanuvchilar: 1")));
    assert.ok(issues.some((i) => i.includes('"users": qoidalarga to\'g\'ri kelmaydigan')));
    await reseed();
  });
});
