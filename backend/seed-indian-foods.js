const FoodDefinition = require("./src/models/FoodDefinition");
const mongoose = require("mongoose");
require("dotenv").config();

const indianFoods = [
  { name: "Chicken Tikka", calories: 150, protein: 25, carbs: 4, fat: 4, serving: "100g" },
  { name: "Paneer Tikka", calories: 250, protein: 18, carbs: 6, fat: 18, serving: "100g" },
  { name: "Dal Tadka", calories: 180, protein: 9, carbs: 24, fat: 6, serving: "150g" },
  { name: "Butter Chicken", calories: 350, protein: 22, carbs: 12, fat: 24, serving: "150g" },
  { name: "Roti (Whole Wheat)", calories: 85, protein: 3, carbs: 18, fat: 0.5, serving: "1 piece" },
  { name: "Naan", calories: 260, protein: 8, carbs: 45, fat: 6, serving: "1 piece" },
  { name: "Chicken Biryani", calories: 400, protein: 25, carbs: 45, fat: 12, serving: "200g" },
  { name: "Masala Dosa", calories: 350, protein: 6, carbs: 50, fat: 14, serving: "1 piece" },
  { name: "Idli", calories: 120, protein: 4, carbs: 25, fat: 0.5, serving: "2 pieces" },
  { name: "Chole Bhature", calories: 600, protein: 15, carbs: 80, fat: 25, serving: "1 plate" },
  { name: "Palak Paneer", calories: 220, protein: 12, carbs: 8, fat: 16, serving: "150g" },
  { name: "Aloo Gobi", calories: 150, protein: 3, carbs: 18, fat: 8, serving: "150g" },
  { name: "Rajma Chawal", calories: 350, protein: 12, carbs: 60, fat: 6, serving: "200g" },
  { name: "Egg Curry", calories: 250, protein: 14, carbs: 8, fat: 18, serving: "150g" },
  { name: "Tandoori Chicken", calories: 160, protein: 26, carbs: 2, fat: 6, serving: "100g" },
  { name: "Samosa", calories: 250, protein: 4, carbs: 30, fat: 12, serving: "1 piece" },
  { name: "Poha", calories: 250, protein: 5, carbs: 45, fat: 6, serving: "150g" },
  { name: "Upma", calories: 200, protein: 4, carbs: 35, fat: 5, serving: "150g" },
  { name: "Chicken Curry (Home style)", calories: 280, protein: 30, carbs: 8, fat: 14, serving: "200g" },
  { name: "Fish Curry", calories: 220, protein: 25, carbs: 5, fat: 10, serving: "200g" }
];

async function seedIndianFoods() {
  try {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/fitpulse");
    console.log("Connected to MongoDB");

    console.log("Adding Indian foods...");
    for (const food of indianFoods) {
      await FoodDefinition.findOneAndUpdate(
        { name: food.name },
        { ...food, isCustom: false },
        { upsert: true, new: true }
      );
    }

    console.log("Seeded " + indianFoods.length + " Indian dishes.");
    process.exit(0);
  } catch (error) {
    console.error("Seeding failed:", error);
    process.exit(1);
  }
}

seedIndianFoods();
