// Demo ma'lumotlar. To'garaklar, tadbirlar va e'lonlar saytdagi demo ma'lumotlar
// bilan bir xil (frontend/js/clubs.js, events.js, announcements.js), shuning uchun
// baza ulanganda sayt xuddi hozirgidek ko'rinadi, faqat endi ma'lumot haqiqiy bazadan keladi.
// Vaqtlar Toshkent vaqtida (+05:00).

// Barcha demo foydalanuvchilar paroli
const DEMO_PASSWORD = "parol123";

// Har bir rahbar 2 ta to'garakni boshqaradi
const leaders = [
  { name: "Dilshod Karimov", email: "rahbar@univ.uz", clubs: ["Dasturlash to'garagi", "Kiberxavfsizlik klubi"] },
  { name: "Nodira Yusupova", email: "nodira.yusupova@univ.uz", clubs: ["Robototexnika", "Yosh fiziklar klubi"] },
  { name: "Jasur Toshmatov", email: "jasur.toshmatov@univ.uz", clubs: ["Shaxmat to'garagi", "Stol tennisi"] },
  { name: "Sardor Rahimov", email: "sardor.rahimov@univ.uz", clubs: ["Futbol jamoasi", "Ekologiya klubi"] },
  { name: "Malika Ismoilova", email: "malika.ismoilova@univ.uz", clubs: ["Ingliz tili klubi", "Koreys tili to'garagi"] },
  { name: "Kamola Nazarova", email: "kamola.nazarova@univ.uz", clubs: ["Rassomlik studiyasi", "Teatr studiyasi"] },
];

const students = [
  { name: "Ali Valiyev", email: "talaba@univ.uz" },
  { name: "Aziza Rustamova", email: "aziza.rustamova@univ.uz" },
  { name: "Bekzod Aliyev", email: "bekzod.aliyev@univ.uz" },
  { name: "Dildora Saidova", email: "dildora.saidova@univ.uz" },
  { name: "Eldor Mirzayev", email: "eldor.mirzayev@univ.uz" },
  { name: "Feruza Qodirova", email: "feruza.qodirova@univ.uz" },
  { name: "G'ayrat Usmonov", email: "gayrat.usmonov@univ.uz" },
  { name: "Hilola Ergasheva", email: "hilola.ergasheva@univ.uz" },
  { name: "Islom Normatov", email: "islom.normatov@univ.uz" },
  { name: "Javohir Sobirov", email: "javohir.sobirov@univ.uz" },
  { name: "Kamron Tursunov", email: "kamron.tursunov@univ.uz" },
  { name: "Laylo Abdullayeva", email: "laylo.abdullayeva@univ.uz" },
  { name: "Mirjalol Hakimov", email: "mirjalol.hakimov@univ.uz" },
  { name: "Nilufar Xolmatova", email: "nilufar.xolmatova@univ.uz" },
  { name: "Otabek Jo'rayev", email: "otabek.jorayev@univ.uz" },
  { name: "Parizoda Olimova", email: "parizoda.olimova@univ.uz" },
  { name: "Rustam Sultonov", email: "rustam.sultonov@univ.uz" },
  { name: "Sevara Hamidova", email: "sevara.hamidova@univ.uz" },
  { name: "Temur Ahmedov", email: "temur.ahmedov@univ.uz" },
  { name: "Umida Karimova", email: "umida.karimova@univ.uz" },
];

const clubs = [
  { name: "Dasturlash to'garagi", description: "Web va mobil ilovalar yaratishni noldan o'rganamiz", category: "IT" },
  { name: "Robototexnika", description: "Arduino yordamida aqlli robotlar yasaymiz", category: "IT" },
  { name: "Kiberxavfsizlik klubi", description: "Tarmoq xavfsizligi va CTF musobaqalariga tayyorgarlik", category: "IT" },
  { name: "Shaxmat to'garagi", description: "Har payshanba soat 15:00 da mashg'ulot", category: "Sport" },
  { name: "Futbol jamoasi", description: "Universitet chempionatiga tayyorgarlik", category: "Sport" },
  { name: "Stol tennisi", description: "Boshlovchilar va tajribalilar uchun guruhlar", category: "Sport" },
  { name: "Ingliz tili klubi", description: "Speaking va debatlar orqali tilni rivojlantiramiz", category: "Til" },
  { name: "Koreys tili to'garagi", description: "Hangul alifbosidan TOPIK imtihonigacha", category: "Til" },
  { name: "Rassomlik studiyasi", description: "Akvarel, grafika va raqamli rasm chizish", category: "San'at" },
  { name: "Teatr studiyasi", description: "Sahna nutqi, aktyorlik mahorati va spektakllar", category: "San'at" },
  { name: "Yosh fiziklar klubi", description: "Qiziqarli tajribalar va olimpiadalarga tayyorgarlik", category: "Fan" },
  { name: "Ekologiya klubi", description: "Daraxt ekish aksiyalari va tabiatni asrash loyihalari", category: "Fan" },
];

const events = [
  { title: "Hackathon 2026", description: "24 soatlik dasturlash musobaqasi, g'oliblarga sovrinlar", date: "2026-12-08T10:00:00+05:00", location: "2-10PC xona", club: "Dasturlash to'garagi" },
  { title: "Speaking Club: Future Tech", description: "Texnologiyalar haqida ingliz tilida suhbat", date: "2026-12-10T16:00:00+05:00", location: "3-05 xona", club: "Ingliz tili klubi" },
  { title: "Shaxmat turniri", description: "Universitet chempionligi uchun bellashuv", date: "2026-12-12T15:00:00+05:00", location: "Aktlar zali", club: "Shaxmat to'garagi" },
  { title: "CTF musobaqasi", description: "Jamoaviy kiberxavfsizlik bellashuvi", date: "2026-12-15T11:00:00+05:00", location: "2-13PC xona", club: "Kiberxavfsizlik klubi" },
  { title: "Rasm ko'rgazmasi", description: "Talabalarning qishki ijod namunalari", date: "2026-12-17T14:00:00+05:00", location: "Kutubxona foyesi", club: "Rassomlik studiyasi" },
  { title: "Futbol: fakultetlararo final", description: "FIT va Iqtisodiyot fakultetlari o'yini", date: "2026-12-19T17:00:00+05:00", location: "Universitet stadioni", club: "Futbol jamoasi" },
  { title: "Debat kechasi", description: "Ingliz tilida qizg'in bahslar", date: "2026-12-20T16:00:00+05:00", location: "3-05 xona", club: "Ingliz tili klubi" },
  { title: "Robotlar ko'rgazmasi", description: "Talabalar yasagan robotlar namoyishi", date: "2026-12-24T11:00:00+05:00", location: "A-blok foyesi", club: "Robototexnika" },
  { title: "Yangi yil spektakli", description: "Teatr studiyasining bayramona premyerasi", date: "2026-12-28T18:00:00+05:00", location: "Katta zal", club: "Teatr studiyasi" },
  { title: "Ekologik aksiya", description: "Kampus hududiga 100 ta ko'chat ekamiz", date: "2027-01-10T09:00:00+05:00", location: "Kampus bog'i", club: "Ekologiya klubi" },
];

const announcements = [
  { title: "Hackathon uchun ro'yxat ochildi!", text: "8-dekabrdagi Hackathon 2026 ga jamoalar ro'yxatdan o'tishi mumkin. Jamoa 3–4 kishidan iborat bo'ladi.", club: "Dasturlash to'garagi", important: true, createdAt: "2026-12-03T09:00:00+05:00" },
  { title: "Mashg'ulot vaqti o'zgardi", text: "Shu haftadan boshlab mashg'ulotlar payshanba kuni soat 16:00 da bo'ladi.", club: "Shaxmat to'garagi", important: false, createdAt: "2026-12-02T14:30:00+05:00" },
  { title: "Yangi a'zolar qabul qilinmoqda", text: "Koreys tilini noldan o'rganmoqchi bo'lganlar uchun yangi guruh ochildi. Joylar soni cheklangan!", club: "Koreys tili to'garagi", important: false, createdAt: "2026-12-01T10:00:00+05:00" },
  { title: "Final o'yinga muxlislar taklif qilinadi", text: "19-dekabr kuni fakultetlararo final bo'lib o'tadi. Jamoamizni qo'llab-quvvatlashga keling!", club: "Futbol jamoasi", important: true, createdAt: "2026-11-30T18:00:00+05:00" },
  { title: "Ko'rgazma uchun ishlar qabul qilinmoqda", text: "Qishki ko'rgazmaga o'z rasmlaringizni 15-dekabrgacha topshiring.", club: "Rassomlik studiyasi", important: false, createdAt: "2026-11-28T11:00:00+05:00" },
  { title: "Spektakl uchun kasting", text: "Yangi yil spektakliga aktyorlar tanlovi 6-dekabr kuni Katta zalda o'tadi.", club: "Teatr studiyasi", important: true, createdAt: "2026-11-27T15:00:00+05:00" },
];

module.exports = { DEMO_PASSWORD, leaders, students, clubs, events, announcements };
