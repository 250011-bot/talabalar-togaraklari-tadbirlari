const express = require("express");
const router = express.Router();
const {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
} = require("../controllers/eventController");

router.get("/", getEvents);          // barcha tadbirlar
router.get("/:id", getEventById);    // bitta tadbir
router.post("/", createEvent);       // yangi tadbir
router.put("/:id", updateEvent);     // tahrirlash
router.delete("/:id", deleteEvent);  // o'chirish

module.exports = router;