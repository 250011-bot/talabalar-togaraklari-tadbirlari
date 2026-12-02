const Event = require("../models/Event");

// Barcha tadbirlar
exports.getEvents = async (req, res) => {
  try {
    const events = await Event.find().populate("club");
    res.json(events);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Bitta tadbir
exports.getEventById = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).populate("club");
    if (!event) return res.status(404).json({ message: "Tadbir topilmadi" });
    res.json(event);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// Yangi tadbir yaratish
exports.createEvent = async (req, res) => {
  try {
    const event = await Event.create(req.body);
    res.status(201).json(event);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// Tadbirni tahrirlash
exports.updateEvent = async (req, res) => {
  try {
    const event = await Event.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!event) return res.status(404).json({ message: "Tadbir topilmadi" });
    res.json(event);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// Tadbirni o'chirish
exports.deleteEvent = async (req, res) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) return res.status(404).json({ message: "Tadbir topilmadi" });
    res.json({ message: "Tadbir o'chirildi" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};