const mongoose = require("mongoose");

const exerciseDefinitionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    muscleGroup: {
      type: String,
      required: true,
      enum: [
        "chest",
        "back",
        "shoulders",
        "biceps",
        "triceps",
        "legs",
        "abs",
        "cardio",
        "full_body",
        "other"
      ]
    },
    equipment: {
      type: String,
      default: "none",
      enum: ["barbell", "dumbbell", "machine", "cables", "bodyweight", "none", "other"]
    },
    instructions: {
      type: [String],
      default: []
    },
    imageUrl: {
      type: String,
      default: ""
    },
    isCustom: {
      type: Boolean,
      default: false
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("ExerciseDefinition", exerciseDefinitionSchema);
