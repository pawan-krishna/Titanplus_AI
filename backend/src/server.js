require("dotenv").config();

const cors = require("cors");
const express = require("express");
const rateLimit = require("express-rate-limit");
const helmet = require("helmet");
const morgan = require("morgan");
const connectDB = require("./config/db");
const aiRoutes = require("./routes/aiRoutes");
const authRoutes = require("./routes/authRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const foodRoutes = require("./routes/foodRoutes");
const workoutRoutes = require("./routes/workoutRoutes");
const logRoutes = require("./routes/logRoutes");
const squadRoutes = require("./routes/squadRoutes");
const { errorHandler, notFound } = require("./middleware/errorHandler");

const app = express();

function corsOrigin(origin, callback) {
  const allowedOrigin = process.env.CLIENT_ORIGIN || "*";

  if (allowedOrigin === "*" || !origin) {
    callback(null, true);
    return;
  }

  const allowed = allowedOrigin.split(",").map((item) => item.trim());
  callback(null, allowed.includes(origin));
}

app.use(helmet());
app.use(
  cors({
    origin: corsOrigin,
    credentials: true
  })
);
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false
  })
);

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "titanpulse-ai-backend"
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/food", foodRoutes);
app.use("/api/workout-tracker", workoutRoutes);
app.use("/api/logs", logRoutes);
app.use("/api/squads", squadRoutes);

app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(port, () => {
      console.log(`API running on port ${port}`);
    });
  })
  .catch((error) => {
    console.error("Failed to start server");
    console.error(error);
    process.exit(1);
  });

module.exports = app;
