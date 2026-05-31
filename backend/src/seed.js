require("dotenv").config();

const connectDB = require("./config/db");
const ExerciseDefinition = require("./models/ExerciseDefinition");
const FoodLog = require("./models/FoodLog");
const User = require("./models/User");
const WaterLog = require("./models/WaterLog");
const WeightLog = require("./models/WeightLog");
const WorkoutLog = require("./models/WorkoutLog");

const defaultExercises = [
  // Chest
  { 
    name: "Barbell Bench Press", 
    muscleGroup: "chest", 
    equipment: "barbell",
    instructions: [
      "Lie on a flat bench with your feet flat on the floor.",
      "Grip the bar with hands slightly wider than shoulder-width.",
      "Lower the bar slowly to the middle of your chest.",
      "Push the bar back up until your arms are fully extended.",
      "Keep your shoulder blades retracted throughout the lift."
    ],
    imageUrl: "https://images.pexels.com/photos/3837781/pexels-photo-3837781.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  { 
    name: "Incline Dumbbell Press", 
    muscleGroup: "chest", 
    equipment: "dumbbell",
    instructions: [
      "Set a bench to a 30-45 degree incline.",
      "Hold dumbbells above your chest with arms extended.",
      "Lower the weights to the sides of your upper chest.",
      "Press the dumbbells back up to the starting position.",
      "Focus on the contraction in your upper pectoral muscles."
    ],
    imageUrl: "https://images.pexels.com/photos/4162489/pexels-photo-4162489.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  
  // Back
  { 
    name: "Deadlift (Conventional)", 
    muscleGroup: "back", 
    equipment: "barbell",
    instructions: [
      "Stand with feet hip-width apart, shins close to the bar.",
      "Bend at the hips and knees to grip the bar.",
      "Ensure your back is flat and chest is up.",
      "Stand up by extending hips and knees simultaneously.",
      "Keep the bar close to your body throughout the movement."
    ],
    imageUrl: "https://images.pexels.com/photos/841130/pexels-photo-841130.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  { 
    name: "Lat Pulldown (Wide Grip)", 
    muscleGroup: "back", 
    equipment: "machine",
    instructions: [
      "Sit at the pulldown machine and adjust the knee pad.",
      "Grip the bar with a wide overhand grip.",
      "Pull the bar down to your upper chest by driving elbows down.",
      "Squeeze your lats at the bottom of the movement.",
      "Slowly return the bar to the starting position."
    ],
    imageUrl: "https://images.pexels.com/photos/4162485/pexels-photo-4162485.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  
  // Shoulders
  { 
    name: "Overhead Barbell Press", 
    muscleGroup: "shoulders", 
    equipment: "barbell",
    instructions: [
      "Stand with feet shoulder-width apart, bar resting on upper chest.",
      "Press the bar directly overhead until arms are locked.",
      "Keep your core tight and do not arch your back.",
      "Lower the bar back to your chest with control.",
      "Breathe out as you press up, in as you lower down."
    ],
    imageUrl: "https://images.pexels.com/photos/4162489/pexels-photo-4162489.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    name: "Dumbbell Lateral Raise",
    muscleGroup: "shoulders",
    equipment: "dumbbell",
    instructions: [
      "Stand tall with dumbbells at your sides.",
      "Raise your arms out to the sides with a slight bend in elbows.",
      "Stop when your arms are parallel to the floor.",
      "Lower the weights back down slowly.",
      "Lead with your elbows and avoid swinging."
    ],
    imageUrl: "https://images.pexels.com/photos/4162544/pexels-photo-4162544.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  
  // Legs
  { 
    name: "Barbell Back Squat", 
    muscleGroup: "legs", 
    equipment: "barbell",
    instructions: [
      "Place the barbell across your upper back (traps).",
      "Stand with feet slightly wider than shoulder-width.",
      "Lower your hips as if sitting back into a chair.",
      "Keep your chest up and core engaged.",
      "Drive back up through your heels to the starting position."
    ],
    imageUrl: "https://images.pexels.com/photos/4162451/pexels-photo-4162451.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    name: "Leg Press",
    muscleGroup: "legs",
    equipment: "machine",
    instructions: [
      "Sit on the machine and place feet hip-width apart on the platform.",
      "Lower the platform until your knees are at a 90-degree angle.",
      "Push the platform back up without locking your knees.",
      "Maintain contact between your lower back and the seat.",
      "Control the weight throughout the entire range of motion."
    ],
    imageUrl: "https://images.pexels.com/photos/4162484/pexels-photo-4162484.jpeg?auto=compress&cs=tinysrgb&w=600"
  },

  // Arms
  { 
    name: "Standing Barbell Curl", 
    muscleGroup: "biceps", 
    equipment: "barbell",
    instructions: [
      "Stand with feet hip-width apart, holding a barbell with palms up.",
      "Keep your elbows tucked into your sides.",
      "Curl the bar up towards your shoulders.",
      "Squeeze your biceps hard at the top.",
      "Lower the bar back down with full control."
    ],
    imageUrl: "https://images.pexels.com/photos/3838389/pexels-photo-3838389.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  { 
    name: "Tricep Pushdown (Cables)", 
    muscleGroup: "triceps", 
    equipment: "cables",
    instructions: [
      "Attach a straight bar or rope to a high pulley.",
      "Grip the attachment and pull it down to chest level.",
      "Push the bar down until your arms are fully extended.",
      "Keep your elbows stationary at your sides.",
      "Squeeze your triceps at the bottom of the movement."
    ],
    imageUrl: "https://images.pexels.com/photos/176782/pexels-photo-176782.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    name: "Seated Dumbbell Curl",
    muscleGroup: "biceps",
    equipment: "dumbbell",
    instructions: [
      "Sit on a bench with a back support.",
      "Hold dumbbells with palms facing forward.",
      "Curl the weights up while keeping elbows fixed.",
      "Lower slowly and repeat."
    ],
    imageUrl: "https://images.pexels.com/photos/3838389/pexels-photo-3838389.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  {
    name: "Plank",
    muscleGroup: "abs",
    equipment: "bodyweight",
    instructions: [
      "Assume a push-up position but rest on your forearms.",
      "Keep your body in a straight line from head to heels.",
      "Engage your core and hold the position.",
      "Do not let your hips sag or hike up."
    ],
    imageUrl: "https://images.pexels.com/photos/4162451/pexels-photo-4162451.jpeg?auto=compress&cs=tinysrgb&w=600"
  }
];

async function seed() {
  await connectDB();

  console.log("Cleaning database...");
  await ExerciseDefinition.deleteMany({}); // Delete ALL to prevent duplicates
  await ExerciseDefinition.insertMany(defaultExercises);

  const email = "commander@titanpulse.ai";
  const oldUser = await User.findOne({ email });

  if (oldUser) {
    await Promise.all([
      FoodLog.deleteMany({ user: oldUser._id }),
      WaterLog.deleteMany({ user: oldUser._id }),
      WeightLog.deleteMany({ user: oldUser._id }),
      WorkoutLog.deleteMany({ user: oldUser._id }),
      User.deleteOne({ _id: oldUser._id })
    ]);
  }

  console.log("Creating demo user...");
  const user = await User.create({
    name: "Demo User",
    email,
    password: "password123",
    heightCm: 172,
    weightKg: 76,
    targetWeightKg: 70,
    primaryGoal: "lose_weight",
    activityLevel: "moderate",
    dailyCalorieGoal: 1900,
    dailyProteinGoal: 130,
    dailyCarbGoal: 190,
    dailyFatGoal: 60,
    dailyWaterGoalMl: 3000,
    splitPreference: "auto",
    availableDays: 4,
    trainingExperience: "intermediate",
    dietPreference: "veg",
    activeCoachPlan: {
      recommendationLabel: "Lean Bulk Protocol",
      rationale: "Analysis indicates low body fat with moderate muscle mass. Prioritizing growth while minimizing fat gain.",
      calorieTarget: 2600,
      proteinGrams: 160,
      carbsGrams: 300,
      fatGrams: 80,
      dietPlan: {
        summary: "Focus on high quality protein and complex carbohydrates around training windows.",
        mealRules: ["Eat 4-5 meals per day", "Post-workout: 40g Protein + 60g Carbs", "1 Gallon of water daily"],
        sampleDay: [
          { meal: "Breakfast", foods: "100g Oats, 250ml Milk, 30g Whey, 1 Banana", macros: "650 kcal / 35g P / 70g C / 22g F" },
          { meal: "Lunch", foods: "200g Paneer, 150g Rice, 100g Broccoli", macros: "550 kcal / 50g P / 65g C / 8g F" }
        ]
      }
    }
  });

  await Promise.all([
    FoodLog.create({
      user: user._id,
      mealType: "breakfast",
      name: "Raw Oats",
      serving: "100g",
      calories: 389,
      protein: 17,
      carbs: 66,
      fat: 7
    }),
    WorkoutLog.create({
      user: user._id,
      type: "strength",
      title: "Upper Body Power",
      durationMinutes: 45,
      caloriesBurned: 280
    }),
    WaterLog.create({
      user: user._id,
      amountMl: 750
    }),
    WeightLog.create({
      user: user._id,
      weightKg: 76
    })
  ]);

  console.log("Seed complete");
  console.log("Email: commander@titanpulse.ai");
  console.log("Password: password123");
  process.exit(0);
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
