const jwt = require("jsonwebtoken");
const User = require("../models/User");
const WeightLog = require("../models/WeightLog");
const asyncHandler = require("../utils/asyncHandler");
const { getJwtSecret } = require("../utils/env");

function signToken(userId) {
  return jwt.sign({ id: userId }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d"
  });
}

const register = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    heightCm,
    weightKg,
    targetWeightKg,
    primaryGoal,
    activityLevel,
    dailyCalorieGoal,
    dailyProteinGoal,
    dailyCarbGoal,
    dailyFatGoal,
    dailyWaterGoalMl
  } = req.body;

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    res.status(409);
    throw new Error("An account already exists for this email.");
  }

  const user = await User.create({
    name,
    email,
    password,
    heightCm,
    weightKg,
    targetWeightKg,
    primaryGoal,
    activityLevel,
    dailyCalorieGoal,
    dailyProteinGoal,
    dailyCarbGoal,
    dailyFatGoal,
    dailyWaterGoalMl
  });

  if (weightKg) {
    await WeightLog.create({
      user: user._id,
      weightKg,
      date: new Date()
    });
  }

  res.status(201).json({
    token: signToken(user._id),
    user: user.toProfile()
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error("Email and password are required.");
  }

  const user = await User.findOne({ email }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    res.status(401);
    throw new Error("Invalid email or password.");
  }

  res.json({
    token: signToken(user._id),
    user: user.toProfile()
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({
    user: req.user.toProfile()
  });
});

const updateMe = asyncHandler(async (req, res) => {
  const allowedFields = [
    "name",
    "age",
    "sex",
    "heightCm",
    "weightKg",
    "targetWeightKg",
    "primaryGoal",
    "activityLevel",
    "dietPreference",
    "splitPreference",
    "availableDays",
    "trainingExperience",
    "activeCoachPlan",
    "dailyCalorieGoal",
    "dailyProteinGoal",
    "dailyCarbGoal",
    "dailyFatGoal",
    "dailyWaterGoalMl"
  ];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      req.user[field] = req.body[field];
      if (field === "activeCoachPlan") {
        req.user.markModified("activeCoachPlan");
      }
    }
  });

  await req.user.save();

  if (req.body.weightKg !== undefined) {
    await WeightLog.create({
      user: req.user._id,
      weightKg: req.body.weightKg,
      date: new Date()
    });
  }

  res.json({
    user: req.user.toProfile()
  });
});

const { OAuth2Client } = require("google-auth-library");
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const googleLogin = asyncHandler(async (req, res) => {
  const { idToken } = req.body;
  if (!idToken) {
    res.status(400);
    throw new Error("ID Token is required.");
  }

  const ticket = await client.verifyIdToken({
    idToken,
    audience: [
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_IOS_CLIENT_ID,
      process.env.GOOGLE_ANDROID_CLIENT_ID
    ].filter(Boolean)
  });

  const payload = ticket.getPayload();
  const { sub: googleId, email, name, picture } = payload;

  let user = await User.findOne({ $or: [{ googleId }, { email }] });

  if (!user) {
    user = await User.create({
      name,
      email,
      googleId,
      // Default goals, can be updated during onboarding
      dailyCalorieGoal: 2000,
      dailyProteinGoal: 120,
      dailyCarbGoal: 220,
      dailyFatGoal: 65,
      dailyWaterGoalMl: 3000
    });
  } else if (!user.googleId) {
    // Link existing email-only account with Google
    user.googleId = googleId;
    await user.save();
  }

  res.json({
    token: signToken(user._id),
    user: user.toProfile()
  });
});

module.exports = {
  register,
  login,
  getMe,
  updateMe,
  googleLogin
};
