const router = require("express").Router();
const c = require("../controllers/announcementController");
const { protect, requireRole } = require("../middleware/auth");
const { validateId } = require("../middleware/errorHandler");

const leaderOnly = [protect, requireRole("rahbar")];

router.param("id", validateId);

router.get("/", c.getAnnouncements); // barcha e'lonlar (filtr bilan)
router.get("/:id", c.getAnnouncement); // bitta e'lon
router.post("/", leaderOnly, c.createAnnouncement); // yangi e'lon
router.put("/:id", leaderOnly, c.updateAnnouncement); // tahrirlash
router.patch("/:id", leaderOnly, c.updateAnnouncement);
router.delete("/:id", leaderOnly, c.deleteAnnouncement); // o'chirish

module.exports = router;
