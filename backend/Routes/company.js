const express = require("express");
const router = express.Router();
const Company = require("../Model/Company");
const Course = require("../Model/Course");
const Internship = require("../Model/Internship");
const Job = require("../Model/Job");
const Application = require("../Model/Application");
const Notification = require("../Model/Notification");
const { verifyAdmin } = require("../utils/adminAuth");

// Register a company (starts in pending verification)
router.post("/register", async (req, res) => {
  try {
    const {
      ownerUid,
      name,
      logo,
      description,
      website,
      officialEmail,
      registrationNumber,
      location,
      industry,
      verificationDocuments,
      recruiters,
    } = req.body;

    if (!ownerUid || !name || !officialEmail || !description) {
      return res.status(400).json({ error: "ownerUid, name, officialEmail, and description are required" });
    }

    const company = await Company.create({
      ownerUid,
      name,
      logo,
      description,
      website,
      officialEmail,
      registrationNumber,
      location,
      industry,
      verificationDocuments: verificationDocuments || [],
      recruiters: recruiters || [],
      verificationStatus: "pending",
    });

    res.status(201).json(company);
  } catch (err) {
    res.status(500).json({ error: "Failed to register company" });
  }
});

// Get companies owned by a user
router.get("/mine/:ownerUid", async (req, res) => {
  try {
    const companies = await Company.find({ ownerUid: req.params.ownerUid }).sort({ createdAt: -1 });
    res.json(companies);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch companies" });
  }
});

// List all companies (optional status filter for admin)
router.get("/", async (req, res) => {
  try {
    const filter = req.query.status ? { verificationStatus: req.query.status } : {};
    const companies = await Company.find(filter).sort({ createdAt: -1 });
    res.json(companies);
  } catch (err) {
    res.status(500).json({ error: "Failed to list companies" });
  }
});

// Admin verify / approve / reject / suspend company
router.put("/:id/verify", verifyAdmin, async (req, res) => {
  try {
    const { status, notes } = req.body;
    if (!["approved", "rejected", "suspended", "needs_info"].includes(status)) {
      return res.status(400).json({ error: "Invalid verification status" });
    }
    const company = await Company.findByIdAndUpdate(
      req.params.id,
      { verificationStatus: status, verificationNotes: notes || "" },
      { new: true }
    );
    if (!company) return res.status(404).json({ error: "Company not found" });

    await Notification.create({
      recipientUid: company.ownerUid,
      senderUid: "admin",
      senderName: "internsurf Admin",
      type: "system",
      message: `Company "${company.name}" verification status updated to: ${status}`,
    });

    res.json(company);
  } catch (err) {
    res.status(500).json({ error: "Failed to update verification status" });
  }
});

// Publish classified listing: Course, Internship, or Job (approved companies only)
router.post("/:id/listings", async (req, res) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) return res.status(404).json({ error: "Company not found" });
    if (company.verificationStatus !== "approved") {
      return res.status(403).json({
        error: `Only approved companies can publish listings. Current status: ${company.verificationStatus}`,
      });
    }

    const { listingType, data } = req.body;
    if (listingType === "course") {
      const course = await Course.create({
        ...data,
        companyId: company._id,
        companyName: company.name,
      });
      return res.status(201).json({ listingType: "course", listing: course });
    }
    if (listingType === "internship") {
      const internship = await Internship.create({
        ...data,
        company: company.name,
      });
      return res.status(201).json({ listingType: "internship", listing: internship });
    }
    if (listingType === "job") {
      const job = await Job.create({
        ...data,
        company: company.name,
      });
      return res.status(201).json({ listingType: "job", listing: job });
    }

    res.status(400).json({ error: "listingType must be course, internship, or job" });
  } catch (err) {
    console.error("Publish listing error:", err);
    res.status(500).json({ error: "Failed to publish listing" });
  }
});

// Company analytics summary
router.get("/:id/analytics", async (req, res) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) return res.status(404).json({ error: "Company not found" });

    const [courses, internships, jobs, applications] = await Promise.all([
      Course.find({ companyId: company._id }),
      Internship.find({ company: company.name }),
      Job.find({ company: company.name }),
      Application.find({ company: company.name }),
    ]);

    const totalCourseViews = courses.reduce((s, c) => s + (c.views || 0), 0);
    const totalEnrollments = courses.reduce((s, c) => s + (c.enrollmentCount || 0), 0);

    res.json({
      companyName: company.name,
      verificationStatus: company.verificationStatus,
      counts: {
        courses: courses.length,
        internships: internships.length,
        jobs: jobs.length,
        applications: applications.length,
        totalCourseViews,
        totalEnrollments,
      },
      listings: { courses, internships, jobs },
      applications,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to load company analytics" });
  }
});

module.exports = router;
