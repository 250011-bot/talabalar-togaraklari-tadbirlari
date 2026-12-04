const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["talaba", "rahbar"], default: "talaba" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);