const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: function() { return !this.googleId; },
      minlength: 3,
      select: false
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true
    },
    heightCm: {
      type: Number,
      min: 80,
      max: 260
    },
    weightKg: {
      type: Number,
      min: 20,
      max: 350
    },
    age: {
      type: Number,
      min: 13,
      max: 120
    },
    sex: {
      type: String,
      enum: ["male", "female", "other"],
      default: "male"
    },
    targetWeightKg: {
      type: Number,
      min: 20,
      max: 350
    },
    primaryGoal: {
      type: String,
      enum: ["lose_weight", "gain_muscle", "maintain", "improve_fitness", "auto"],
      default: "improve_fitness"
    },
    activityLevel: {
      type: String,
      enum: ["sedentary", "light", "moderate", "active", "athlete"],
      default: "moderate"
    },
    dailyCalorieGoal: {
      type: Number,
      default: 2000,
      min: 800,
      max: 6000
    },
    dailyProteinGoal: {
      type: Number,
      default: 120,
      min: 20,
      max: 400
    },
    dailyCarbGoal: {
      type: Number,
      default: 220,
      min: 20,
      max: 900
    },
    dailyFatGoal: {
      type: Number,
      default: 65,
      min: 10,
      max: 300
    },
    dailyWaterGoalMl: {
      type: Number,
      default: 3000,
      min: 500,
      max: 10000
    },
    dietPreference: {
      type: String,
      enum: ["veg", "non-veg", "vegan", "pescatarian", "anything"],
      default: "veg"
    },
    splitPreference: {
      type: String,
      enum: ["auto", "ppl", "upper_lower", "full_body", "arnold", "bro_split"],
      default: "auto"
    },
    availableDays: {
      type: Number,
      default: 4,
      min: 1,
      max: 7
    },
    trainingExperience: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "intermediate"
    },
    activeCoachPlan: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    squads: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "Squad"
    }]
  },
  {
    timestamps: true
  }
);

userSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) {
    next();
    return;
  }

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toProfile = function toProfile() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    age: this.age,
    sex: this.sex,
    heightCm: this.heightCm,
    weightKg: this.weightKg,
    targetWeightKg: this.targetWeightKg,
    primaryGoal: this.primaryGoal,
    activityLevel: this.activityLevel,
    dailyCalorieGoal: this.dailyCalorieGoal,
    dailyProteinGoal: this.dailyProteinGoal,
    dailyCarbGoal: this.dailyCarbGoal,
    dailyFatGoal: this.dailyFatGoal,
    dailyWaterGoalMl: this.dailyWaterGoalMl,
    dietPreference: this.dietPreference,
    splitPreference: this.splitPreference,
    availableDays: this.availableDays,
    trainingExperience: this.trainingExperience,
    activeCoachPlan: this.activeCoachPlan,
    squads: this.squads || []
  };
};

module.exports = mongoose.model("User", userSchema);
