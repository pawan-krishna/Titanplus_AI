const FoodLog = require("../models/FoodLog");
const WaterLog = require("../models/WaterLog");
const WeightLog = require("../models/WeightLog");
const WorkoutLog = require("../models/WorkoutLog");
const asyncHandler = require("../utils/asyncHandler");
const { getDayRange, toNumber } = require("../utils/dateRange");

function buildListQuery(req) {
  const query = { user: req.user._id };

  if (req.query.date) {
    const { start, end } = getDayRange(req.query.date);
    query.date = { $gte: start, $lt: end };
  }

  return query;
}

function listLimit(req) {
  return Math.min(toNumber(req.query.limit, 30), 100);
}

const getFoodLogs = asyncHandler(async (req, res) => {
  const logs = await FoodLog.find(buildListQuery(req)).sort({ date: -1 }).limit(listLimit(req));
  res.json({ logs });
});

const createFoodLog = asyncHandler(async (req, res) => {
  const log = await FoodLog.create({
    user: req.user._id,
    mealType: req.body.mealType,
    name: req.body.name,
    serving: req.body.serving,
    calories: req.body.calories,
    protein: req.body.protein,
    carbs: req.body.carbs,
    fat: req.body.fat,
    date: req.body.date ? new Date(req.body.date) : new Date()
  });

  res.status(201).json({ log });
});

const deleteFoodLog = asyncHandler(async (req, res) => {
  const log = await FoodLog.findOneAndDelete({ _id: req.params.id, user: req.user._id });

  if (!log) {
    res.status(404);
    throw new Error("Food log not found.");
  }

  res.json({ message: "Food log deleted." });
});

const updateFoodLog = asyncHandler(async (req, res) => {
  const { mealType, name, serving, calories, protein, carbs, fat } = req.body;
  const log = await FoodLog.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { mealType, name, serving, calories, protein, carbs, fat },
    { new: true }
  );

  if (!log) {
    res.status(404);
    throw new Error("Food log not found.");
  }

  res.json({ log });
});

const getWorkoutLogs = asyncHandler(async (req, res) => {
  const logs = await WorkoutLog.find(buildListQuery(req))
    .populate({
      path: "routine",
      select: "name",
      strictPopulate: false
    })
    .sort({ date: -1 })
    .limit(listLimit(req));
  res.json({ logs });
});

const createWorkoutLog = asyncHandler(async (req, res) => {
  const log = await WorkoutLog.create({
    user: req.user._id,
    routine: req.body.routine,
    type: req.body.type,
    title: req.body.title,
    durationMinutes: req.body.durationMinutes,
    caloriesBurned: req.body.caloriesBurned,
    exercises: Array.isArray(req.body.exercises) ? req.body.exercises : [],
    notes: req.body.notes,
    date: req.body.date ? new Date(req.body.date) : new Date()
  });

  res.status(201).json({ log });
});

const deleteWorkoutLog = asyncHandler(async (req, res) => {
  const log = await WorkoutLog.findOneAndDelete({ _id: req.params.id, user: req.user._id });

  if (!log) {
    res.status(404);
    throw new Error("Workout log not found.");
  }

  res.json({ message: "Workout log deleted." });
});

const getWaterLogs = asyncHandler(async (req, res) => {
  const logs = await WaterLog.find(buildListQuery(req)).sort({ date: -1 }).limit(listLimit(req));
  res.json({ logs });
});

const createWaterLog = asyncHandler(async (req, res) => {
  const log = await WaterLog.create({
    user: req.user._id,
    amountMl: req.body.amountMl,
    date: req.body.date ? new Date(req.body.date) : new Date()
  });

  res.status(201).json({ log });
});

const getWeightLogs = asyncHandler(async (req, res) => {
  const logs = await WeightLog.find(buildListQuery(req)).sort({ date: -1 }).limit(listLimit(req));
  res.json({ logs });
});

const createWeightLog = asyncHandler(async (req, res) => {
  const log = await WeightLog.create({
    user: req.user._id,
    weightKg: req.body.weightKg,
    date: req.body.date ? new Date(req.body.date) : new Date()
  });

  req.user.weightKg = req.body.weightKg;
  await req.user.save();

  res.status(201).json({ log });
});

module.exports = {
  getFoodLogs,
  createFoodLog,
  updateFoodLog,
  deleteFoodLog,
  getWorkoutLogs,
  createWorkoutLog,
  deleteWorkoutLog,
  getWaterLogs,
  createWaterLog,
  getWeightLogs,
  createWeightLog
};
