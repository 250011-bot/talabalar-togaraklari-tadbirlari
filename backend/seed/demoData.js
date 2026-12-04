// ===== Demo ma'lumotlar (frontenddagi demo ro'yxatlar bilan bir xil) =====
// Sanalar Toshkent vaqti (+05:00) bilan yozilgan, shunda server qaysi
// mamlakatda turishidan qat'i nazar vaqt to'g'ri ko'rinadi.

const USERS = [
  { key: "rahbar", name: "Aziz Karimov", email: "demo.rahbar@univ.uz", password: "Rahbar123", role: "rahbar" },
  { key: "talaba1", name: "Madina Yusupova", email: "demo.talaba1@univ.uz", password: "Talaba123", role: "talaba" },
  { key: "talaba2", name: "Jasur Tursunov", email: "demo.talaba2@univ.uz", password: "Talaba123", role: "talaba" },
];

const CLUBS = [
  { name: "Dasturlash to'garagi", category: "IT", description: "Web va mobil ilovalar yaratishni noldan o'rganamiz" },
  { name: "Robototexnika", category: "IT", description: "Arduino yordamida aqlli robotlar yasaymiz" },
  { name: "Kiberxavfsizlik klubi", category: "IT", description: "Tarmoq xavfsizligi va CTF musobaqalariga tayyorgarlik" },
  { name: "Shaxmat to'garagi", category: "Sport", description: "Har payshanba soat 15:00 da mashg'ulot" },
  { name: "Futbol jamoasi", category: "Sport", description: "Universitet chempionatiga tayyorgarlik" },
  { name: "Stol tennisi", category: "Sport", description: "Boshlovchilar va tajribalilar uchun guruhlar" },
  { name: "Ingliz tili klubi", category: "Til", description: "Speaking va debatlar orqali tilni rivojlantiramiz" },
  { name: "Koreys tili to'garagi", category: "Til", description: "Hangul alifbosidan TOPIK imtihonigacha" },
  { name: "Rassomlik studiyasi", category: "San'at", description: "Akvarel, grafika va raqamli rasm chizish" },
  { name: "Teatr studiyasi", category: "San'at", description: "Sahna nutqi, aktyorlik mahorati va spektakllar" },
  { name: "Yosh fiziklar klubi", category: "Fan", description: "Qiziqarli tajribalar va olimpiadalarga tayyorgarlik" },
  { name: "Ekologiya klubi", category: "Fan", description: "Daraxt ekish aksiyalari va tabiatni asrash loyihalari" },
];

// club — to'garak nomi (yuqoridagi ro'yxatdan)
const EVENTS = [
  { title: "Hackathon 2026", club: "Dasturlash to'garagi", date: "2026-12-08T10:00:00+05:00", location: "2-10PC xona", capacity: 40, description: "24 soatlik dasturlash musobaqasi, g'oliblarga sovrinlar" },
  { title: "Speaking Club: Future Tech", club: "Ingliz tili klubi", date: "2026-12-10T16:00:00+05:00", location: "3-05 xona", description: "Texnologiyalar haqida ingliz tilida suhbat" },
  { title: "Shaxmat turniri", club: "Shaxmat to'garagi", date: "2026-12-12T15:00:00+05:00", location: "Aktlar zali", description: "Universitet chempionligi uchun bellashuv" },
  { title: "CTF musobaqasi", club: "Kiberxavfsizlik klubi", date: "2026-12-15T11:00:00+05:00", location: "2-13PC xona", capacity: 30, description: "Jamoaviy kiberxavfsizlik bellashuvi" },
  { title: "Rasm ko'rgazmasi", club: "Rassomlik studiyasi", date: "2026-12-17T14:00:00+05:00", location: "Kutubxona foyesi", description: "Talabalarning qishki ijod namunalari" },
  { title: "Futbol: fakultetlararo final", club: "Futbol jamoasi", date: "2026-12-19T17:00:00+05:00", location: "Universitet stadioni", description: "FIT va Iqtisodiyot fakultetlari o'yini" },
  { title: "Debat kechasi", club: "Ingliz tili klubi", date: "2026-12-20T16:00:00+05:00", location: "3-05 xona", description: "Ingliz tilida qizg'in bahslar" },
  { title: "Robotlar ko'rgazmasi", club: "Robototexnika", date: "2026-12-24T11:00:00+05:00", location: "A-blok foyesi", description: "Talabalar yasagan robotlar namoyishi" },
  { title: "Yangi yil spektakli", club: "Teatr studiyasi", date: "2026-12-28T18:00:00+05:00", location: "Katta zal", capacity: 200, description: "Teatr studiyasining bayramona premyerasi" },
  { title: "Ekologik aksiya", club: "Ekologiya klubi", date: "2027-01-10T09:00:00+05:00", location: "Kampus bog'i", description: "Kampus hududiga 100 ta ko'chat ekamiz" },
];

const ANNOUNCEMENTS = [
  { title: "Hackathon uchun ro'yxat ochildi!", club: "Dasturlash to'garagi", important: true, createdAt: "2026-12-03T09:00:00+05:00", text: "8-dekabrdagi Hackathon 2026 ga jamoalar ro'yxatdan o'tishi mumkin. Jamoa 3–4 kishidan iborat bo'ladi." },
  { title: "Mashg'ulot vaqti o'zgardi", club: "Shaxmat to'garagi", important: false, createdAt: "2026-12-02T14:30:00+05:00", text: "Shu haftadan boshlab mashg'ulotlar payshanba kuni soat 16:00 da bo'ladi." },
  { title: "Yangi a'zolar qabul qilinmoqda", club: "Koreys tili to'garagi", important: false, createdAt: "2026-12-01T10:00:00+05:00", text: "Koreys tilini noldan o'rganmoqchi bo'lganlar uchun yangi guruh ochildi. Joylar soni cheklangan!" },
  { title: "Final o'yinga muxlislar taklif qilinadi", club: "Futbol jamoasi", important: true, createdAt: "2026-11-30T18:00:00+05:00", text: "19-dekabr kuni fakultetlararo final bo'lib o'tadi. Jamoamizni qo'llab-quvvatlashga keling!" },
  { title: "Ko'rgazma uchun ishlar qabul qilinmoqda", club: "Rassomlik studiyasi", important: false, createdAt: "2026-11-28T11:00:00+05:00", text: "Qishki ko'rgazmaga o'z rasmlaringizni 15-dekabrgacha topshiring." },
  { title: "Spektakl uchun kasting", club: "Teatr studiyasi", important: true, createdAt: "2026-11-27T15:00:00+05:00", text: "Yangi yil spektakliga aktyorlar tanlovi 6-dekabr kuni Katta zalda o'tadi." },
];

// Qaysi talaba qaysi to'garaklarga a'zo
const MEMBERSHIPS = {
  talaba1: ["Dasturlash to'garagi", "Kiberxavfsizlik klubi", "Ingliz tili klubi"],
  talaba2: ["Futbol jamoasi", "Shaxmat to'garagi", "Rassomlik studiyasi"],
};

// Qaysi talaba qaysi tadbirlarga yozilgan
const REGISTRATIONS = {
  talaba1: ["Hackathon 2026", "CTF musobaqasi"],
  talaba2: ["Futbol: fakultetlararo final", "Rasm ko'rgazmasi"],
};

module.exports = { USERS, CLUBS, EVENTS, ANNOUNCEMENTS, MEMBERSHIPS, REGISTRATIONS };
