const express = require("express");
const { getMe, login, register, updateMe, googleLogin } = require("../controllers/authController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/google", googleLogin);
router.get("/me", protect, getMe);
router.put("/me", protect, updateMe);

module.exports = router;

