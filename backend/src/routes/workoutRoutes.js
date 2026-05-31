const express = require("express");
const {
  createRoutine,
  deleteRoutine,
  generateAiRoutine,
  getExercises,
  getRoutines
} = require("../controllers/workoutController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.use(protect);

router.get("/exercises", getExercises);
router.post("/generate-ai-routine", generateAiRoutine);
router.route("/routines").get(getRoutines).post(createRoutine);
router.delete("/routines/:id", deleteRoutine);

module.exports = router;
