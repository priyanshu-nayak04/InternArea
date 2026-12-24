const mongoose = require("mongoose");

const CompanySchema = new mongoose.Schema(
  {
    ownerUid: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    logo: { type: String, default: "" },
    description: { type: String, required: true },
    website: { type: String, default: "" },
    officialEmail: { type: String, required: true, lowercase: true, trim: true },
    registrationNumber: { type: String, default: "" },
    location: { type: String, default: "" },
    industry: { type: String, default: "" },
    verificationDocuments: [{ name: String, url: String }],
    recruiters: [{ name: String, email: String, role: String }],
    verificationStatus: {
      type: String,
      enum: ["pending", "approved", "rejected", "suspended", "needs_info"],
      default: "pending",
      index: true,
    },
    verificationNotes: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Company", CompanySchema);
