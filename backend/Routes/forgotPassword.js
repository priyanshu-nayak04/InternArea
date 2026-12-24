const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const UserProfile = require("../Model/UserProfile");
const PasswordResetHistory = require("../Model/PasswordResetHistory");
const LoginHistory = require("../Model/LoginHistory");
const { sendEmail } = require("../utils/emailService");
const config = require("../config/appConfig");
const { parseClientInfo } = require("../utils/deviceUtils");
const { generateAndSendOtp, verifyOtp } = require("../utils/otpService");

function generateAlphaTempPassword(length = config.TEMP_PASSWORD_LENGTH) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars[crypto.randomInt(0, chars.length)];
  }
  return result;
}

// Step 1: Request OTP for forgot password (once per 24h)
router.post("/request-otp", async (req, res) => {
  try {
    const { identifier, method } = req.body;
    if (!identifier || !["email", "mobile"].includes(method)) {
      return res.status(400).json({ error: "Valid identifier and method (email/mobile) are required" });
    }

    const cleanId = identifier.trim().toLowerCase();
    const user = await UserProfile.findOne(
      method === "email" ? { email: cleanId } : { phoneNumber: identifier.trim() }
    );

    if (!user) {
      return res.status(404).json({ error: "No account found with that email or mobile number" });
    }

    // 24-hour cooldown check
    const cooldownSince = new Date(Date.now() - config.PASSWORD_RESET_COOLDOWN_HOURS * 60 * 60 * 1000);
    const recentReset = await PasswordResetHistory.findOne({
      uid: user.uid,
      verificationStatus: "verified",
      createdAt: { $gte: cooldownSince },
    });

    if (recentReset) {
      return res.status(429).json({ error: "You can use this option only once per day." });
    }

    const client = parseClientInfo(req);
    await PasswordResetHistory.create({
      uid: user.uid,
      identifier: cleanId,
      resetMethod: method,
      ipAddress: client.ipAddress,
      browser: client.browser,
      device: `${client.deviceType} (${client.os})`,
      verificationStatus: "pending",
    });

    const otpRes = await generateAndSendOtp({
      identifier: cleanId,
      uid: user.uid,
      purpose: "forgot_password",
    });

    res.json(otpRes);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message || "Failed to send OTP" });
  }
});

// Step 2: Verify OTP
router.post("/verify-otp", async (req, res) => {
  try {
    const { identifier, otp } = req.body;
    const cleanId = identifier.trim().toLowerCase();
    await verifyOtp({ identifier: cleanId, purpose: "forgot_password", otp });

    await PasswordResetHistory.findOneAndUpdate(
      { identifier: cleanId, verificationStatus: "pending" },
      { verificationStatus: "verified" },
      { sort: { createdAt: -1 } }
    );

    res.json({ verified: true, message: "OTP verified. You may now reset your password." });
  } catch (err) {
    await PasswordResetHistory.findOneAndUpdate(
      { identifier: req.body.identifier?.trim().toLowerCase(), verificationStatus: "pending" },
      { verificationStatus: "failed" },
      { sort: { createdAt: -1 } }
    );
    res.status(err.statusCode || 400).json({ error: err.message });
  }
});

// Step 3: Reset password (either user-supplied or random A-Za-z temporary password)
router.post("/reset", async (req, res) => {
  try {
    const { identifier, method, newPassword, useTempPassword } = req.body;
    const cleanId = identifier.trim().toLowerCase();

    const verifiedRecord = await PasswordResetHistory.findOne({
      identifier: cleanId,
      verificationStatus: "verified",
    }).sort({ createdAt: -1 });

    if (!verifiedRecord) {
      return res.status(403).json({ error: "OTP verification required before resetting password" });
    }

    const user = await UserProfile.findOne(
      method === "email" ? { email: cleanId } : { phoneNumber: identifier.trim() }
    );
    if (!user) return res.status(404).json({ error: "User not found" });

    let plainPassword = newPassword;
    let isTemp = false;
    if (useTempPassword || !newPassword) {
      plainPassword = generateAlphaTempPassword();
      isTemp = true;
    }

    user.passwordHash = await bcrypt.hash(plainPassword, 10);
    user.mustChangePassword = isTemp;
    await user.save();

    if (isTemp) {
      verifiedRecord.tempPasswordGenerated = true;
      await verifiedRecord.save();
      if (user.email) {
        await sendEmail({
          to: user.email,
          subject: "internsurf Temporary Password",
          text: `Your temporary password is: ${plainPassword}. You will be required to change it on your next login.`,
        });
      }
    }

    // Invalidate existing active sessions after password reset
    await LoginHistory.updateMany({ uid: user.uid, isActiveSession: true }, { isActiveSession: false });

    res.json({
      success: true,
      message: isTemp
        ? "Temporary password generated and sent to your registered email. You will be required to change it on your next login."
        : "Password updated successfully.",
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to reset password" });
  }
});

module.exports = router;
