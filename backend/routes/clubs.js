const router = require("express").Router();
const c = require("../controllers/clubController");
const { protect, optionalAuth, requireRole } = require("../middleware/auth");
const { validateId } = require("../middleware/errorHandler");

const leaderOnly = [protect, requireRole("rahbar")];

router.param("id", validateId);

router.get("/", optionalAuth, c.getClubs); // barcha to'garaklar (filtr va qidiruv bilan)
router.get("/:id", optionalAuth, c.getClub); // bitta to'garak
router.post("/", leaderOnly, c.createClub); // yangi to'garak
router.put("/:id", leaderOnly, c.updateClub); // tahrirlash
router.patch("/:id", leaderOnly, c.updateClub);
router.delete("/:id", leaderOnly, c.deleteClub); // o'chirish

router.post("/:id/join", protect, c.joinClub); // a'zo bo'lish
router.delete("/:id/join", protect, c.leaveClub); // a'zolikdan chiqish
router.get("/:id/members", leaderOnly, c.getMembers); // a'zolar ro'yxati

module.exports = router;
