const mongoose = require("mongoose");

const LessonSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, default: "" },
  videoUrl: { type: String, default: "" },
  durationMinutes: { type: Number, default: 10 },
});

const CourseSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    companyName: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    thumbnail: { type: String, default: "" },
    category: { type: String, required: true, index: true },
    skills: [{ type: String, trim: true }],
    difficulty: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], default: "Beginner" },
    duration: { type: String, default: "4 weeks" },
    prerequisites: { type: String, default: "None" },
    syllabus: [LessonSchema],
    learningOutcomes: [{ type: String }],
    instructor: { name: String, bio: String },
    isPaid: { type: Boolean, default: false },
    price: { type: Number, default: 0 },
    enrollmentDeadline: { type: Date },
    accessDuration: { type: String, default: "Lifetime" },
    isActive: { type: Boolean, default: true },
    views: { type: Number, default: 0 },
    enrollmentCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Course", CourseSchema);
