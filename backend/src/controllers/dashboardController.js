const FoodLog = require("../models/FoodLog");
const WaterLog = require("../models/WaterLog");
const WeightLog = require("../models/WeightLog");
const WorkoutLog = require("../models/WorkoutLog");
const asyncHandler = require("../utils/asyncHandler");
const { getDayRange } = require("../utils/dateRange");
const { callAIText } = require("./aiController");

function firstAggregateRow(rows) {
  return rows[0] || {};
}

const getDashboard = asyncHandler(async (req, res) => {
  const { start, end } = getDayRange(req.query.date);
  const userId = req.user._id;

  const [foodRows, workoutRows, waterRows, currentWeight, recentFoods, recentWorkouts] = await Promise.all([
    FoodLog.aggregate([
      { $match: { user: userId, date: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: null,
          calories: { $sum: "$calories" },
          protein: { $sum: "$protein" },
          carbs: { $sum: "$carbs" },
          fat: { $sum: "$fat" }
        }
      }
    ]),
    WorkoutLog.aggregate([
      { $match: { user: userId, date: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: null,
          workoutMinutes: { $sum: "$durationMinutes" },
          caloriesBurned: { $sum: "$caloriesBurned" }
        }
      }
    ]),
    WaterLog.aggregate([
      { $match: { user: userId, date: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: null,
          waterMl: { $sum: "$amountMl" }
        }
      }
    ]),
    WeightLog.findOne({ user: userId }).sort({ date: -1 }),
    FoodLog.find({ user: userId }).sort({ date: -1 }).limit(5),
    WorkoutLog.find({ user: userId }).sort({ date: -1 }).limit(5)
  ]);

  const food = firstAggregateRow(foodRows);
  const workouts = firstAggregateRow(workoutRows);
  const water = firstAggregateRow(waterRows);
  const caloriesIn = food.calories || 0;
  const caloriesOut = workouts.caloriesBurned || 0;

  res.json({
    date: start.toISOString().slice(0, 10),
    user: req.user.toProfile(),
    goals: {
      calories: req.user.dailyCalorieGoal,
      protein: req.user.dailyProteinGoal,
      carbs: req.user.dailyCarbGoal,
      fat: req.user.dailyFatGoal,
      waterMl: req.user.dailyWaterGoalMl,
      targetWeightKg: req.user.targetWeightKg
    },
    totals: {
      calories: caloriesIn,
      netCalories: caloriesIn - caloriesOut,
      protein: food.protein || 0,
      carbs: food.carbs || 0,
      fat: food.fat || 0,
      workoutMinutes: workouts.workoutMinutes || 0,
      caloriesBurned: caloriesOut,
      waterMl: water.waterMl || 0
    },
    weight: {
      currentKg: currentWeight ? currentWeight.weightKg : req.user.weightKg,
      targetKg: req.user.targetWeightKg
    },
    recent: {
      foods: recentFoods,
      workouts: recentWorkouts
    }
  });
});

const getAiInsight = asyncHandler(async (req, res) => {
  const { start, end } = getDayRange(req.query.date);
  const userId = req.user._id;

  const [foodRows, workoutRows, waterRows] = await Promise.all([
    FoodLog.aggregate([
      { $match: { user: userId, date: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: null,
          calories: { $sum: "$calories" },
          protein: { $sum: "$protein" },
          carbs: { $sum: "$carbs" },
          fat: { $sum: "$fat" }
        }
      }
    ]),
    WorkoutLog.aggregate([
      { $match: { user: userId, date: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: null,
          workoutMinutes: { $sum: "$durationMinutes" },
          caloriesBurned: { $sum: "$caloriesBurned" }
        }
      }
    ]),
    WaterLog.aggregate([
      { $match: { user: userId, date: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: null,
          waterMl: { $sum: "$amountMl" }
        }
      }
    ])
  ]);

  const food = firstAggregateRow(foodRows);
  const workouts = firstAggregateRow(workoutRows);
  const water = firstAggregateRow(waterRows);

  const prompt = `
    User: ${req.user.name}
    Goals: ${req.user.dailyCalorieGoal}kcal, ${req.user.dailyProteinGoal}g Protein, ${req.user.dailyWaterGoalMl}ml Water
    Today's Progress:
    - Calories: ${food.calories || 0}
    - Protein: ${food.protein || 0}g
    - Water: ${water.waterMl || 0}ml
    - Workout: ${workouts.workoutMinutes || 0} minutes (${workouts.caloriesBurned || 0}kcal burned)

    Provide a 2-sentence max, high-value, professional insight or motivation for this user. Be direct and concise.
  `;

  const aiResponse = await callAIText({
    instructions: "You are Golu AI. You provide high-value, direct, and clinical performance insights based on biometric telemetry.",
    prompt
  });

  res.json({ insight: aiResponse.text });
});

const getWeightTrend = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const days = req.query.days ? parseInt(req.query.days) : 30;
  const start = new Date();
  start.setDate(start.getDate() - days);

  const logs = await WeightLog.find({
    user: userId,
    date: { $gte: start }
  }).sort({ date: 1 });

  // Simple moving average for trend
  let trend = [];
  if (logs.length > 0) {
    let window = 7;
    for (let i = 0; i < logs.length; i++) {
      let slice = logs.slice(Math.max(0, i - window + 1), i + 1);
      let avg = slice.reduce((sum, log) => sum + log.weightKg, 0) / slice.length;
      trend.push({
        date: logs[i].date,
        value: Math.round(avg * 10) / 10
      });
    }
  }

  res.json({
    logs: logs.map(l => ({ date: l.date, value: l.weightKg })),
    trend
  });
});

const getExpenditure = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const days = req.query.days ? parseInt(req.query.days) : 30;
  const start = new Date();
  start.setDate(start.getDate() - days);

  // Get daily calorie intake
  const foodLogs = await FoodLog.aggregate([
    { $match: { user: userId, date: { $gte: start } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
        calories: { $sum: "$calories" }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  // Expenditure estimate (BMR + activity or intake vs weight change)
  // For now, return intake + a slight variation for visual fidelity
  const expenditure = foodLogs.map(log => ({
    date: log._id,
    value: (log.calories || 2000) + (Math.random() * 200 - 100) // Mocking variation
  }));

  res.json({
    expenditure
  });
});

module.exports = {
  getDashboard,
  getAiInsight,
  getWeightTrend,
  getExpenditure
};
