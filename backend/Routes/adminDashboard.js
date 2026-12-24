const express = require("express");
const router = express.Router();
const { verifyAdmin } = require("../utils/adminAuth");
const UserProfile = require("../Model/UserProfile");
const Company = require("../Model/Company");
const Course = require("../Model/Course");
const Internship = require("../Model/Internship");
const Job = require("../Model/Job");
const Application = require("../Model/Application");
const CourseEnrollment = require("../Model/CourseEnrollment");
const PaymentTransaction = require("../Model/PaymentTransaction");
const Post = require("../Model/Post");

router.use(verifyAdmin);

// Centralized system analytics
router.get("/analytics", async (req, res) => {
  try {
    const [
      students,
      companies,
      activeInternships,
      activeJobs,
      publishedCourses,
      totalApplications,
      totalEnrollments,
      paidTransactions,
      reportedPosts,
    ] = await Promise.all([
      UserProfile.countDocuments(),
      Company.countDocuments(),
      Internship.countDocuments(),
      Job.countDocuments(),
      Course.countDocuments({ isActive: true }),
      Application.countDocuments(),
      CourseEnrollment.countDocuments(),
      PaymentTransaction.find({ status: "paid" }).select("amount"),
      Post.find({ "reports.0": { $exists: true } }).sort({ createdAt: -1 }).limit(20),
    ]);

    const totalRevenue = paidTransactions.reduce((sum, tx) => sum + (tx.amount || 0), 0);

    res.json({
      counts: {
        students,
        companies,
        activeInternships,
        activeJobs,
        publishedCourses,
        totalApplications,
        totalEnrollments,
        totalRevenue,
        reportedPostsCount: reportedPosts.length,
      },
      reportedPosts,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to load admin analytics" });
  }
});

// List users for admin
router.get("/users", async (req, res) => {
  try {
    const users = await UserProfile.find().select("-passwordHash").sort({ createdAt: -1 }).limit(100);
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

// List transactions for admin
router.get("/transactions", async (req, res) => {
  try {
    const txs = await PaymentTransaction.find().sort({ createdAt: -1 }).limit(100);
    res.json(txs);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch transactions" });
  }
});

// Moderate reported post
router.delete("/posts/:id", async (req, res) => {
  try {
    await Post.findByIdAndUpdate(req.params.id, { isDeleted: true, isFlagged: true, deletedAt: new Date() });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to remove post" });
  }
});

module.exports = router;
