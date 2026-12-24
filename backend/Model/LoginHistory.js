const mongoose = require("mongoose");

const LoginHistorySchema = new mongoose.Schema(
  {
    uid: { type: String, index: true },
    email: { type: String, index: true },
    browser: String,
    browserVersion: String,
    os: String,
    deviceType: { type: String, enum: ["desktop", "laptop", "tablet", "mobile", "unknown"], default: "desktop" },
    deviceModel: String,
    ipAddress: String,
    location: { type: String, default: "Unknown" },
    status: {
      type: String,
      enum: ["success", "failed", "blocked_time_window", "otp_required"],
      default: "success",
    },
    otpVerified: { type: Boolean, default: false },
    isNewEnvironment: { type: Boolean, default: false },
    sessionId: { type: String, index: true },
    isActiveSession: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("LoginHistory", LoginHistorySchema);
