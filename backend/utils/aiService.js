const axios = require("axios");

async function callLLM(prompt) {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (geminiKey) {
    const res = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
      { contents: [{ parts: [{ text: prompt }] }] },
      { timeout: 25000 }
    );
    const text = res.data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    return { text, provider: "gemini" };
  }

  if (openaiKey) {
    const res = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      {
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.4,
      },
      {
        headers: { Authorization: `Bearer ${openaiKey}` },
        timeout: 25000,
      }
    );
    const text = res.data?.choices?.[0]?.message?.content || "";
    return { text, provider: "openai" };
  }

  const err = new Error(
    "AI service is not configured. Set GEMINI_API_KEY or OPENAI_API_KEY in backend/.env."
  );
  err.statusCode = 503;
  throw err;
}

module.exports = { callLLM };
