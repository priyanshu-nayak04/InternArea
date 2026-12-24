
require("dotenv").config();

const bodyparser = require("body-parser");
const express = require("express");
const cors = require("cors");
const connectDB = require("./db");
const router = require("./Routes/index");
const { rateLimit } = require("express-rate-limit");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true
}));

app.use(bodyparser.json({ limit: "50mb" }));
app.use(bodyparser.urlencoded({
  extended: true,
  limit: "50mb"
}));

app.use(express.json());

// Rate limiter
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false
});

app.use("/api", apiLimiter);

// Home route
app.get("/", (req, res) => {
  res.send("hello this is internsuf backend");
});

// API routes
app.use("/api", router);

// Start server after database connection


const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

  } catch (error) {
    console.error("Server startup failed:", error.message);
  }
};

startServer();
