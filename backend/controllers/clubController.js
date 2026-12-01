let clubs = [
  { id: 1, name: "Dasturlash to'garagi", description: "Web va mobil dasturlash" },
];

exports.getAll = (req, res) => res.json(clubs);

exports.getOne = (req, res) => {
  const club = clubs.find((c) => c.id === Number(req.params.id));
  if (!club) return res.status(404).json({ message: "To'garak topilmadi" });
  res.json(club);
};

exports.create = (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ message: "Nom kiritilmagan" });
  const club = { id: Date.now(), name, description };
  clubs.push(club);
  res.status(201).json(club);
};

exports.update = (req, res) => {
  const club = clubs.find((c) => c.id === Number(req.params.id));
  if (!club) return res.status(404).json({ message: "To'garak topilmadi" });
  Object.assign(club, req.body);
  res.json(club);
};

exports.remove = (req, res) => {
  clubs = clubs.filter((c) => c.id !== Number(req.params.id));
  res.json({ message: "O'chirildi" });
};