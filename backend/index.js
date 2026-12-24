
require("dotenv").config();

const bodyparser = require("body-parser");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const connectDB = require("./db");
const router = require("./Routes/index");
const { rateLimit } = require("express-rate-limit");

const app = express();
const PORT = process.env.PORT || 5000;

app.set("trust proxy", 1);
app.use(helmet());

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
  res.send("hello this is internsurf backend");
});
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", service: "internsurf-backend", timestamp: new Date().toISOString() });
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
