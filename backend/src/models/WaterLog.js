const mongoose = require("mongoose");

const waterLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    amountMl: {
      type: Number,
      required: true,
      min: 1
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

waterLogSchema.index({ user: 1, date: -1 });

module.exports = mongoose.model("WaterLog", waterLogSchema);

