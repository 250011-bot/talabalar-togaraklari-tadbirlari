const express = require("express");
const router = express.Router();
const { getClubs, createClub, deleteClub } = require("../controllers/clubController");

router.get("/", getClubs);
router.post("/", createClub);
router.delete("/:id", deleteClub);

module.exports = router;