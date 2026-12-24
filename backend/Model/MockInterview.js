const mongoose = require("mongoose");

const MockInterviewSchema = new mongoose.Schema(
  {
    uid: { type: String, required: true, index: true },
    category: {
      type: String,
      enum: ["technical", "hr", "company", "resume", "job_description"],
      required: true,
    },
    topic: { type: String, required: true },
    targetRole: { type: String, default: "Software Developer" },
    mode: { type: String, enum: ["text", "voice", "video", "coding"], default: "text" },
    questions: [
      {
        question: String,
        answer: { type: String, default: "" },
        code: { type: String, default: "" },
        language: { type: String, default: "" },
      },
    ],
    evaluation: {
      overallScore: Number,
      technicalScore: Number,
      communicationScore: Number,
      relevance: String,
      clarity: String,
      problemSolving: String,
      strengths: [String],
      improvements: [String],
      sampleAnswers: [String],
      recommendedTopics: [String],
      aiProvider: String,
    },
    status: { type: String, enum: ["in_progress", "completed"], default: "in_progress" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("MockInterview", MockInterviewSchema);
