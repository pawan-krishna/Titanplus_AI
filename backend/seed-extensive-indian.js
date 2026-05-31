const FoodDefinition = require("./src/models/FoodDefinition");
const mongoose = require("mongoose");
require("dotenv").config();

const extensiveIndianFoods = [
  // Staples & Breads
  { name: "Chapati", calories: 70, protein: 3, carbs: 15, fat: 0.4, serving: "1 piece" },
  { name: "Phulka", calories: 60, protein: 2.5, carbs: 13, fat: 0.3, serving: "1 piece" },
  { name: "Paratha (Plain)", calories: 150, protein: 4, carbs: 22, fat: 6, serving: "1 piece" },
  { name: "Aloo Paratha", calories: 280, protein: 5, carbs: 45, fat: 10, serving: "1 piece" },
  { name: "Paneer Paratha", calories: 320, protein: 12, carbs: 40, fat: 14, serving: "1 piece" },
  { name: "Poori", calories: 100, protein: 2, carbs: 12, fat: 5, serving: "1 piece" },
  { name: "Bhatura", calories: 210, protein: 5, carbs: 30, fat: 8, serving: "1 piece" },
  { name: "Kulcha", calories: 180, protein: 6, carbs: 35, fat: 4, serving: "1 piece" },
  { name: "Steamed Rice", calories: 130, protein: 2.5, carbs: 28, fat: 0.3, serving: "100g" },
  { name: "Jeera Rice", calories: 150, protein: 3, carbs: 30, fat: 2, serving: "100g" },

  // Curries & Dals
  { name: "Dal Makhani", calories: 250, protein: 8, carbs: 20, fat: 16, serving: "150g" },
  { name: "Yellow Dal Tadka", calories: 150, protein: 9, carbs: 20, fat: 4, serving: "150g" },
  { name: "Chana Masala", calories: 180, protein: 7, carbs: 25, fat: 6, serving: "150g" },
  { name: "Rajma Masala", calories: 200, protein: 9, carbs: 28, fat: 5, serving: "150g" },
  { name: "Chole", calories: 220, protein: 8, carbs: 30, fat: 7, serving: "150g" },
  { name: "Mixed Veg Curry", calories: 120, protein: 3, carbs: 12, fat: 8, serving: "150g" },
  { name: "Palak Paneer", calories: 220, protein: 12, carbs: 8, fat: 16, serving: "150g" },
  { name: "Mutter Paneer", calories: 240, protein: 11, carbs: 12, fat: 15, serving: "150g" },
  { name: "Kadai Paneer", calories: 260, protein: 13, carbs: 10, fat: 18, serving: "150g" },
  { name: "Paneer Butter Masala", calories: 350, protein: 12, carbs: 14, fat: 28, serving: "150g" },
  { name: "Bhindi Do Pyaza", calories: 140, protein: 3, carbs: 12, fat: 10, serving: "150g" },
  { name: "Aloo Gobi", calories: 150, protein: 3, carbs: 18, fat: 8, serving: "150g" },
  { name: "Baingan Bharta", calories: 130, protein: 3, carbs: 15, fat: 7, serving: "150g" },

  // Non-Veg
  { name: "Chicken Tikka Masala", calories: 300, protein: 25, carbs: 10, fat: 18, serving: "150g" },
  { name: "Chicken Curry (Home)", calories: 240, protein: 28, carbs: 6, fat: 12, serving: "200g" },
  { name: "Butter Chicken", calories: 380, protein: 22, carbs: 12, fat: 28, serving: "150g" },
  { name: "Chicken Biryani", calories: 450, protein: 25, carbs: 55, fat: 15, serving: "250g" },
  { name: "Mutton Biryani", calories: 550, protein: 28, carbs: 55, fat: 22, serving: "250g" },
  { name: "Egg Curry", calories: 210, protein: 14, carbs: 8, fat: 14, serving: "150g" },
  { name: "Fish Curry", calories: 180, protein: 24, carbs: 5, fat: 8, serving: "150g" },
  { name: "Tandoori Chicken", calories: 160, protein: 26, carbs: 2, fat: 6, serving: "100g" },

  // Breakfast & Snacks
  { name: "Idli", calories: 60, protein: 2, carbs: 12, fat: 0.3, serving: "1 piece" },
  { name: "Masala Dosa", calories: 350, protein: 6, carbs: 50, fat: 14, serving: "1 piece" },
  { name: "Plain Dosa", calories: 120, protein: 3, carbs: 22, fat: 2, serving: "1 piece" },
  { name: "Vada", calories: 140, protein: 3, carbs: 12, fat: 10, serving: "1 piece" },
  { name: "Upma", calories: 200, protein: 4, carbs: 35, fat: 5, serving: "150g" },
  { name: "Poha", calories: 250, protein: 5, carbs: 45, fat: 6, serving: "150g" },
  { name: "Dhokla", calories: 80, protein: 3, carbs: 12, fat: 2, serving: "1 piece" },
  { name: "Samosa", calories: 250, protein: 4, carbs: 25, fat: 14, serving: "1 piece" },
  { name: "Pav Bhaji", calories: 400, protein: 9, carbs: 55, fat: 16, serving: "1 plate" },
  { name: "Bhel Puri", calories: 180, protein: 3, carbs: 35, fat: 4, serving: "1 plate" },
  { name: "Papdi Chaat", calories: 250, protein: 5, carbs: 35, fat: 12, serving: "1 plate" },

  // Sweets
  { name: "Gulab Jamun", calories: 150, protein: 2, carbs: 25, fat: 7, serving: "1 piece" },
  { name: "Rasgulla", calories: 100, protein: 3, carbs: 22, fat: 1, serving: "1 piece" },
  { name: "Jalebi", calories: 150, protein: 1, carbs: 30, fat: 4, serving: "1 piece" },
  { name: "Kheer", calories: 250, protein: 6, carbs: 35, fat: 10, serving: "150g" },
  { name: "Gajar Halwa", calories: 350, protein: 5, carbs: 45, fat: 20, serving: "100g" }
];

async function seedExtensiveIndian() {
  try {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/fitpulse");
    console.log("Connected to MongoDB");

    console.log("Seeding " + extensiveIndianFoods.length + " Indian items...");
    for (const food of extensiveIndianFoods) {
      await FoodDefinition.findOneAndUpdate(
        { name: food.name },
        { ...food, isCustom: false },
        { upsert: true, new: true }
      );
    }

    console.log("Seeding complete.");
    process.exit(0);
  } catch (error) {
    console.error("Seeding failed:", error);
    process.exit(1);
  }
}

seedExtensiveIndian();
