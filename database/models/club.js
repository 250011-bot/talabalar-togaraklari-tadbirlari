const { CATEGORIES, LIMITS } = require("./constants");
const { baseOptions, mustExist, onDelete } = require("./helpers");

module.exports = function defineClub(mongoose) {
  const { ObjectId } = mongoose.Schema.Types;

  const clubSchema = new mongoose.Schema(
    {
      name: {
        type: String,
        required: [true, "To'garak nomi kiritilmagan"],
        trim: true,
        minlength: [LIMITS.clubName[0], "To'garak nomi juda qisqa"],
        maxlength: [LIMITS.clubName[1], "To'garak nomi juda uzun"],
      },
      description: {
        type: String,
        trim: true,
        maxlength: [LIMITS.clubDescription, "Tavsif juda uzun"],
      },
      category: {
        type: String,
        required: [true, "Kategoriya tanlanmagan"],
        enum: { values: CATEGORIES, message: "Kategoriya faqat: IT, Sport, Til, San'at yoki Fan" },
      },
      leader: {
        type: ObjectId,
        ref: "User",
        validate: mustExist(
          mongoose,
          "User",
          "To'garak rahbari faqat 'rahbar' rolidagi foydalanuvchi bo'lishi mumkin",
          { role: "rahbar" }
        ),
      },
    },
    baseOptions("clubs")
  );

  // Bir xil nomli ikkita to'garak bo'lmaydi (katta-kichik harf farqsiz).
  // Nomi backend/models/Club.js dagi bilan bir xil ("name_1") bo'lishi shart: MongoDB bir xil
  // indeksni ikki xil nom bilan yaratishga ruxsat bermaydi va backend ishga tushganda xato beradi
  clubSchema.index({ name: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });
  clubSchema.index({ category: 1 });
  clubSchema.index({ leader: 1 });
  clubSchema.index(
    { name: "text", description: "text" },
    { weights: { name: 10, description: 1 }, default_language: "none", name: "club_search" }
  );

  // To'garak o'chsa: uning tadbirlari (va ularga yozilishlar), e'lonlari, a'zoliklari o'chadi
  onDelete(clubSchema, async (ids) => {
    if (!ids.length) return;
    const m = mongoose.models;
    await m.Event.deleteMany({ club: { $in: ids } });
    await m.Announcement.deleteMany({ club: { $in: ids } });
    await m.Membership.deleteMany({ club: { $in: ids } });
  });

  return mongoose.model("Club", clubSchema);
};
