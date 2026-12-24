const mongoose = require("mongoose");

const PasswordResetHistorySchema = new mongoose.Schema(
  {
    uid: { type: String, index: true },
    identifier: { type: String, required: true, index: true },
    resetMethod: { type: String, enum: ["email", "mobile"], required: true },
    ipAddress: String,
    browser: String,
    device: String,
    verificationStatus: {
      type: String,
      enum: ["pending", "verified", "failed", "expired"],
      default: "pending",
    },
    tempPasswordGenerated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PasswordResetHistory", PasswordResetHistorySchema);
