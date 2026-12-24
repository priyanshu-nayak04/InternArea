const mongoose = require("mongoose");

const TrustedDeviceSchema = new mongoose.Schema({
  fingerprint: { type: String, required: true },
  browser: String,
  os: String,
  deviceType: String,
  ipAddress: String,
  trustedAt: { type: Date, default: Date.now },
});

const UserProfileSchema = new mongoose.Schema(
  {
    uid: { type: String, required: true, unique: true, index: true },
    email: { type: String, lowercase: true, trim: true, index: true },
    phoneNumber: { type: String, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    username: { type: String, unique: true, sparse: true, lowercase: true, trim: true, index: true },
    photo: { type: String, default: "" },
    passwordHash: { type: String, default: "" },
    mustChangePassword: { type: Boolean, default: false },
    preferredLanguage: {
      type: String,
      enum: ["en", "es", "hi", "pt", "zh", "fr"],
      default: "en",
    },
    friends: [{ type: String }],
    followers: [{ type: String }],
    following: [{ type: String }],
    subscription: {
      plan: { type: String, enum: ["free", "bronze", "silver", "gold"], default: "free" },
      status: { type: String, enum: ["active", "cancelled", "expired"], default: "active" },
      startDate: { type: Date, default: Date.now },
      renewalDate: { type: Date, default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
      monthlyQuota: { type: Number, default: 1 },
      usedQuota: { type: Number, default: 0 },
      isUnlimited: { type: Boolean, default: false },
    },
    defaultResumeId: { type: mongoose.Schema.Types.ObjectId, ref: "Resume", default: null },
    trustedDevices: [TrustedDeviceSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("UserProfile", UserProfileSchema);
