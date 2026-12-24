const mongoose = require("mongoose");

const OtpRecordSchema = new mongoose.Schema(
  {
    identifier: { type: String, required: true, index: true },
    uid: { type: String, index: true },
    sessionId: { type: String, index: true, default: null },
    purpose: {
      type: String,
      enum: ["forgot_password", "french_language", "resume_builder", "chrome_login", "unrecognized_device"],
      required: true,
    },
    otpHash: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: true },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },
    resendCount: { type: Number, default: 0 },
    verified: { type: Boolean, default: false },
    used: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("OtpRecord", OtpRecordSchema);
