const { baseOptions, mustExist } = require("./helpers");

// Talabaning tadbirga yozilishi ("Ro'yxatdan o'tish" tugmasi)
module.exports = function defineRegistration(mongoose) {
  const { ObjectId } = mongoose.Schema.Types;

  const registrationSchema = new mongoose.Schema(
    {
      user: {
        type: ObjectId,
        ref: "User",
        required: [true, "Foydalanuvchi ko'rsatilmagan"],
        validate: mustExist(mongoose, "User", "Bunday foydalanuvchi mavjud emas"),
      },
      event: {
        type: ObjectId,
        ref: "Event",
        required: [true, "Tadbir ko'rsatilmagan"],
        validate: mustExist(mongoose, "Event", "Bunday tadbir mavjud emas"),
      },
    },
    baseOptions("registrations")
  );

  // Bitta talaba bitta tadbirga faqat bir marta yoziladi
  registrationSchema.index({ user: 1, event: 1 }, { unique: true });
  registrationSchema.index({ event: 1, createdAt: -1 });

  return mongoose.model("Registration", registrationSchema);
};
