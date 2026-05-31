const ExerciseDefinition = require("../models/ExerciseDefinition");
const Routine = require("../models/Routine");
const WorkoutLog = require("../models/WorkoutLog");
const asyncHandler = require("../utils/asyncHandler");
const { callAIJson } = require("./aiController");

// --- UTILS ---
const openAIImagePart = (image) => ({
  type: "image_url",
  image_url: {
    url: `data:${image.mimeType};base64,${image.imageBase64}`
  }
});

const geminiImagePart = (image) => ({
  inlineData: {
    data: image.imageBase64,
    mimeType: image.mimeType
  }
});

const getExercises = asyncHandler(async (req, res) => {
  const query = {
    $or: [{ isCustom: false }, { user: req.user._id }]
  };

  if (req.query.search) {
    query.name = { $regex: req.query.search, $options: "i" };
  }

  if (req.query.muscleGroup) {
    query.muscleGroup = req.query.muscleGroup;
  }

  const exercises = await ExerciseDefinition.find(query).sort({ name: 1 });
  res.json({ exercises });
});

const getRoutines = asyncHandler(async (req, res) => {
  const routines = await Routine.find({ user: req.user._id })
    .populate("exercises.exercise")
    .sort({ updatedAt: -1 });
  res.json({ routines });
});

const createRoutine = asyncHandler(async (req, res) => {
  if (!req.body.name) {
    res.status(400);
    throw new Error("Routine name is required.");
  }

  const routine = await Routine.create({
    user: req.user._id,
    name: req.body.name,
    description: req.body.description || "",
    exercises: req.body.exercises || []
  });

  res.status(201).json({ routine });
});

const deleteRoutine = asyncHandler(async (req, res) => {
  const routine = await Routine.findOneAndDelete({ _id: req.params.id, user: req.user._id });

  if (!routine) {
    res.status(404);
    throw new Error("Routine not found.");
  }

  res.json({ message: "Routine deleted." });
});

const generateAiRoutine = asyncHandler(async (req, res) => {
  const photos = Array.isArray(req.body.photos) ? req.body.photos : [];
  const profile = req.body.profile || {};
  const user = req.user;

  const profilePrompt = `
    TASK: GENERATE A PROFESSIONAL PERFORMANCE TRAINING ROUTINE
    
    USER METRICS:
    - Weight: ${user.weightKg}kg
    - Height: ${user.heightCm}cm
    - Age: ${profile.age || user.age || "Unknown"}
    - Training Experience: ${profile.trainingExperience || "intermediate"}
    - Goal: ${profile.goalPreference || "recomp"}
    - Weekly Frequency: ${profile.availableDays || 4} days per week
    - Preferred Split: ${profile.splitPreference || "Auto-Detect"}
    
    ANALYSIS INSTRUCTIONS:
    1. Analyze the 4-way photos (if provided) and user metrics.
    2. Determine the OPTIMAL training split based on their weekly frequency:
       - 2-3 days: Full Body
       - 4 days: Upper/Lower or 4-Day Split
       - 5-6 days: PPL (Push/Pull/Legs) or Arnold Split
    3. Select one SPECIFIC day from that split (e.g., "Leg Day" or "Upper A") to generate.
    4. Ensure exercise selection addresses weak points visible in the photos or indicated by metrics.
    5. Ensure volume (sets/reps) is appropriate for the user's experience level.
  `;

  const openAIContent = [{ type: "text", text: profilePrompt }];
  const geminiParts = [{ text: profilePrompt }];

  photos.slice(0, 4).forEach((photo) => {
    openAIContent.push(openAIImagePart(photo));
    geminiParts.push(geminiImagePart(photo));
  });

  const aiResponse = await callAIJson({
    instructions: "You are a Golu AI Specialist. You design world-class hypertrophy and performance programs. You MUST analyze metrics and photos to provide a tailored workout. YOUR RESPONSE MUST BE VALID JSON.",
    openAIContent,
    geminiParts,
    schema: {
      type: "OBJECT",
      properties: {
        splitType: { type: "STRING" },
        routineName: { type: "STRING" },
        rationale: { type: "STRING" },
        exercises: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              exerciseName: { type: "STRING" },
              sets: {
                type: "ARRAY",
                items: {
                  type: "OBJECT",
                  properties: {
                    reps: { type: "NUMBER" },
                    weightKg: { type: "NUMBER" },
                    restSeconds: { type: "NUMBER" }
                  },
                  required: ["reps", "weightKg", "restSeconds"]
                }
              },
              notes: { type: "STRING" }
            },
            required: ["exerciseName", "sets", "notes"]
          }
        }
      },
      required: ["splitType", "routineName", "rationale", "exercises"]
    },
    schemaName: "workout_routine",
    maxOutputTokens: 2000
  });

  const rawRoutine = aiResponse.result;

  // Map AI exercise names to DB exercise definitions
  const exercisesWithIds = await Promise.all(
    rawRoutine.exercises.map(async (ex) => {
      if (!ex.exerciseName) return null;

      // Find closest match or create/use fallback
      let definition = await ExerciseDefinition.findOne({ 
        name: { $regex: new RegExp(`^${ex.exerciseName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") } 
      });

      if (!definition) {
        definition = await ExerciseDefinition.findOne({
          name: { $regex: new RegExp(ex.exerciseName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }
        });
      }

      // If still not found, we create a temporary custom one to avoid losing the AI's data
      if (!definition) {
        try {
          definition = await ExerciseDefinition.create({
            name: ex.exerciseName,
            muscleGroup: "other",
            equipment: "other",
            isCustom: true,
            user: req.user._id
          });
        } catch (createErr) {
          // If creation fails (e.g. duplicate from parallel request), find it again
          definition = await ExerciseDefinition.findOne({ name: ex.exerciseName });
        }
      }

      if (!definition) return null;

      return {
        exercise: definition._id,
        sets: Array.isArray(ex.sets) ? ex.sets : [],
        notes: ex.notes || ""
      };
    })
  );

  const routine = await Routine.create({
    user: req.user._id,
    name: `${rawRoutine.splitType || "Routine"}: ${rawRoutine.routineName || "Custom"}`,
    description: rawRoutine.rationale || "",
    exercises: exercisesWithIds.filter(e => e !== null)
  });

  res.status(201).json({ routine });
});

module.exports = {
  getExercises,
  getRoutines,
  createRoutine,
  deleteRoutine,
  generateAiRoutine
};
