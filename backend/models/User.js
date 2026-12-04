const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const ROLES = ["talaba", "rahbar"];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Ism majburiy"],
      trim: true,
      minlength: [2, "Ism kamida 2 ta belgidan iborat bo'lishi kerak"],
      maxlength: [60, "Ism 60 ta belgidan oshmasligi kerak"],
    },
    email: {
      type: String,
      required: [true, "Email majburiy"],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [254, "Email juda uzun"],
      match: [EMAIL_REGEX, "Email noto'g'ri formatda"],
    },
    password: {
      type: String,
      required: [true, "Parol majburiy"],
      minlength: [6, "Parol kamida 6 ta belgidan iborat bo'lishi kerak"],
      maxlength: [72, "Parol 72 ta belgidan oshmasligi kerak"],
      select: false, // so'rovlarda parol avtomatik qaytmaydi
    },
    role: {
      type: String,
      enum: { values: ROLES, message: "Rol faqat 'talaba' yoki 'rahbar' bo'lishi mumkin" },
      default: "talaba",
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        ret.id = String(ret._id);
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Parol saqlashdan oldin xeshlanadi (validatsiyadan keyin ishlaydi)
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

userSchema.statics.ROLES = ROLES;

module.exports = mongoose.model("User", userSchema);
