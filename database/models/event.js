const { LIMITS, EVENT_DATE_RANGE } = require("./constants");
const { baseOptions, mustExist, onDelete } = require("./helpers");

module.exports = function defineEvent(mongoose) {
  const { ObjectId } = mongoose.Schema.Types;

  const eventSchema = new mongoose.Schema(
    {
      title: {
        type: String,
        required: [true, "Tadbir nomi kiritilmagan"],
        trim: true,
        minlength: [LIMITS.eventTitle[0], "Tadbir nomi juda qisqa"],
        maxlength: [LIMITS.eventTitle[1], "Tadbir nomi juda uzun"],
      },
      description: {
        type: String,
        trim: true,
        maxlength: [LIMITS.eventDescription, "Tavsif juda uzun"],
      },
      date: {
        type: Date,
        required: [true, "Sana va vaqt kiritilmagan"],
        min: [EVENT_DATE_RANGE[0], "Sana noto'g'ri"],
        max: [EVENT_DATE_RANGE[1], "Sana noto'g'ri"],
      },
      location: {
        type: String,
        required: [true, "Joy kiritilmagan"],
        trim: true,
        minlength: [LIMITS.location[0], "Joy nomi juda qisqa"],
        maxlength: [LIMITS.location[1], "Joy nomi juda uzun"],
      },
      club: {
        type: ObjectId,
        ref: "Club",
        required: [true, "To'garak tanlanmagan"],
        validate: mustExist(mongoose, "Club", "Bunday to'garak mavjud emas"),
      },
      createdBy: {
        type: ObjectId,
        ref: "User",
        validate: mustExist(mongoose, "User", "Bunday foydalanuvchi mavjud emas"),
      },
    },
    baseOptions("events")
  );

  eventSchema.index({ date: 1 });
  eventSchema.index({ club: 1, date: 1 });
  eventSchema.index(
    { title: "text", description: "text", location: "text" },
    { weights: { title: 10, location: 3, description: 1 }, default_language: "none", name: "event_search" }
  );

  // Tadbir o'chsa: unga yozilganlar ro'yxati ham o'chadi
  onDelete(eventSchema, async (ids) => {
    if (!ids.length) return;
    await mongoose.models.Registration.deleteMany({ event: { $in: ids } });
  });

  return mongoose.model("Event", eventSchema);
};
