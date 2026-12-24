const mongoose = require("mongoose");

const CareerGoalSchema = new mongoose.Schema(
  {
    uid: { type: String, required: true, index: true },
    domain: {
      type: String,
      enum: [
        "Web Development",
        "Android Development",
        "Data Science",
        "Machine Learning",
        "Artificial Intelligence",
        "Cybersecurity",
        "Cloud Computing",
        "DevOps",
        "Embedded Systems",
        "Software Development",
      ],
      required: true,
    },
    targetRole: { type: String, default: "" },
    targetSkills: [String],
    completedMilestones: [String],
    notes: { type: String, default: "" },
    targetDate: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CareerGoal", CareerGoalSchema);
