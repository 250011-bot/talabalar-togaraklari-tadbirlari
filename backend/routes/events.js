const router = require("express").Router();
const c = require("../controllers/eventController");
const { protect, optionalAuth, requireRole } = require("../middleware/auth");
const { validateId } = require("../middleware/errorHandler");

const leaderOnly = [protect, requireRole("rahbar")];

router.param("id", validateId);

router.get("/", optionalAuth, c.getEvents); // barcha tadbirlar (filtr bilan)
router.get("/:id", optionalAuth, c.getEvent); // bitta tadbir
router.post("/", leaderOnly, c.createEvent); // yangi tadbir
router.put("/:id", leaderOnly, c.updateEvent); // tahrirlash
router.patch("/:id", leaderOnly, c.updateEvent);
router.delete("/:id", leaderOnly, c.deleteEvent); // o'chirish

router.post("/:id/register", protect, c.registerForEvent); // tadbirga yozilish
router.delete("/:id/register", protect, c.unregisterFromEvent); // yozilishni bekor qilish
router.get("/:id/participants", leaderOnly, c.getParticipants); // ishtirokchilar

module.exports = router;
