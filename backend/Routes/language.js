const express = require("express");
const router = express.Router();
const UserProfile = require("../Model/UserProfile");
const LanguageHistory = require("../Model/LanguageHistory");
const config = require("../config/appConfig");
const { parseClientInfo } = require("../utils/deviceUtils");
const { generateAndSendOtp, verifyOtp } = require("../utils/otpService");

// Request language change (French requires OTP)
router.post("/change", async (req, res) => {
  try {
    const { uid, language } = req.body;
    if (!config.SUPPORTED_LANGUAGES.includes(language)) {
      return res.status(400).json({ error: "Unsupported language" });
    }

    const user = await UserProfile.findOne({ uid });
    if (!user) return res.status(404).json({ error: "User not found" });

    if (config.OTP_REQUIRED_LANGUAGES.includes(language)) {
      const otpRes = await generateAndSendOtp({
        identifier: user.email,
        uid: user.uid,
        purpose: "french_language",
      });
      return res.json({ otpRequired: true, ...otpRes });
    }

    const client = parseClientInfo(req);
    const previousLanguage = user.preferredLanguage;
    user.preferredLanguage = language;
    await user.save();

    await LanguageHistory.create({
      uid,
      previousLanguage,
      selectedLanguage: language,
      ipAddress: client.ipAddress,
      browser: client.browser,
      device: client.deviceType,
      otpVerified: false,
    });

    res.json({ otpRequired: false, preferredLanguage: language });
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message || "Failed to change language" });
  }
});

// Verify OTP for French language
router.post("/verify-french-otp", async (req, res) => {
  try {
    const { uid, otp } = req.body;
    const user = await UserProfile.findOne({ uid });
    if (!user) return res.status(404).json({ error: "User not found" });

    await verifyOtp({ identifier: user.email, purpose: "french_language", otp });

    const client = parseClientInfo(req);
    const previousLanguage = user.preferredLanguage;
    user.preferredLanguage = "fr";
    await user.save();

    await LanguageHistory.create({
      uid,
      previousLanguage,
      selectedLanguage: "fr",
      ipAddress: client.ipAddress,
      browser: client.browser,
      device: client.deviceType,
      otpVerified: true,
    });

    res.json({ verified: true, preferredLanguage: "fr" });
  } catch (err) {
    res.status(err.statusCode || 400).json({ error: err.message });
  }
});

// Get language change history
router.get("/history/:uid", async (req, res) => {
  try {
    const history = await LanguageHistory.find({ uid: req.params.uid })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json(history);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch language history" });
  }
});

module.exports = router;
