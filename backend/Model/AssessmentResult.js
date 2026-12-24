const mongoose = require("mongoose");

const AssessmentResultSchema = new mongoose.Schema(
  {
    uid: { type: String, required: true, index: true },
    assessmentId: { type: mongoose.Schema.Types.ObjectId, ref: "SkillAssessment", required: true },
    startedAt: { type: Date, required: true },
    submittedAt: { type: Date, default: Date.now },
    answers: [{ questionId: String, response: String }],
    score: { type: Number, default: 0 },
    totalPoints: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    timedOut: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AssessmentResult", AssessmentResultSchema);
