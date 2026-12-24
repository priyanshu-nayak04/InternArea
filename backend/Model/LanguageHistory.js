const mongoose = require("mongoose");

const LanguageHistorySchema = new mongoose.Schema(
  {
    uid: { type: String, required: true, index: true },
    previousLanguage: String,
    selectedLanguage: { type: String, enum: ["en", "es", "hi", "pt", "zh", "fr"], required: true },
    ipAddress: String,
    browser: String,
    device: String,
    otpVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("LanguageHistory", LanguageHistorySchema);
