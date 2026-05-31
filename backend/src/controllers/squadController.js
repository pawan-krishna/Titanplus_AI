const Squad = require("../models/Squad");
const User = require("../models/User");
const FoodLog = require("../models/FoodLog");
const WorkoutLog = require("../models/WorkoutLog");
const WaterLog = require("../models/WaterLog");
const asyncHandler = require("../utils/asyncHandler");
const { getDayRange } = require("../utils/dateRange");

/**
 * Generates a random 6-character alphanumeric invite code.
 */
function generateInviteCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Removed ambiguous chars like 0, O, 1, I
  let result = "";
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Calculates a Commander Score for a user on a given date range.
 */
async function calculateCommanderScore(userId, start, end) {
  const user = await User.findById(userId);
  if (!user) return 0;

  const [foodLogs, workoutLogs, waterLogs] = await Promise.all([
    FoodLog.find({ user: userId, date: { $gte: start, $lt: end } }),
    WorkoutLog.find({ user: userId, date: { $gte: start, $lt: end } }),
    WaterLog.find({ user: userId, date: { $gte: start, $lt: end } })
  ]);

  // 1. Adherence Score (0-100)
  const actualCalories = foodLogs.reduce((sum, log) => sum + log.calories, 0);
  const goalCalories = user.dailyCalorieGoal || 2000;
  const calDiffPercent = goalCalories > 0 ? Math.abs((actualCalories - goalCalories) / goalCalories) : 0;
  // Max score if within 10%, decreasing linearly
  const adherenceScore = Math.max(0, 100 - Math.max(0, (calDiffPercent - 0.1) * 200));

  // 2. Activity Score (0-100)
  const totalMinutes = workoutLogs.reduce((sum, log) => sum + log.durationMinutes, 0);
  // Target 60 minutes for max score
  const activityScore = Math.min(100, (totalMinutes / 60) * 100);

  // 3. Hydration Score (0-100)
  const totalWater = waterLogs.reduce((sum, log) => sum + log.amountMl, 0);
  const goalWater = user.dailyWaterGoalMl || 3000;
  const hydrationScore = goalWater > 0 ? Math.min(100, (totalWater / goalWater) * 100) : 0;

  // Weighted Average
  const finalScore = (adherenceScore * 0.4) + (activityScore * 0.4) + (hydrationScore * 0.2);
  return Math.round(finalScore);
}

const createSquad = asyncHandler(async (req, res) => {
  const { name } = req.body;
  if (!name) {
    res.status(400);
    throw new Error("Squad name is required.");
  }

  let inviteCode;
  let isUnique = false;
  while (!isUnique) {
    inviteCode = generateInviteCode();
    const existing = await Squad.findOne({ inviteCode });
    if (!existing) isUnique = true;
  }

  const squad = await Squad.create({
    name,
    inviteCode,
    commander: req.user._id,
    members: [req.user._id]
  });

  req.user.squads.push(squad._id);
  await req.user.save();

  res.status(201).json(squad);
});

const joinSquad = asyncHandler(async (req, res) => {
  const { inviteCode } = req.body;
  if (!inviteCode) {
    res.status(400);
    throw new Error("Invite code is required.");
  }

  const squad = await Squad.findOne({ inviteCode: inviteCode.toUpperCase() });
  if (!squad) {
    res.status(404);
    throw new Error("Squad not found.");
  }

  if (squad.members.includes(req.user._id)) {
    res.status(400);
    throw new Error("You are already a member of this squad.");
  }

  if (squad.members.length >= 5) {
    res.status(400);
    throw new Error("Squad has reached maximum capacity (5 members).");
  }

  squad.members.push(req.user._id);
  await squad.save();

  req.user.squads.push(squad._id);
  await req.user.save();

  res.json(squad);
});

const getSquadDetails = asyncHandler(async (req, res) => {
  const squad = await Squad.findById(req.params.id).populate("members", "name activeCoachPlan dailyCalorieGoal dailyWaterGoalMl");
  if (!squad) {
    res.status(404);
    throw new Error("Squad not found.");
  }

  const { start, end } = getDayRange(req.query.date);

  const memberTelemetry = await Promise.all(squad.members.map(async (member) => {
    const score = await calculateCommanderScore(member._id, start, end);
    
    // Aggregate daily totals for this member
    const [foodAgg, workoutAgg, waterAgg] = await Promise.all([
      FoodLog.aggregate([
        { $match: { user: member._id, date: { $gte: start, $lt: end } } },
        { $group: { _id: null, calories: { $sum: "$calories" } } }
      ]),
      WorkoutLog.aggregate([
        { $match: { user: member._id, date: { $gte: start, $lt: end } } },
        { $group: { _id: null, minutes: { $sum: "$durationMinutes" } } }
      ]),
      WaterLog.aggregate([
        { $match: { user: member._id, date: { $gte: start, $lt: end } } },
        { $group: { _id: null, ml: { $sum: "$amountMl" } } }
      ])
    ]);

    return {
      id: member._id,
      name: member.name,
      commanderScore: score,
      activeProtocol: member.activeCoachPlan?.recommendationLabel || "UNASSIGNED",
      telemetry: {
        calories: foodAgg[0]?.calories || 0,
        calorieGoal: member.dailyCalorieGoal,
        workoutMinutes: workoutAgg[0]?.minutes || 0,
        waterMl: waterAgg[0]?.ml || 0,
        waterGoalMl: member.dailyWaterGoalMl
      }
    };
  }));

  // Sort by Commander Score descending
  memberTelemetry.sort((a, b) => b.commanderScore - a.commanderScore);

  res.json({
    id: squad._id,
    name: squad.name,
    inviteCode: squad.inviteCode,
    commanderId: squad.commander,
    members: memberTelemetry
  });
});

const getMySquads = asyncHandler(async (req, res) => {
  const squads = await Squad.find({ members: req.user._id });
  res.json({ squads });
});

module.exports = {
  createSquad,
  joinSquad,
  getSquadDetails,
  getMySquads
};
