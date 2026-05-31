const express = require("express");
const { getAiInsight, getDashboard, getWeightTrend, getExpenditure } = require("../controllers/dashboardController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.get("/", protect, getDashboard);
router.get("/ai-insight", protect, getAiInsight);
router.get("/weight-trend", protect, getWeightTrend);
router.get("/expenditure", protect, getExpenditure);

module.exports = router;

