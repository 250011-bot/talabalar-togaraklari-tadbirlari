const mongoose = require("mongoose");

// Frontenddagi filtr tugmalari bilan bir xil bo'lishi kerak
const CATEGORIES = ["IT", "Sport", "Til", "San'at", "Fan"];

const clubSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "To'garak nomi majburiy"],
      trim: true,
      minlength: [3, "To'garak nomi kamida 3 ta belgidan iborat bo'lishi kerak"],
      maxlength: [100, "To'garak nomi 100 ta belgidan oshmasligi kerak"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Tavsif 1000 ta belgidan oshmasligi kerak"],
      default: "",
    },
    category: {
      type: String,
      required: [true, "Kategoriya majburiy"],
      enum: {
        values: CATEGORIES,
        message: `Kategoriya quyidagilardan biri bo'lishi kerak: ${CATEGORIES.join(", ")}`,
      },
    },
    // To'garakni yaratgan rahbar
    leader: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    // A'zo bo'lgan foydalanuvchilar
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        // A'zolar ro'yxati hammaga ochiq emas, faqat soni ko'rsatiladi
        ret.membersCount = Array.isArray(ret.members) ? ret.members.length : 0;
        delete ret.members;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Bir xil nomli to'garak ikki marta yaratilmasin (katta-kichik harf farq qilmaydi)
clubSchema.index({ name: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });
clubSchema.index({ category: 1 });

clubSchema.statics.CATEGORIES = CATEGORIES;

module.exports = mongoose.model("Club", clubSchema);
