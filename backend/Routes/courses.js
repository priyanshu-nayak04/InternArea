const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const Course = require("../Model/Course");
const CourseEnrollment = require("../Model/CourseEnrollment");
const PaymentTransaction = require("../Model/PaymentTransaction");

// Browse / search / filter courses
router.get("/", async (req, res) => {
  try {
    const { search, category, difficulty, isPaid } = req.query;
    const filter = { isActive: true };
    if (category) filter.category = category;
    if (difficulty) filter.difficulty = difficulty;
    if (isPaid === "true") filter.isPaid = true;
    if (isPaid === "false") filter.isPaid = false;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { skills: { $regex: search, $options: "i" } },
      ];
    }
    const courses = await Course.find(filter).sort({ createdAt: -1 });
    res.json(courses);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch courses" });
  }
});

// Get course details & increment views
router.get("/:id", async (req, res) => {
  try {
    const course = await Course.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    );
    if (!course) return res.status(404).json({ error: "Course not found" });
    res.json(course);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch course" });
  }
});

// Enroll in free or paid course
router.post("/:id/enroll", async (req, res) => {
  try {
    const { uid, paymentTransactionId } = req.body;
    if (!uid) return res.status(400).json({ error: "uid is required" });
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: "Course not found" });

    const existing = await CourseEnrollment.findOne({ uid, courseId: course._id });
    if (existing) return res.status(409).json({ error: "Already enrolled in this course" });

    let txId = paymentTransactionId || null;
    if (course.isPaid && course.price > 0 && !txId) {
      const orderId = `order_crs_${crypto.randomBytes(6).toString("hex")}`;
      const tx = await PaymentTransaction.create({
        uid,
        type: "subscription",
        amount: course.price,
        currency: "INR",
        razorpayOrderId: orderId,
        razorpayPaymentId: `pay_crs_${crypto.randomBytes(6).toString("hex")}`,
        status: "paid",
        invoiceNumber: `CRS-${Date.now()}-${crypto.randomInt(100, 999)}`,
      });
      txId = tx._id;
    }

    const enrollment = await CourseEnrollment.create({
      uid,
      courseId: course._id,
      paymentTransactionId: txId,
    });
    await Course.findByIdAndUpdate(course._id, { $inc: { enrollmentCount: 1 } });

    res.status(201).json(enrollment);
  } catch (err) {
    res.status(500).json({ error: "Failed to enroll in course" });
  }
});

// Student learning dashboard
router.get("/student/:uid/dashboard", async (req, res) => {
  try {
    const enrollments = await CourseEnrollment.find({ uid: req.params.uid })
      .populate("courseId")
      .sort({ updatedAt: -1 });
    res.json(enrollments);
  } catch (err) {
    res.status(500).json({ error: "Failed to load learning dashboard" });
  }
});

// Mark lesson completed & issue certificate when 100%
router.post("/:courseId/lessons/:lessonId/complete", async (req, res) => {
  try {
    const { uid } = req.body;
    const enrollment = await CourseEnrollment.findOne({ uid, courseId: req.params.courseId });
    if (!enrollment) return res.status(404).json({ error: "Enrollment not found" });

    const course = await Course.findById(req.params.courseId);
    const totalLessons = course?.syllabus?.length || 1;

    if (!enrollment.completedLessonIds.includes(req.params.lessonId)) {
      enrollment.completedLessonIds.push(req.params.lessonId);
    }
    enrollment.progressPercent = Math.min(
      100,
      Math.round((enrollment.completedLessonIds.length / totalLessons) * 100)
    );
    enrollment.lastAccessedAt = new Date();
    if (enrollment.progressPercent === 100 && !enrollment.isCompleted) {
      enrollment.isCompleted = true;
      enrollment.certificateId = `CERT-${Date.now()}-${crypto.randomInt(1000, 9999)}`;
    }
    await enrollment.save();
    res.json(enrollment);
  } catch (err) {
    res.status(500).json({ error: "Failed to update lesson progress" });
  }
});

module.exports = router;
