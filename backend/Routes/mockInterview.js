const express = require("express");
const router = express.Router();
const MockInterview = require("../Model/MockInterview");
const { callLLM } = require("../utils/aiService");

// Start a mock interview & generate questions via LLM
router.post("/start", async (req, res) => {
  try {
    const { uid, category, topic, targetRole = "Software Developer", mode = "text", contextText = "" } = req.body;
    if (!uid || !category || !topic) {
      return res.status(400).json({ error: "uid, category, and topic are required" });
    }

    const prompt = `Generate 5 realistic ${category} interview questions for the topic "${topic}" and target role "${targetRole}" (mode: ${mode}). ${
      contextText ? `Candidate/JD context:\n${contextText.slice(0, 1500)}` : ""
    } Return ONLY a JSON array of 5 strings.`;

    const { text } = await callLLM(prompt);
    let questionsList = [];
    try {
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      questionsList = jsonMatch ? JSON.parse(jsonMatch[0]) : text.split("\n").filter((l) => l.trim().length > 10).slice(0, 5);
    } catch {
      questionsList = text.split("\n").filter((l) => l.trim().length > 10).slice(0, 5);
    }

    const interview = await MockInterview.create({
      uid,
      category,
      topic,
      targetRole,
      mode,
      questions: questionsList.map((q) => ({ question: String(q).replace(/^\d+[\).\s]+/, "").trim() })),
      status: "in_progress",
    });

    res.status(201).json(interview);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message || "Failed to start mock interview" });
  }
});

// Submit answers & evaluate via LLM
router.post("/:id/submit", async (req, res) => {
  try {
    const { answers } = req.body;
    const interview = await MockInterview.findById(req.params.id);
    if (!interview) return res.status(404).json({ error: "Interview not found" });

    interview.questions = interview.questions.map((q, idx) => ({
      ...q.toObject(),
      answer: answers?.[idx]?.answer || "",
      code: answers?.[idx]?.code || "",
      language: answers?.[idx]?.language || "",
    }));

    const qaText = interview.questions
      .map((q, i) => `Q${i + 1}: ${q.question}\nA${i + 1}: ${q.answer || q.code || "(No answer)"}`)
      .join("\n\n");

    const evalPrompt = `Evaluate this ${interview.category} mock interview for "${interview.targetRole}" (${interview.topic}).
Do NOT claim to judge personality, honesty, or emotions. Focus strictly on technical accuracy, clarity, relevance, and problem-solving.
Return ONLY valid JSON with keys:
{
  "overallScore": number (0-100),
  "technicalScore": number (0-100),
  "communicationScore": number (0-100),
  "relevance": string,
  "clarity": string,
  "problemSolving": string,
  "strengths": string[],
  "improvements": string[],
  "sampleAnswers": string[],
  "recommendedTopics": string[]
}

Transcript:
${qaText}`;

    const { text, provider } = await callLLM(evalPrompt);
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return res.status(502).json({ error: "AI returned an unparseable evaluation. Please retry." });
    }
    const parsed = JSON.parse(jsonMatch[0]);
    interview.evaluation = { ...parsed, aiProvider: provider };
    interview.status = "completed";
    await interview.save();

    res.json(interview);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message || "Failed to evaluate interview" });
  }
});

// Get interview history for a student
router.get("/history/:uid", async (req, res) => {
  try {
    const history = await MockInterview.find({ uid: req.params.uid }).sort({ createdAt: -1 });
    res.json(history);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch interview history" });
  }
});

module.exports = router;
