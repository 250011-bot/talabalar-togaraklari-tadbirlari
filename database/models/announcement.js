const { LIMITS } = require("./constants");
const { baseOptions, mustExist } = require("./helpers");

module.exports = function defineAnnouncement(mongoose) {
  const { ObjectId } = mongoose.Schema.Types;

  const announcementSchema = new mongoose.Schema(
    {
      title: {
        type: String,
        required: [true, "E'lon sarlavhasi kiritilmagan"],
        trim: true,
        minlength: [LIMITS.announcementTitle[0], "Sarlavha juda qisqa"],
        maxlength: [LIMITS.announcementTitle[1], "Sarlavha juda uzun"],
      },
      text: {
        type: String,
        required: [true, "E'lon matni kiritilmagan"],
        trim: true,
        minlength: [LIMITS.announcementText[0], "E'lon matni juda qisqa"],
        maxlength: [LIMITS.announcementText[1], "E'lon matni juda uzun"],
      },
      important: { type: Boolean, default: false },
      club: {
        type: ObjectId,
        ref: "Club",
        validate: mustExist(mongoose, "Club", "Bunday to'garak mavjud emas"),
      },
      author: {
        type: ObjectId,
        ref: "User",
        validate: mustExist(mongoose, "User", "Bunday foydalanuvchi mavjud emas"),
      },
    },
    baseOptions("announcements")
  );

  // E'lonlar sahifasi: yangilari birinchi, "Muhim" filtri, to'garak bo'yicha
  announcementSchema.index({ createdAt: -1 });
  announcementSchema.index({ important: 1, createdAt: -1 });
  announcementSchema.index({ club: 1, createdAt: -1 });

  return mongoose.model("Announcement", announcementSchema);
};
