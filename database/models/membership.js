const { baseOptions, mustExist } = require("./helpers");

// Talabaning to'garakka a'zoligi ("A'zo bo'lish" tugmasi)
module.exports = function defineMembership(mongoose) {
  const { ObjectId } = mongoose.Schema.Types;

  const membershipSchema = new mongoose.Schema(
    {
      user: {
        type: ObjectId,
        ref: "User",
        required: [true, "Foydalanuvchi ko'rsatilmagan"],
        validate: mustExist(mongoose, "User", "Bunday foydalanuvchi mavjud emas"),
      },
      club: {
        type: ObjectId,
        ref: "Club",
        required: [true, "To'garak ko'rsatilmagan"],
        validate: mustExist(mongoose, "Club", "Bunday to'garak mavjud emas"),
      },
    },
    baseOptions("memberships")
  );

  // Bitta talaba bitta to'garakka faqat bir marta a'zo bo'ladi
  membershipSchema.index({ user: 1, club: 1 }, { unique: true });
  membershipSchema.index({ club: 1, createdAt: -1 });

  return mongoose.model("Membership", membershipSchema);
};
