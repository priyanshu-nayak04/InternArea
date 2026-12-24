const mongoose = require("mongoose");

const ResumeSchema = new mongoose.Schema(
  {
    uid: { type: String, required: true, index: true },
    title: { type: String, default: "My Resume" },
    template: { type: String, enum: ["modern", "classic", "minimal", "executive"], default: "modern" },
    theme: {
      primaryColor: { type: String, default: "#2563eb" },
      fontFamily: { type: String, default: "helvetica" },
      layout: { type: String, default: "single-column" },
    },
    personalInfo: {
      fullName: String,
      email: String,
      phone: String,
      location: String,
      photo: String,
    },
    careerObjective: String,
    education: [
      {
        institution: String,
        degree: String,
        field: String,
        startYear: String,
        endYear: String,
        grade: String,
      },
    ],
    skills: [String],
    experience: [
      {
        company: String,
        role: String,
        duration: String,
        description: String,
      },
    ],
    projects: [
      {
        name: String,
        description: String,
        link: String,
      },
    ],
    certifications: [
      {
        name: String,
        issuer: String,
        year: String,
      },
    ],
    achievements: [String],
    languages: [String],
    socialLinks: {
      linkedin: String,
      github: String,
      portfolio: String,
    },
    references: [
      {
        name: String,
        designation: String,
        contact: String,
      },
    ],
    isDefault: { type: Boolean, default: false },
    paymentTransactionId: { type: mongoose.Schema.Types.ObjectId, ref: "PaymentTransaction" },
    downloadHistory: [
      {
        downloadedAt: { type: Date, default: Date.now },
        ipAddress: String,
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Resume", ResumeSchema);
