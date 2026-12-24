const express = require("express");
const router = express.Router();
const SkillAssessment = require("../Model/SkillAssessment");
const AssessmentResult = require("../Model/AssessmentResult");

// List active assessments
router.get("/", async (req, res) => {
  try {
    const filter = { isActive: true };
    if (req.query.category) filter.category = req.query.category;
    const list = await SkillAssessment.find(filter)
      .select("-questions.correctAnswer")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch assessments" });
  }
});

// Create assessment (company or admin)
router.post("/", async (req, res) => {
  try {
    const assessment = await SkillAssessment.create(req.body);
    res.status(201).json(assessment);
  } catch (err) {
    res.status(500).json({ error: "Failed to create assessment" });
  }
});

// Start assessment (creates server-side timestamp)
router.post("/:id/start", async (req, res) => {
  try {
    const { uid } = req.body;
    const assessment = await SkillAssessment.findById(req.params.id).select("-questions.correctAnswer");
    if (!assessment) return res.status(404).json({ error: "Assessment not found" });

    const attempt = await AssessmentResult.create({
      uid,
      assessmentId: assessment._id,
      startedAt: new Date(),
    });
    res.status(201).json({ attemptId: attempt._id, startedAt: attempt.startedAt, assessment });
  } catch (err) {
    res.status(500).json({ error: "Failed to start assessment" });
  }
});

// Submit assessment with server-side time validation & auto-grading
router.post("/:id/submit", async (req, res) => {
  try {
    const { attemptId, answers } = req.body;
    const assessment = await SkillAssessment.findById(req.params.id);
    const attempt = await AssessmentResult.findById(attemptId);
    if (!assessment || !attempt) return res.status(404).json({ error: "Assessment or attempt not found" });

    const elapsedMinutes = (Date.now() - new Date(attempt.startedAt).getTime()) / 60000;
    const timedOut = elapsedMinutes > (assessment.timeLimitMinutes || 20) + 1;

    let score = 0;
    let totalPoints = 0;
    for (const q of assessment.questions) {
      totalPoints += q.points || 10;
      const submitted = (answers || []).find((a) => String(a.questionId) === String(q._id));
      if (submitted && String(submitted.response).trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase()) {
        score += q.points || 10;
      }
    }

    attempt.answers = answers || [];
    attempt.score = score;
    attempt.totalPoints = totalPoints;
    attempt.percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
    attempt.timedOut = timedOut;
    attempt.submittedAt = new Date();
    await attempt.save();

    res.json(attempt);
  } catch (err) {
    res.status(500).json({ error: "Failed to submit assessment" });
  }
});

// Student assessment history
router.get("/results/:uid", async (req, res) => {
  try {
    const results = await AssessmentResult.find({ uid: req.params.uid })
      .populate("assessmentId", "title category timeLimitMinutes")
      .sort({ createdAt: -1 });
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch assessment results" });
  }
});

module.exports = router;
