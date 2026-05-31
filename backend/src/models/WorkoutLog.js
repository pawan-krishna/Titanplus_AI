const mongoose = require("mongoose");

const workoutLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    routine: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Routine",
      required: false
    },
    type: {
      type: String,
      enum: ["strength", "cardio", "walk", "yoga", "sports", "mobility", "other"],
      default: "other"
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    durationMinutes: {
      type: Number,
      required: true,
      min: 1
    },
    startTime: Date,
    endTime: Date,
    caloriesBurned: {
      type: Number,
      default: 0,
      min: 0
    },
    exercises: [
      {
        exercise: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "ExerciseDefinition"
        },
        name: {
          type: String,
          trim: true,
          required: true
        },
        sets: [
          {
            sets: Number, // Legacy support
            reps: Number,
            weightKg: Number,
            rpe: Number,
            isCompleted: { type: Boolean, default: true },
            notes: {
              type: String,
              default: "",
              trim: true
            }
          }
        ],
        notes: {
          type: String,
          default: "",
          trim: true
        }
      }
    ],
    notes: {
      type: String,
      default: "",
      trim: true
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

workoutLogSchema.index({ user: 1, date: -1 });

module.exports = mongoose.model("WorkoutLog", workoutLogSchema);
