const express = require("express");
const router = express.Router();
const Internship = require("../Model/Internship");
const Job = require("../Model/Job");
const Course = require("../Model/Course");
const Resume = require("../Model/Resume");
const CareerGoal = require("../Model/CareerGoal");

// Transparent configurable weights
const WEIGHTS = {
  skills: 0.4,
  education: 0.2,
  experience: 0.15,
  location: 0.1,
  interest: 0.15,
};

function computeMatch(itemText, userSkills, userLocation, userInterest) {
  const lower = (itemText || "").toLowerCase();
  const matchedSkills = userSkills.filter((s) => s && lower.includes(s.toLowerCase()));
  const skillsScore = userSkills.length > 0 ? (matchedSkills.length / userSkills.length) * 100 : 50;
  const locationScore = userLocation && lower.includes(userLocation.toLowerCase()) ? 100 : lower.includes("remote") ? 80 : 40;
  const interestScore = userInterest && lower.includes(userInterest.toLowerCase()) ? 100 : 50;
  const eduScore = 70;
  const expScore = 60;

  const total = Math.round(
    skillsScore * WEIGHTS.skills +
      eduScore * WEIGHTS.education +
      expScore * WEIGHTS.experience +
      locationScore * WEIGHTS.location +
      interestScore * WEIGHTS.interest
  );

  const reasons = [];
  if (matchedSkills.length > 0) reasons.push(`Matches skills: ${matchedSkills.slice(0, 4).join(", ")}`);
  if (userInterest && lower.includes(userInterest.toLowerCase())) reasons.push(`Aligns with career goal: ${userInterest}`);
  if (locationScore >= 80) reasons.push("Matches location/remote preference");
  if (reasons.length === 0) reasons.push("Relevant based on general profile criteria");

  return { matchPercentage: Math.min(99, Math.max(25, total)), reasons };
}

router.get("/:uid", async (req, res) => {
  try {
    const [resume, goal, internships, jobs, courses] = await Promise.all([
      Resume.findOne({ uid: req.params.uid }).sort({ isDefault: -1, createdAt: -1 }),
      CareerGoal.findOne({ uid: req.params.uid }).sort({ createdAt: -1 }),
      Internship.find().limit(25),
      Job.find().limit(25),
      Course.find({ isActive: true }).limit(25),
    ]);

    const userSkills = [
      ...(resume?.skills || []),
      ...(goal?.targetSkills || []),
    ].filter(Boolean);
    const userLocation = resume?.personalInfo?.location || "";
    const userInterest = goal?.domain || "";

    const rank = (list, textFn) =>
      list
        .map((item) => {
          const { matchPercentage, reasons } = computeMatch(
            textFn(item),
            userSkills,
            userLocation,
            userInterest
          );
          return { item, matchPercentage, reasons };
        })
        .sort((a, b) => b.matchPercentage - a.matchPercentage)
        .slice(0, 6);

    res.json({
      weights: WEIGHTS,
      recommendedInternships: rank(internships, (i) => `${i.title} ${i.category} ${i.aboutInternship} ${i.location}`),
      recommendedJobs: rank(jobs, (j) => `${j.title} ${j.category} ${j.aboutJob} ${j.location}`),
      recommendedCourses: rank(courses, (c) => `${c.title} ${c.category} ${c.description} ${(c.skills || []).join(" ")}`),
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to compute recommendations" });
  }
});

module.exports = router;
