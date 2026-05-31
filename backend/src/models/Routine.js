const mongoose = require("mongoose");

const routineSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: ""
    },
    exercises: [
      {
        exercise: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "ExerciseDefinition",
          required: true
        },
        sets: [
          {
            reps: Number,
            weightKg: Number,
            rpe: Number,
            restSeconds: { type: Number, default: 60 }
          }
        ],
        notes: String
      }
    ],
    lastPerformed: Date
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Routine", routineSchema);
