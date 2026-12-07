// Saytdagi formalar bilan bir xil qiymatlar (register.html va dashboard.html)
const ROLES = ["talaba", "rahbar"];
const CATEGORIES = ["IT", "Sport", "Til", "San'at", "Fan"];

// Email faqat kichik harflarda saqlanadi, shuning uchun takrorlanmaslik ishonchli tekshiriladi
const EMAIL_REGEX = /^[^\sA-Z@]+@[^\sA-Z@]+\.[^\sA-Z@]+$/;

// Bazaga faqat bcrypt hash tushadi: ochiq parolni saqlab bo'lmaydi
const BCRYPT_HASH_REGEX = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

const LIMITS = {
  userName: [2, 100],
  email: 254,
  clubName: [2, 100],
  clubDescription: 1000,
  eventTitle: [3, 150],
  eventDescription: 2000,
  location: [2, 200],
  announcementTitle: [3, 150],
  announcementText: [3, 3000],
};

// Tadbir sanasi shu oraliqda bo'lishi kerak (xato kiritilgan yillarni ushlaydi)
const EVENT_DATE_RANGE = [new Date("2020-01-01T00:00:00Z"), new Date("2100-01-01T00:00:00Z")];

module.exports = { ROLES, CATEGORIES, EMAIL_REGEX, BCRYPT_HASH_REGEX, LIMITS, EVENT_DATE_RANGE };
