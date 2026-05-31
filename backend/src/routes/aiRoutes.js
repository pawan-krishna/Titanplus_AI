const express = require("express");
const { 
  generateBodyCoachPlan, 
  scanFoodImage, 
  analyzeExerciseForm, 
  chatWithAssistant 
} = require("../controllers/aiController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.post("/food-scan", protect, scanFoodImage);
router.post("/body-coach", protect, generateBodyCoachPlan);
router.post("/form-check", protect, analyzeExerciseForm);
router.post("/assistant", protect, chatWithAssistant);

module.exports = router;
