const { ROLES, EMAIL_REGEX, BCRYPT_HASH_REGEX, LIMITS } = require("./constants");
const { baseOptions, onDelete } = require("./helpers");

module.exports = function defineUser(mongoose) {
  const userSchema = new mongoose.Schema(
    {
      name: {
        type: String,
        required: [true, "Ism kiritilmagan"],
        trim: true,
        minlength: [LIMITS.userName[0], "Ism kamida 2 ta harfdan iborat bo'lishi kerak"],
        maxlength: [LIMITS.userName[1], "Ism juda uzun"],
      },
      email: {
        type: String,
        required: [true, "Email kiritilmagan"],
        trim: true,
        lowercase: true,
        maxlength: [LIMITS.email, "Email juda uzun"],
        match: [EMAIL_REGEX, "Email noto'g'ri formatda"],
        unique: true,
      },
      password: {
        type: String,
        required: [true, "Parol kiritilmagan"],
        match: [BCRYPT_HASH_REGEX, "Parol ochiq holda saqlanmaydi: avval bcrypt bilan hash qiling"],
      },
      role: {
        type: String,
        enum: { values: ROLES, message: "Rol faqat 'talaba' yoki 'rahbar' bo'lishi mumkin" },
        default: "talaba",
      },
    },
    baseOptions("users")
  );

  userSchema.index({ role: 1 });

  // Foydalanuvchi o'chsa: a'zoliklari va tadbirga yozilishlari o'chadi,
  // u rahbar/muallif bo'lgan joylarda havola olib tashlanadi
  onDelete(userSchema, async (ids) => {
    if (!ids.length) return;
    const m = mongoose.models;
    await m.Membership.deleteMany({ user: { $in: ids } });
    await m.Registration.deleteMany({ user: { $in: ids } });
    await m.Club.updateMany({ leader: { $in: ids } }, { $unset: { leader: 1 } });
    await m.Event.updateMany({ createdBy: { $in: ids } }, { $unset: { createdBy: 1 } });
    await m.Announcement.updateMany({ author: { $in: ids } }, { $unset: { author: 1 } });
  });

  return mongoose.model("User", userSchema);
};
