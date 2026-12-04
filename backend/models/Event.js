const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Tadbir nomi majburiy"],
      trim: true,
      minlength: [3, "Tadbir nomi kamida 3 ta belgidan iborat bo'lishi kerak"],
      maxlength: [150, "Tadbir nomi 150 ta belgidan oshmasligi kerak"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, "Tavsif 2000 ta belgidan oshmasligi kerak"],
      default: "",
    },
    date: { type: Date, required: [true, "Tadbir sanasi majburiy"] },
    location: {
      type: String,
      required: [true, "Tadbir joyi majburiy"],
      trim: true,
      maxlength: [200, "Joy nomi 200 ta belgidan oshmasligi kerak"],
    },
    club: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Club",
      required: [true, "To'garak tanlanishi majburiy"],
    },
    // Ishtirokchilar soni chegarasi (bo'sh bo'lsa — cheklanmagan)
    capacity: {
      type: Number,
      min: [1, "Joylar soni kamida 1 ta bo'lishi kerak"],
      max: [100000, "Joylar soni juda katta"],
      default: null,
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        ret.participantsCount = Array.isArray(ret.participants) ? ret.participants.length : 0;
        ret.spotsLeft = ret.capacity ? Math.max(ret.capacity - ret.participantsCount, 0) : null;
        delete ret.participants;
        delete ret.__v;
        return ret;
      },
    },
  }
);

eventSchema.index({ date: 1 });
eventSchema.index({ club: 1, date: 1 });

module.exports = mongoose.model("Event", eventSchema);
