// ===== Ro'yxatdan o'tish, kirish va profil =====
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { pick } = require("../utils/helpers");
const { createToken } = require("../middleware/auth");
const config = require("../config");

// Email topilmaganda ham parol tekshirilgandek vaqt sarflanadi,
// shunda javob tezligidan qaysi email ro'yxatda borligini bilib bo'lmaydi
const DUMMY_HASH = bcrypt.hashSync("uniclub-dummy-password", 10);

// Frontend kutgan shakl: { id, name, email, role } (parol hech qachon qaytmaydi)
function userData(user) {
  return { id: String(user._id), name: user.name, email: user.email, role: user.role };
}

function isFilledString(value) {
  return typeof value === "string" && value.trim() !== "";
}

// POST /api/auth/register
exports.register = async (req, res) => {
  const data = pick(req.body, ["name", "email", "password", "role"]);

  if (!isFilledString(data.name) || !isFilledString(data.email) || !isFilledString(data.password)) {
    throw new AppError(400, "Ism, email va parol majburiy");
  }

  // Rahbar bo'lib ro'yxatdan o'tish uchun .env dagi RAHBAR_CODE ni bilish kerak.
  // Aks holda istalgan talaba o'zini rahbar qilib, to'garak qo'sha olardi.
  if (data.role === "rahbar") {
    if (!config.rahbarCode) {
      throw new AppError(403, "Rahbar sifatida ro'yxatdan o'tish hozircha yopiq. Administratorga murojaat qiling");
    }
    if (req.body.rahbarCode !== config.rahbarCode) {
      throw new AppError(403, "Rahbar kodi noto'g'ri. Kodni universitet ma'muriyatidan oling");
    }
  }

  const exists = await User.exists({ email: data.email.trim().toLowerCase() });
  if (exists) throw new AppError(409, "Bu email allaqachon ro'yxatdan o'tgan");

  const user = await User.create(data);
  res.status(201).json({ token: createToken(user), user: userData(user) });
};

// POST /api/auth/login
exports.login = async (req, res) => {
  const { email, password } = req.body || {};

  if (!isFilledString(email) || !isFilledString(password)) {
    throw new AppError(400, "Email va parol majburiy");
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
  const isMatch = user
    ? await user.comparePassword(password)
    : await bcrypt.compare(password, DUMMY_HASH).then(() => false);

  if (!isMatch) throw new AppError(401, "Email yoki parol noto'g'ri");

  res.json({ token: createToken(user), user: userData(user) });
};

// GET /api/auth/me
exports.me = async (req, res) => {
  res.json({ user: userData(req.user) });
};

// PATCH /api/auth/me — ismni o'zgartirish
exports.updateMe = async (req, res) => {
  const data = pick(req.body, ["name"]);
  if (!isFilledString(data.name)) throw new AppError(400, "Ism majburiy");

  req.user.name = data.name;
  await req.user.save();
  res.json({ user: userData(req.user) });
};

// PATCH /api/auth/password — parolni o'zgartirish
exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};

  if (!isFilledString(currentPassword) || !isFilledString(newPassword)) {
    throw new AppError(400, "Joriy va yangi parol majburiy");
  }

  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.comparePassword(currentPassword))) {
    throw new AppError(401, "Joriy parol noto'g'ri");
  }

  user.password = newPassword;
  await user.save();
  res.json({ message: "Parol yangilandi", token: createToken(user) });
};
