const express = require("express");
const router = express.Router();
const CareerGoal = require("../Model/CareerGoal");
const CourseEnrollment = require("../Model/CourseEnrollment");
const MockInterview = require("../Model/MockInterview");
const AssessmentResult = require("../Model/AssessmentResult");
const { callLLM } = require("../utils/aiService");

const ROADMAPS = [
  { domain: "Web Development", skills: ["HTML/CSS", "JavaScript", "TypeScript", "React/Next.js", "Node.js", "Databases", "Deployment"] },
  { domain: "Android Development", skills: ["Kotlin", "Jetpack Compose", "Coroutines", "Retrofit", "Room DB", "Firebase", "Play Store Release"] },
  { domain: "Data Science", skills: ["Python", "SQL", "Pandas/NumPy", "Statistics", "Data Visualization", "Machine Learning"] },
  { domain: "Machine Learning", skills: ["Linear Algebra", "Python", "Scikit-Learn", "Deep Learning", "PyTorch/TF", "MLOps"] },
  { domain: "Artificial Intelligence", skills: ["Python", "ML Foundations", "NLP", "LLMs & Prompting", "RAG", "Evaluation & Safety"] },
  { domain: "Cybersecurity", skills: ["Networking", "Linux", "OWASP Top 10", "SIEM", "Incident Response", "Penetration Testing"] },
  { domain: "Cloud Computing", skills: ["Linux", "Networking", "AWS/Azure/GCP", "Containers", "IAM & Security", "Serverless"] },
  { domain: "DevOps", skills: ["Git", "Linux", "Docker", "Kubernetes", "CI/CD", "Terraform", "Monitoring"] },
  { domain: "Embedded Systems", skills: ["C/C++", "Microcontrollers", "RTOS", "I2C/SPI/UART", "PCB Basics", "Debugging"] },
  { domain: "Software Development", skills: ["DSA", "OOP", "DBMS", "OS", "Computer Networks", "System Design", "Testing"] },
];

// Get all career roadmaps
router.get("/roadmaps", (req, res) => {
  res.json(ROADMAPS);
});

// Get student career dashboard summary
router.get("/dashboard/:uid", async (req, res) => {
  try {
    const [goals, enrollments, interviews, assessments] = await Promise.all([
      CareerGoal.find({ uid: req.params.uid }).sort({ createdAt: -1 }),
      CourseEnrollment.find({ uid: req.params.uid }).populate("courseId", "title category"),
      MockInterview.find({ uid: req.params.uid }).sort({ createdAt: -1 }).limit(10),
      AssessmentResult.find({ uid: req.params.uid }).sort({ createdAt: -1 }).limit(10),
    ]);

    const completedCourses = enrollments.filter((e) => e.isCompleted).length;
    const pendingCourses = enrollments.length - completedCourses;
    const certificates = enrollments.filter((e) => e.certificateId).map((e) => ({
      courseTitle: e.courseId?.title || "Course",
      certificateId: e.certificateId,
    }));

    res.json({
      goals,
      stats: {
        completedCourses,
        pendingCourses,
        certificatesCount: certificates.length,
        mockInterviewsCount: interviews.length,
        assessmentsCount: assessments.length,
      },
      certificates,
      interviews,
      assessments,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to load career dashboard" });
  }
});

// Save career goal
router.post("/goals", async (req, res) => {
  try {
    const goal = await CareerGoal.create(req.body);
    res.status(201).json(goal);
  } catch (err) {
    res.status(500).json({ error: "Failed to save career goal" });
  }
});

// AI Career Assistant
router.post("/assistant", async (req, res) => {
  try {
    const { uid, question, includeProfile = false } = req.body;
    if (!question?.trim()) return res.status(400).json({ error: "Question is required" });

    let profileContext = "";
    if (includeProfile && uid) {
      const goals = await CareerGoal.find({ uid }).limit(2);
      if (goals.length > 0) {
        profileContext = `Student career goals: ${goals.map((g) => `${g.domain} (${g.targetRole})`).join(", ")}.`;
      }
    }

    const prompt = `You are internsurf's AI Career Assistant. Answer concisely and practically.
${profileContext}
Student question: ${question}`;

    const { text, provider } = await callLLM(prompt);
    res.json({ reply: text, provider });
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message || "AI assistant unavailable" });
  }
});

module.exports = router;
