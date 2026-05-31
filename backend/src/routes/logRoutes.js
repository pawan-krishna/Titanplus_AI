const express = require("express");
const {
  createFoodLog,
  createWaterLog,
  createWeightLog,
  createWorkoutLog,
  deleteFoodLog,
  updateFoodLog,
  deleteWorkoutLog,
  getFoodLogs,
  getWaterLogs,
  getWeightLogs,
  getWorkoutLogs
} = require("../controllers/logController");
const { protect } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");
const WaterLog = require("../models/WaterLog");
const WeightLog = require("../models/WeightLog");

const router = express.Router();

router.use(protect);

router.route("/food").get(getFoodLogs).post(createFoodLog);
router.route("/food/:id").put(updateFoodLog).delete(deleteFoodLog);

router.route("/workouts").get(getWorkoutLogs).post(createWorkoutLog);
router.delete("/workouts/:id", deleteWorkoutLog);

router.route("/water").get(getWaterLogs).post(createWaterLog);
router.delete("/water/:id", asyncHandler(async (req, res) => {
  const log = await WaterLog.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!log) {
    res.status(404);
    throw new Error("Water log not found.");
  }
  res.json({ message: "Water log deleted." });
}));

router.route("/weight").get(getWeightLogs).post(createWeightLog);
router.delete("/weight/:id", asyncHandler(async (req, res) => {
  const log = await WeightLog.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!log) {
    res.status(404);
    throw new Error("Weight log not found.");
  }
  res.json({ message: "Weight log deleted." });
}));

module.exports = router;
