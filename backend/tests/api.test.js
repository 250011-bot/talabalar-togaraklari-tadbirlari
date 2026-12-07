const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { startDb, stopDb, clearDb, api, createUser, auth, futureDate } = require("./helpers");
const Event = require("../models/Event");
const config = require("../config");

before(startDb);
after(stopDb);
beforeEach(clearDb);

async function createClub(token, body = {}) {
  const res = await api()
    .post("/api/clubs")
    .set(auth(token))
    .send({ name: "Dasturlash to'garagi", category: "IT", description: "Web", ...body });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body;
}

async function createEvent(token, clubId, body = {}) {
  const res = await api()
    .post("/api/events")
    .set(auth(token))
    .send({ title: "Hackathon", club: clubId, date: futureDate(), location: "A-blok", ...body });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body;
}

// ---------------------------------------------------------------
describe("Umumiy", () => {
  it("bosh manzil va health ishlaydi", async () => {
    assert.equal((await api().get("/")).status, 200);
    const health = await api().get("/api/health");
    assert.equal(health.status, 200);
    assert.equal(health.body.database, "connected");
  });

  it("noma'lum manzil 404 JSON qaytaradi", async () => {
    const res = await api().get("/api/yoq");
    assert.equal(res.status, 404);
    assert.match(res.body.message, /topilmadi/);
  });

  it("buzuq JSON 400 qaytaradi", async () => {
    const res = await api()
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send("{buzuq");
    assert.equal(res.status, 400);
    assert.match(res.body.message, /JSON/);
  });

  it("noto'g'ri ID 400 qaytaradi", async () => {
    for (const path of ["/api/clubs/123", "/api/events/abc", "/api/announcements/xyz"]) {
      const res = await api().get(path);
      assert.equal(res.status, 400, path);
    }
  });

  it("xavfsizlik sarlavhalari bor", async () => {
    const res = await api().get("/api/clubs");
    assert.equal(res.headers["x-content-type-options"], "nosniff");
    assert.equal(res.headers["x-powered-by"], undefined);
  });

  it("CORS: Live Server va CLIENT_URL ga ruxsat, begona saytga yo'q", async () => {
    const allowed = [
      "http://127.0.0.1:5500",
      "http://localhost:5500",
      "https://uniclub.example.uz",
      "http://172.20.10.2:5500", // telefon hotspot orqali
      "http://192.168.1.5:5500", // Wi-Fi tarmoq
    ];
    for (const origin of allowed) {
      const res = await api().get("/api/clubs").set("Origin", origin);
      assert.equal(res.headers["access-control-allow-origin"], origin, origin);
    }

    for (const origin of ["https://yomon-sayt.com", "http://8.8.8.8:5500", "http://172.32.0.1:5500"]) {
      const res = await api().get("/api/clubs").set("Origin", origin);
      assert.equal(res.headers["access-control-allow-origin"], undefined, origin);
    }

    // Brauzerdan oldindan yuboriladigan OPTIONS (preflight) so'rovi
    const preflight = await api()
      .options("/api/clubs")
      .set("Origin", "http://127.0.0.1:5500")
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "authorization,content-type");
    assert.equal(preflight.status, 204);
    assert.match(preflight.headers["access-control-allow-headers"], /authorization/i);
  });
});

// ---------------------------------------------------------------
describe("Auth", () => {
  it("ro'yxatdan o'tish: token va parolsiz user qaytadi", async () => {
    const res = await api()
      .post("/api/auth/register")
      .send({ name: "Ali Valiyev", email: "Ali@Univ.uz", password: "parol123", role: "rahbar", rahbarCode: "test-rahbar-kodi" });
    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    // Frontend kutgan aniq shakl: { id, name, email, role }
    assert.deepEqual(Object.keys(res.body.user).sort(), ["email", "id", "name", "role"]);
    assert.equal(res.body.user.name, "Ali Valiyev");
    assert.equal(res.body.user.email, "ali@univ.uz");
    assert.equal(res.body.user.role, "rahbar");
  });

  it("rahbar bo'lish uchun to'g'ri RAHBAR_CODE kerak", async () => {
    const body = { name: "Soxta Rahbar", email: "soxta@univ.uz", password: "parol123", role: "rahbar" };

    const noCode = await api().post("/api/auth/register").send(body);
    assert.equal(noCode.status, 403);
    assert.match(noCode.body.message, /Rahbar kodi noto'g'ri/);

    const wrongCode = await api().post("/api/auth/register").send({ ...body, rahbarCode: "xato-kod" });
    assert.equal(wrongCode.status, 403);

    const objectCode = await api().post("/api/auth/register").send({ ...body, rahbarCode: { $ne: "" } });
    assert.equal(objectCode.status, 403);

    // Talabaga kod kerak emas
    const student = await api().post("/api/auth/register").send({ ...body, role: "talaba" });
    assert.equal(student.status, 201);
    assert.equal(student.body.user.role, "talaba");
  });

  it("RAHBAR_CODE sozlanmagan bo'lsa rahbar ro'yxatdan o'tishi yopiq", async () => {
    const saved = config.rahbarCode;
    config.rahbarCode = "";
    try {
      const res = await api()
        .post("/api/auth/register")
        .send({ name: "Ali", email: "ali2@univ.uz", password: "parol123", role: "rahbar", rahbarCode: "" });
      assert.equal(res.status, 403);
      assert.match(res.body.message, /yopiq/);
    } finally {
      config.rahbarCode = saved;
    }
  });

  it("rol ko'rsatilmasa talaba bo'ladi", async () => {
    const res = await api()
      .post("/api/auth/register")
      .send({ name: "Vali", email: "vali@univ.uz", password: "parol123" });
    assert.equal(res.body.user.role, "talaba");
  });

  it("bir xil email ikki marta ro'yxatdan o'tolmaydi", async () => {
    await createUser("talaba", { email: "bir@univ.uz" });
    const res = await api()
      .post("/api/auth/register")
      .send({ name: "Boshqa", email: "BIR@univ.uz", password: "parol123" });
    assert.equal(res.status, 409);
  });

  it("noto'g'ri ma'lumotlar rad etiladi", async () => {
    const cases = [
      [{ name: "Ali", email: "ali@univ.uz", password: "123" }, /6 ta/],
      [{ name: "Ali", email: "email-emas", password: "parol123" }, /Email/],
      [{ name: "Ali", email: "ali@univ.uz", password: "parol123", role: "admin" }, /Rol/],
      [{ email: "ali@univ.uz", password: "parol123" }, /majburiy/],
    ];
    for (const [body, pattern] of cases) {
      const res = await api().post("/api/auth/register").send(body);
      assert.equal(res.status, 400, JSON.stringify(body));
      assert.match(res.body.message, pattern);
    }
  });

  it("kirish: to'g'ri parol bilan ishlaydi, noto'g'risida 401", async () => {
    const { user, password } = await createUser("talaba");
    const ok = await api().post("/api/auth/login").send({ email: user.email.toUpperCase(), password });
    assert.equal(ok.status, 200);
    assert.ok(ok.body.token);
    assert.equal(ok.body.user.password, undefined);

    const wrong = await api().post("/api/auth/login").send({ email: user.email, password: "xato123" });
    assert.equal(wrong.status, 401);
    const unknown = await api().post("/api/auth/login").send({ email: "yoq@univ.uz", password: "parol123" });
    assert.equal(unknown.status, 401);
    assert.equal(wrong.body.message, unknown.body.message);
  });

  it("NoSQL injection urinishi o'tmaydi", async () => {
    await createUser("talaba");
    const res = await api().post("/api/auth/login").send({ email: { $ne: null }, password: { $ne: null } });
    assert.equal(res.status, 400);
  });

  it("/me token bilan ishlaydi, tokensiz va buzuq token bilan 401", async () => {
    const { token, user } = await createUser("talaba");
    const me = await api().get("/api/auth/me").set(auth(token));
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, user.email);

    assert.equal((await api().get("/api/auth/me")).status, 401);
    assert.equal((await api().get("/api/auth/me").set(auth("buzuq.token"))).status, 401);
  });

  it("parolni o'zgartirish", async () => {
    const { token, user, password } = await createUser("talaba");
    const bad = await api()
      .patch("/api/auth/password")
      .set(auth(token))
      .send({ currentPassword: "xato123", newPassword: "yangi123" });
    assert.equal(bad.status, 401);

    const ok = await api()
      .patch("/api/auth/password")
      .set(auth(token))
      .send({ currentPassword: password, newPassword: "yangi123" });
    assert.equal(ok.status, 200);

    const login = await api().post("/api/auth/login").send({ email: user.email, password: "yangi123" });
    assert.equal(login.status, 200);
  });
});

// ---------------------------------------------------------------
describe("To'garaklar", () => {
  it("faqat rahbar to'garak qo'sha oladi", async () => {
    const student = await createUser("talaba");
    const body = { name: "Shaxmat", category: "Sport" };
    assert.equal((await api().post("/api/clubs").send(body)).status, 401);
    assert.equal((await api().post("/api/clubs").set(auth(student.token)).send(body)).status, 403);
  });

  it("rahbar to'garak qo'shadi, frontend kutgan maydonlar qaytadi", async () => {
    const leader = await createUser("rahbar");
    const club = await createClub(leader.token);
    assert.ok(club._id);
    assert.equal(club.category, "IT");
    assert.equal(club.leader.name, leader.user.name);
    assert.equal(club.membersCount, 0);
    assert.equal(club.isLeader, true);
    assert.equal(club.members, undefined);

    const list = await api().get("/api/clubs");
    assert.equal(list.status, 200);
    assert.ok(Array.isArray(list.body));
    assert.equal(list.body[0].name, "Dasturlash to'garagi");
  });

  it("leader va members ni body orqali o'zgartirib bo'lmaydi", async () => {
    const leader = await createUser("rahbar");
    const other = await createUser("rahbar");
    const club = await createClub(leader.token, { leader: other.user.id, members: [other.user.id] });
    assert.equal(club.leader._id, leader.user.id);
    assert.equal(club.membersCount, 0);
  });

  it("noto'g'ri kategoriya va takroriy nom rad etiladi", async () => {
    const leader = await createUser("rahbar");
    await createClub(leader.token);

    const badCat = await api().post("/api/clubs").set(auth(leader.token)).send({ name: "Yangi", category: "Musiqa" });
    assert.equal(badCat.status, 400);
    assert.match(badCat.body.message, /Kategoriya/);

    const dup = await api()
      .post("/api/clubs")
      .set(auth(leader.token))
      .send({ name: "DASTURLASH TO'GARAGI", category: "IT" });
    assert.equal(dup.status, 409);
  });

  it("kategoriya va qidiruv bo'yicha filtr", async () => {
    const leader = await createUser("rahbar");
    await createClub(leader.token, { name: "Robototexnika", category: "IT" });
    await createClub(leader.token, { name: "Futbol jamoasi", category: "Sport" });

    const it1 = await api().get("/api/clubs?category=IT");
    assert.deepEqual(it1.body.map((c) => c.name), ["Robototexnika"]);

    const search = await api().get("/api/clubs?search=futb");
    assert.deepEqual(search.body.map((c) => c.name), ["Futbol jamoasi"]);

    const regex = await api().get("/api/clubs?search=.*");
    assert.equal(regex.body.length, 0);

    assert.equal((await api().get("/api/clubs?category=Musiqa")).status, 400);
  });

  it("topilmagan to'garak 404", async () => {
    const res = await api().get("/api/clubs/64b7f0000000000000000000");
    assert.equal(res.status, 404);
  });

  it("faqat egasi tahrirlaydi va o'chiradi", async () => {
    const owner = await createUser("rahbar");
    const other = await createUser("rahbar");
    const club = await createClub(owner.token);

    const forbidden = await api().put(`/api/clubs/${club._id}`).set(auth(other.token)).send({ name: "Buzildi" });
    assert.equal(forbidden.status, 403);
    assert.equal((await api().delete(`/api/clubs/${club._id}`).set(auth(other.token))).status, 403);

    const ok = await api().put(`/api/clubs/${club._id}`).set(auth(owner.token)).send({ description: "Yangi tavsif" });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.description, "Yangi tavsif");
    assert.equal(ok.body.name, club.name);
  });

  it("o'chirilganda tadbir va e'lonlari ham o'chadi", async () => {
    const owner = await createUser("rahbar");
    const club = await createClub(owner.token);
    await createEvent(owner.token, club._id);
    await api().post("/api/announcements").set(auth(owner.token)).send({ title: "E'lon", text: "Matn", club: club._id });

    const res = await api().delete(`/api/clubs/${club._id}`).set(auth(owner.token));
    assert.equal(res.status, 200);
    assert.equal((await api().get("/api/events")).body.length, 0);
    assert.equal((await api().get("/api/announcements")).body.length, 0);
  });

  it("a'zo bo'lish va chiqish", async () => {
    const owner = await createUser("rahbar");
    const student = await createUser("talaba");
    const club = await createClub(owner.token);

    assert.equal((await api().post(`/api/clubs/${club._id}/join`)).status, 401);

    const join = await api().post(`/api/clubs/${club._id}/join`).set(auth(student.token));
    assert.equal(join.status, 200);
    assert.equal(join.body.club.isMember, true);
    assert.equal(join.body.club.membersCount, 1);

    assert.equal((await api().post(`/api/clubs/${club._id}/join`).set(auth(student.token))).status, 409);

    const list = await api().get("/api/clubs").set(auth(student.token));
    assert.equal(list.body[0].isMember, true);

    const mine = await api().get("/api/clubs?mine=true").set(auth(student.token));
    assert.equal(mine.body.length, 1);

    const members = await api().get(`/api/clubs/${club._id}/members`).set(auth(owner.token));
    assert.equal(members.status, 200);
    assert.equal(members.body[0].email, student.user.email);

    const leave = await api().delete(`/api/clubs/${club._id}/join`).set(auth(student.token));
    assert.equal(leave.status, 200);
    assert.equal(leave.body.club.membersCount, 0);
    assert.equal((await api().delete(`/api/clubs/${club._id}/join`).set(auth(student.token))).status, 400);
  });

  it("eski yoki buzuq token bilan ham ochiq ro'yxat ishlaydi", async () => {
    const res = await api().get("/api/clubs").set(auth("eskirgan.token.qiymati"));
    assert.equal(res.status, 200);
  });
});

// ---------------------------------------------------------------
describe("Tadbirlar", () => {
  it("frontend formasi bilan tadbir qo'shiladi, club.name qaytadi", async () => {
    const owner = await createUser("rahbar");
    const club = await createClub(owner.token);
    const event = await createEvent(owner.token, club._id, { description: "24 soat" });

    assert.equal(event.club.name, club.name);
    assert.equal(event.createdBy.name, owner.user.name);
    assert.equal(event.participantsCount, 0);
    assert.equal(event.participants, undefined);

    const list = await api().get("/api/events");
    assert.equal(list.body[0].club.name, club.name);
  });

  it("noto'g'ri ma'lumotlar rad etiladi", async () => {
    const owner = await createUser("rahbar");
    const club = await createClub(owner.token);
    const base = { title: "Tadbir", club: club._id, date: futureDate(), location: "A-blok" };

    const cases = [
      [{ ...base, club: "" }, 400, /To'garak tanlanishi/],
      [{ ...base, club: "64b7f0000000000000000000" }, 404, /topilmadi/],
      [{ ...base, date: "2020-01-01T10:00" }, 400, /o'tgan/],
      [{ ...base, date: "sana-emas" }, 400, /formatda/],
      [{ ...base, location: undefined }, 400, /joyi/],
      [{ ...base, capacity: 0 }, 400, /kamida 1/],
    ];
    for (const [body, status, pattern] of cases) {
      const res = await api().post("/api/events").set(auth(owner.token)).send(body);
      assert.equal(res.status, status, JSON.stringify(body));
      assert.match(res.body.message, pattern);
    }
  });

  it("boshqa rahbarning to'garagiga tadbir qo'shib bo'lmaydi", async () => {
    const owner = await createUser("rahbar");
    const other = await createUser("rahbar");
    const club = await createClub(owner.token);
    const res = await api()
      .post("/api/events")
      .set(auth(other.token))
      .send({ title: "Begona", club: club._id, date: futureDate(), location: "B" });
    assert.equal(res.status, 403);
  });

  it("sana bo'yicha tartiblanadi va upcoming filtri ishlaydi", async () => {
    const owner = await createUser("rahbar");
    const club = await createClub(owner.token);
    await createEvent(owner.token, club._id, { title: "Keyinroq", date: futureDate(10) });
    await createEvent(owner.token, club._id, { title: "Ertaroq", date: futureDate(2) });
    await Event.create({ title: "O'tgan tadbir", club: club._id, date: new Date("2020-01-01"), location: "X" });

    const all = await api().get("/api/events");
    assert.deepEqual(all.body.map((e) => e.title), ["O'tgan tadbir", "Ertaroq", "Keyinroq"]);

    const upcoming = await api().get("/api/events?upcoming=true");
    assert.deepEqual(upcoming.body.map((e) => e.title), ["Ertaroq", "Keyinroq"]);

    const byClub = await api().get(`/api/events?club=${club._id}`);
    assert.equal(byClub.body.length, 3);
  });

  it("tadbirga yozilish, joy cheklovi va bekor qilish", async () => {
    const owner = await createUser("rahbar");
    const s1 = await createUser("talaba");
    const s2 = await createUser("talaba");
    const club = await createClub(owner.token);
    const event = await createEvent(owner.token, club._id, { capacity: 1 });

    const reg = await api().post(`/api/events/${event._id}/register`).set(auth(s1.token));
    assert.equal(reg.status, 200);
    assert.equal(reg.body.event.isRegistered, true);
    assert.equal(reg.body.event.spotsLeft, 0);

    assert.equal((await api().post(`/api/events/${event._id}/register`).set(auth(s1.token))).status, 409);

    const full = await api().post(`/api/events/${event._id}/register`).set(auth(s2.token));
    assert.equal(full.status, 409);
    assert.match(full.body.message, /joy qolmadi/);

    const participants = await api().get(`/api/events/${event._id}/participants`).set(auth(owner.token));
    assert.deepEqual(participants.body.map((p) => p.email), [s1.user.email]);

    const cancel = await api().delete(`/api/events/${event._id}/register`).set(auth(s1.token));
    assert.equal(cancel.status, 200);
    assert.equal((await api().post(`/api/events/${event._id}/register`).set(auth(s2.token))).status, 200);
  });

  it("bir vaqtda ko'p yozilishda ham joy chegarasi oshmaydi", async () => {
    const owner = await createUser("rahbar");
    const club = await createClub(owner.token);
    const event = await createEvent(owner.token, club._id, { capacity: 3 });
    const students = await Promise.all(Array.from({ length: 8 }, () => createUser("talaba")));

    const results = await Promise.all(
      students.map((s) => api().post(`/api/events/${event._id}/register`).set(auth(s.token)))
    );
    assert.equal(results.filter((r) => r.status === 200).length, 3);
    const saved = await Event.findById(event._id);
    assert.equal(saved.participants.length, 3);
  });

  it("o'tgan tadbirga yozilib bo'lmaydi", async () => {
    const owner = await createUser("rahbar");
    const student = await createUser("talaba");
    const club = await createClub(owner.token);
    const past = await Event.create({ title: "Eski", club: club._id, date: new Date("2020-01-01"), location: "X" });

    const res = await api().post(`/api/events/${past._id}/register`).set(auth(student.token));
    assert.equal(res.status, 400);
  });

  it("faqat egasi tahrirlaydi va o'chiradi", async () => {
    const owner = await createUser("rahbar");
    const other = await createUser("rahbar");
    const club = await createClub(owner.token);
    const event = await createEvent(owner.token, club._id);

    assert.equal((await api().put(`/api/events/${event._id}`).set(auth(other.token)).send({ location: "Z" })).status, 403);
    assert.equal((await api().delete(`/api/events/${event._id}`).set(auth(other.token))).status, 403);

    const ok = await api().put(`/api/events/${event._id}`).set(auth(owner.token)).send({ location: "B-blok" });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.location, "B-blok");
    assert.equal(ok.body.club.name, club.name);

    assert.equal((await api().delete(`/api/events/${event._id}`).set(auth(owner.token))).status, 200);
    assert.equal((await api().get(`/api/events/${event._id}`)).status, 404);
  });
});

// ---------------------------------------------------------------
describe("E'lonlar", () => {
  it("boshqaruv paneli formasi (to'garaksiz) bilan e'lon qo'shiladi", async () => {
    const owner = await createUser("rahbar");
    const res = await api()
      .post("/api/announcements")
      .set(auth(owner.token))
      .send({ title: "Mashg'ulot vaqti o'zgardi", text: "Payshanba 16:00", important: true });
    assert.equal(res.status, 201);
    assert.equal(res.body.important, true);
    assert.equal(res.body.club, null);
    assert.equal(res.body.author.name, owner.user.name);
    assert.ok(res.body.createdAt);
  });

  it("talaba e'lon qo'sha olmaydi", async () => {
    const student = await createUser("talaba");
    const res = await api().post("/api/announcements").set(auth(student.token)).send({ title: "Salom", text: "x" });
    assert.equal(res.status, 403);
  });

  it("yangilari birinchi, important filtri ishlaydi, club.name qaytadi", async () => {
    const owner = await createUser("rahbar");
    const club = await createClub(owner.token);
    const post = (body) => api().post("/api/announcements").set(auth(owner.token)).send(body);
    await post({ title: "Birinchi", text: "1" });
    await post({ title: "Ikkinchi", text: "2", important: true, club: club._id });

    const all = await api().get("/api/announcements");
    assert.deepEqual(all.body.map((a) => a.title), ["Ikkinchi", "Birinchi"]);
    assert.equal(all.body[0].club.name, club.name);

    const important = await api().get("/api/announcements?important=true");
    assert.deepEqual(important.body.map((a) => a.title), ["Ikkinchi"]);

    assert.equal((await api().get("/api/announcements?limit=1")).body.length, 1);
    assert.equal((await api().get("/api/announcements?limit=1000")).status, 400);
  });

  it("boshqaning to'garagiga va boshqaning e'loniga tegib bo'lmaydi", async () => {
    const owner = await createUser("rahbar");
    const other = await createUser("rahbar");
    const club = await createClub(owner.token);

    const foreign = await api()
      .post("/api/announcements")
      .set(auth(other.token))
      .send({ title: "Begona", text: "x", club: club._id });
    assert.equal(foreign.status, 403);

    const mine = await api().post("/api/announcements").set(auth(owner.token)).send({ title: "Meniki", text: "x" });
    const id = mine.body._id;
    assert.equal((await api().put(`/api/announcements/${id}`).set(auth(other.token)).send({ text: "y" })).status, 403);
    assert.equal((await api().delete(`/api/announcements/${id}`).set(auth(other.token))).status, 403);

    const upd = await api().put(`/api/announcements/${id}`).set(auth(owner.token)).send({ important: true });
    assert.equal(upd.body.important, true);
    assert.equal((await api().delete(`/api/announcements/${id}`).set(auth(owner.token))).status, 200);
  });
});

// ---------------------------------------------------------------
describe("Statistika", () => {
  it("sonlarni to'g'ri hisoblaydi", async () => {
    const owner = await createUser("rahbar");
    await createUser("talaba");
    const club = await createClub(owner.token);
    await createEvent(owner.token, club._id, { date: futureDate(2) });
    await createEvent(owner.token, club._id, { date: futureDate(20) });

    const res = await api().get("/api/stats");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      clubs: 1,
      events: 2,
      upcomingWeek: 1,
      pastEvents: 0,
      announcements: 0,
      students: 1,
    });
  });
});

// ---------------------------------------------------------------
describe("Sahifalash (pagination)", () => {
  const { seedDemo } = require("../seed/seed");

  // Frontenddagi dashboard.js dagi toArray() bilan bir xil mantiq
  const toArray = (data, key) => (Array.isArray(data) ? data : data[key] || data.data || []);

  it("page berilmasa avvalgidek oddiy massiv qaytadi", async () => {
    await seedDemo();
    const clubs = await api().get("/api/clubs");
    assert.ok(Array.isArray(clubs.body));
    assert.equal(clubs.body.length, 12);

    const limited = await api().get("/api/clubs?limit=4");
    assert.ok(Array.isArray(limited.body));
    assert.equal(limited.body.length, 4);
  });

  it("page bilan { data, page, limit, total, totalPages } qaytadi", async () => {
    await seedDemo();
    const first = await api().get("/api/clubs?page=1&limit=5");
    assert.equal(first.status, 200);
    assert.equal(first.body.data.length, 5);
    assert.deepEqual(
      { page: first.body.page, limit: first.body.limit, total: first.body.total, totalPages: first.body.totalPages },
      { page: 1, limit: 5, total: 12, totalPages: 3 }
    );

    const last = await api().get("/api/clubs?page=3&limit=5");
    assert.equal(last.body.data.length, 2);

    // Sahifalar takrorlanmaydi
    const second = await api().get("/api/clubs?page=2&limit=5");
    const ids = [...first.body.data, ...second.body.data, ...last.body.data].map((c) => c._id);
    assert.equal(new Set(ids).size, 12);

    const beyond = await api().get("/api/clubs?page=9&limit=5");
    assert.deepEqual(beyond.body.data, []);

    // limit berilmasa — 10 ta
    const defaults = await api().get("/api/clubs?page=1");
    assert.equal(defaults.body.data.length, 10);
    assert.equal(defaults.body.limit, 10);

    // Frontend { data: [...] } ni ham tushunadi
    assert.equal(toArray(first.body, "clubs").length, 5);
  });

  it("filtr bilan total to'g'ri hisoblanadi", async () => {
    await seedDemo();
    const res = await api().get("/api/clubs?category=IT&page=1&limit=2");
    assert.equal(res.body.total, 3);
    assert.equal(res.body.totalPages, 2);
  });

  it("tadbir va e'lonlarda ham ishlaydi", async () => {
    await seedDemo();
    const events = await api().get("/api/events?page=2&limit=4");
    assert.equal(events.body.data.length, 4);
    assert.equal(events.body.total, 10);
    assert.ok(events.body.data[0].club.name);

    const anns = await api().get("/api/announcements?page=1&limit=4&important=true");
    assert.equal(anns.body.total, 3);
    assert.ok(anns.body.data.every((a) => a.important));
  });

  it("noto'g'ri page va limit 400 qaytaradi", async () => {
    for (const q of ["page=0", "page=abc", "page=1.5", "limit=0", "limit=101", "page=1&limit=-3"]) {
      const res = await api().get(`/api/clubs?${q}`);
      assert.equal(res.status, 400, q);
      assert.match(res.body.message, /butun son/);
    }
  });
});
