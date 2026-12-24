const mongoose = require("mongoose");

const QuestionSchema = new mongoose.Schema({
  type: { type: String, enum: ["mcq", "coding"], default: "mcq" },
  prompt: { type: String, required: true },
  options: [String],
  correctAnswer: { type: String, required: true },
  points: { type: Number, default: 10 },
});

const SkillAssessmentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    category: {
      type: String,
      enum: ["Programming", "DSA", "DBMS", "OS", "CN", "Aptitude", "Communication", "Domain"],
      required: true,
    },
    description: { type: String, default: "" },
    timeLimitMinutes: { type: Number, default: 20 },
    questions: [QuestionSchema],
    createdByCompanyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company", default: null },
    assignedUids: [{ type: String }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SkillAssessment", SkillAssessmentSchema);
