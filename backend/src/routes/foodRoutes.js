const express = require("express");
const { searchFood, scanBarcode, createFood, getFrequentFoods } = require("../controllers/foodController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.use(protect);
router.get("/search", searchFood);
router.get("/frequent", getFrequentFoods);
router.get("/barcode/:barcode", scanBarcode);
router.post("/", createFood);

module.exports = router;
