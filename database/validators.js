// MongoDB'ning o'zida turadigan himoya ($jsonSchema validatorlari).
// Ma'lumot qayerdan kelmasin (backend, Compass, mongosh, boshqa skript) —
// shu qoidalarga to'g'ri kelmasa, baza uni qabul qilmaydi.

const {
  ROLES,
  CATEGORIES,
  EMAIL_REGEX,
  BCRYPT_HASH_REGEX,
  LIMITS,
} = require("./models/constants");

const str = (min, max, extra = {}) => ({
  bsonType: "string",
  ...(min != null && { minLength: min }),
  ...(max != null && { maxLength: max }),
  ...extra,
});
const objectId = { bsonType: "objectId" };
const date = { bsonType: "date" };
const timestamps = { createdAt: date, updatedAt: date, __v: { bsonType: ["int", "long"] } };

const validators = {
  users: {
    bsonType: "object",
    title: "Foydalanuvchi",
    required: ["name", "email", "password", "role"],
    properties: {
      name: str(...LIMITS.userName),
      email: str(3, LIMITS.email, {
        pattern: EMAIL_REGEX.source,
        description: "kichik harflardagi to'g'ri email",
      }),
      password: str(null, null, {
        pattern: BCRYPT_HASH_REGEX.source,
        description: "faqat bcrypt hash, ochiq parol emas",
      }),
      role: { enum: ROLES },
      ...timestamps,
    },
  },

  clubs: {
    bsonType: "object",
    title: "To'garak",
    required: ["name", "category"],
    properties: {
      name: str(...LIMITS.clubName),
      description: str(null, LIMITS.clubDescription),
      category: { enum: CATEGORIES },
      leader: objectId,
      ...timestamps,
    },
  },

  events: {
    bsonType: "object",
    title: "Tadbir",
    required: ["title", "date", "location", "club"],
    properties: {
      title: str(...LIMITS.eventTitle),
      description: str(null, LIMITS.eventDescription),
      date,
      location: str(...LIMITS.location),
      club: objectId,
      createdBy: objectId,
      ...timestamps,
    },
  },

  announcements: {
    bsonType: "object",
    title: "E'lon",
    required: ["title", "text", "important", "createdAt"],
    properties: {
      title: str(...LIMITS.announcementTitle),
      text: str(...LIMITS.announcementText),
      important: { bsonType: "bool" },
      // null — umumiy e'lon (backend to'garaksiz e'lonni shunday saqlaydi)
      club: { bsonType: ["objectId", "null"] },
      author: objectId,
      ...timestamps,
    },
  },

  memberships: {
    bsonType: "object",
    title: "To'garakka a'zolik",
    required: ["user", "club"],
    properties: { user: objectId, club: objectId, ...timestamps },
  },

  registrations: {
    bsonType: "object",
    title: "Tadbirga yozilish",
    required: ["user", "event"],
    properties: { user: objectId, event: objectId, ...timestamps },
  },
};

module.exports = validators;
