const express = require("express");
const router = express.Router();
const { createSquad, joinSquad, getSquadDetails, getMySquads } = require("../controllers/squadController");
const { protect } = require("../middleware/auth");

router.get("/", protect, getMySquads);
router.post("/create", protect, createSquad);
router.post("/join", protect, joinSquad);
router.get("/:id", protect, getSquadDetails);

module.exports = router;
