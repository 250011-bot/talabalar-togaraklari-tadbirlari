const mongoose = require("mongoose");

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Sarlavha majburiy"],
      trim: true,
      minlength: [3, "Sarlavha kamida 3 ta belgidan iborat bo'lishi kerak"],
      maxlength: [150, "Sarlavha 150 ta belgidan oshmasligi kerak"],
    },
    text: {
      type: String,
      required: [true, "E'lon matni majburiy"],
      trim: true,
      maxlength: [3000, "E'lon matni 3000 ta belgidan oshmasligi kerak"],
    },
    important: { type: Boolean, default: false },
    // Ixtiyoriy: e'lon qaysi to'garakka tegishli
    club: { type: mongoose.Schema.Types.ObjectId, ref: "Club", default: null },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

announcementSchema.index({ createdAt: -1 });
announcementSchema.index({ club: 1 });

module.exports = mongoose.model("Announcement", announcementSchema);
