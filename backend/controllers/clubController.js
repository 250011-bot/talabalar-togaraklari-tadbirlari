const Club = require("../models/Club");

exports.getClubs = async (req, res) => {
  try {
    const clubs = await Club.find();
    res.json(clubs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createClub = async (req, res) => {
  try {
    const club = await Club.create(req.body);
    res.status(201).json(club);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deleteClub = async (req, res) => {
  try {
    await Club.findByIdAndDelete(req.params.id);
    res.json({ message: "To'garak o'chirildi" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
exports.getClubById = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ message: "To'garak topilmadi" });
    res.json(club);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateClub = async (req, res) => {
  try {
    const club = await Club.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!club) return res.status(404).json({ message: "To'garak topilmadi" });
    res.json(club);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
exports.getClubById = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ message: "To'garak topilmadi" });
    res.json(club);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateClub = async (req, res) => {
  try {
    const club = await Club.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!club) return res.status(404).json({ message: "To'garak topilmadi" });
    res.json(club);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

