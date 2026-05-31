const jwt = require("jsonwebtoken");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const { getJwtSecret } = require("../utils/env");

const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    res.status(401);
    throw new Error("Not authorized. Missing token.");
  }

  // Support for Local Guest Mode (No Login)
  if (token === "local_guest_token") {
    let guest = await User.findOne({ email: "guest@titanpulse.local" });
    if (!guest) {
      guest = await User.create({
        name: "Guest",
        email: "guest@titanpulse.local",
        password: "local_guest_password_secure_bypass"
        // weightKg omitted: stays undefined so it triggers Onboarding but passes Mongoose validation
      });
    }
    req.user = guest;
    return next();
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.id);

    if (!user) {
      res.status(401);
      throw new Error("Not authorized. User no longer exists.");
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401);
    throw new Error(error.message || "Not authorized.");
  }
});

module.exports = {
  protect
};
