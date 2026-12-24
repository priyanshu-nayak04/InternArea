const mongoose = require("mongoose");

const InterviewScheduleSchema = new mongoose.Schema(
  {
    applicationId: { type: String, required: true, index: true },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company" },
    companyName: { type: String, required: true },
    studentUid: { type: String, required: true, index: true },
    scheduledAt: { type: Date, required: true },
    mode: { type: String, enum: ["online", "offline"], default: "online" },
    meetingLink: { type: String, default: "" },
    location: { type: String, default: "" },
    notes: { type: String, default: "" },
    status: { type: String, enum: ["scheduled", "completed", "cancelled"], default: "scheduled" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("InterviewSchedule", InterviewScheduleSchema);
