const FoodDefinition = require("./src/models/FoodDefinition");
const mongoose = require("mongoose");
require("dotenv").config();

const indianStaples = [
  { name: "Cooked White Rice", calories: 130, protein: 2.7, carbs: 28, fat: 0.3, serving: "100g" },
  { name: "White Rice (Cooked)", calories: 130, protein: 2.7, carbs: 28, fat: 0.3, serving: "100g" },
  { name: "Brown Rice (Cooked)", calories: 110, protein: 2.6, carbs: 23, fat: 0.9, serving: "100g" },
  { name: "Basmati Rice (Cooked)", calories: 120, protein: 3, carbs: 25, fat: 0.5, serving: "100g" },
  { name: "Boiled Rice", calories: 130, protein: 2.5, carbs: 28, fat: 0.3, serving: "100g" },
  { name: "Cooked Brown Rice", calories: 110, protein: 2.6, carbs: 23, fat: 0.9, serving: "100g" },
  { name: "Arhar Dal (Cooked)", calories: 110, protein: 7, carbs: 18, fat: 1.5, serving: "100g" },
  { name: "Moong Dal (Cooked)", calories: 105, protein: 7, carbs: 19, fat: 1, serving: "100g" },
  { name: "Masoor Dal (Cooked)", calories: 115, protein: 9, carbs: 20, fat: 0.8, serving: "100g" },
  { name: "Roti (Whole Wheat)", calories: 75, protein: 3, carbs: 15, fat: 0.5, serving: "1 piece" },
  { name: "Cooked Paneer", calories: 265, protein: 18, carbs: 1, fat: 20, serving: "100g" }
];

async function seedStaples() {
  try {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/fitpulse");
    console.log("Connected to MongoDB for Staples Seeding");

    for (const food of indianStaples) {
      await FoodDefinition.findOneAndUpdate(
        { name: food.name },
        { ...food, isCustom: false },
        { upsert: true, new: true }
      );
    }

    console.log(`✅ Successfully added ${indianStaples.length} Indian Staples to the local database.`);
    process.exit(0);
  } catch (error) {
    console.error("Seeding failed:", error);
    process.exit(1);
  }
}

seedStaples();
