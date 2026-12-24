const mongoose = require("mongoose");

const CourseEnrollmentSchema = new mongoose.Schema(
  {
    uid: { type: String, required: true, index: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    completedLessonIds: [{ type: String }],
    progressPercent: { type: Number, default: 0 },
    isCompleted: { type: Boolean, default: false },
    certificateId: { type: String, default: "" },
    paymentTransactionId: { type: mongoose.Schema.Types.ObjectId, ref: "PaymentTransaction" },
    lastAccessedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

CourseEnrollmentSchema.index({ uid: 1, courseId: 1 }, { unique: true });

module.exports = mongoose.model("CourseEnrollment", CourseEnrollmentSchema);
