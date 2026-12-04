// ===== Testlar uchun yordamchi: xotiradagi vaqtinchalik MongoDB =====
// Haqiqiy bazaga tegilmaydi — har safar bo'sh baza yaratiladi va oxirida o'chiriladi
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-key-that-is-long-enough-1234567890";
process.env.CLIENT_URL = "https://uniclub.example.uz/";
process.env.RAHBAR_CODE = "test-rahbar-kodi";

const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server-core");
const app = require("../app");

let mongod;
const TEST_DB = "uniclub-test";

async function startDb() {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri(TEST_DB));
  // Unique indekslar tayyor bo'lishini kutamiz
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

async function stopDb() {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
}

async function clearDb() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

// Boshqa jarayon (masalan, seed skripti) shu vaqtinchalik bazaga ulanishi uchun
const dbUri = () => mongod.getUri(TEST_DB);

const api = () => request(app);

let counter = 0;
async function createUser(role = "talaba", overrides = {}) {
  counter += 1;
  const body = {
    name: `Test ${role} ${counter}`,
    email: `user${counter}@univ.uz`,
    password: "parol123",
    role,
    // Rahbar uchun maxfiy kod kerak
    ...(role === "rahbar" ? { rahbarCode: process.env.RAHBAR_CODE } : {}),
    ...overrides,
  };
  const res = await api().post("/api/auth/register").send(body);
  if (res.status !== 201) throw new Error(`createUser: ${res.status} ${JSON.stringify(res.body)}`);
  return { token: res.body.token, user: res.body.user, password: body.password };
}

const auth = (token) => ({ Authorization: `Bearer ${token}` });

// Frontenddagi <input type="datetime-local"> formati: 2026-12-08T10:00
function futureDate(days = 3) {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

module.exports = { startDb, stopDb, clearDb, dbUri, api, createUser, auth, futureDate };
