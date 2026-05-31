const mongoose = require("mongoose");

const weightLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    weightKg: {
      type: Number,
      required: true,
      min: 20,
      max: 350
    },
    date: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    timestamps: true
  }
);

weightLogSchema.index({ user: 1, date: -1 });

module.exports = mongoose.model("WeightLog", weightLogSchema);

