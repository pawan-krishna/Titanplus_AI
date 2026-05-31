const FoodDefinition = require("./src/models/FoodDefinition");
const mongoose = require("mongoose");
require("dotenv").config();

const moreIndianFoods = [
  { name: "Sambar", calories: 120, protein: 5, carbs: 18, fat: 3, serving: "150ml" },
  { name: "Vada", calories: 150, protein: 4, carbs: 15, fat: 8, serving: "1 piece" },
  { name: "Pav Bhaji", calories: 450, protein: 10, carbs: 60, fat: 18, serving: "1 plate" },
  { name: "Bhel Puri", calories: 180, protein: 3, carbs: 35, fat: 4, serving: "100g" },
  { name: "Gulab Jamun", calories: 150, protein: 2, carbs: 25, fat: 6, serving: "1 piece" },
  { name: "Jalebi", calories: 200, protein: 1, carbs: 40, fat: 4, serving: "1 piece" },
  { name: "Lassi (Sweet)", calories: 250, protein: 6, carbs: 40, fat: 8, serving: "250ml" },
  { name: "Chicken Curry (Butter)", calories: 350, protein: 22, carbs: 10, fat: 25, serving: "150g" },
  { name: "Mutton Biryani", calories: 450, protein: 28, carbs: 45, fat: 18, serving: "200g" },
  { name: "Aloo Paratha", calories: 280, protein: 5, carbs: 45, fat: 10, serving: "1 piece" },
  { name: "Gajar ka Halwa", calories: 300, protein: 4, carbs: 45, fat: 12, serving: "100g" },
  { name: "Khichdi", calories: 200, protein: 6, carbs: 35, fat: 4, serving: "200g" },
  { name: "Dhokla", calories: 160, protein: 6, carbs: 25, fat: 4, serving: "2 pieces" },
  { name: "Khaman", calories: 170, protein: 5, carbs: 28, fat: 5, serving: "2 pieces" },
  { name: "Chicken Korma", calories: 320, protein: 24, carbs: 8, fat: 22, serving: "150g" },
  { name: "Rogan Josh", calories: 380, protein: 26, carbs: 10, fat: 28, serving: "150g" },
  { name: "Tandoori Roti", calories: 110, protein: 4, carbs: 22, fat: 0.5, serving: "1 piece" },
  { name: "Missi Roti", calories: 150, protein: 6, carbs: 25, fat: 3, serving: "1 piece" },
  { name: "Bhindi Masala", calories: 140, protein: 3, carbs: 15, fat: 8, serving: "150g" },
  { name: "Baingan Bharta", calories: 160, protein: 4, carbs: 18, fat: 9, serving: "150g" }
];

async function seedMoreIndianFoods() {
  try {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/fitpulse");
    console.log("Connected to MongoDB");

    console.log("Adding more Indian foods...");
    for (const food of moreIndianFoods) {
      await FoodDefinition.findOneAndUpdate(
        { name: food.name },
        { ...food, isCustom: false },
        { upsert: true, new: true }
      );
    }

    console.log("Seeded " + moreIndianFoods.length + " more Indian dishes.");
    process.exit(0);
  } catch (error) {
    console.error("Seeding failed:", error);
    process.exit(1);
  }
}

seedMoreIndianFoods();
