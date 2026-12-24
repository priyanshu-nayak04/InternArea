const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const UserProfile = require("../Model/UserProfile");
const LoginHistory = require("../Model/LoginHistory");
const { parseClientInfo, lookupLocation } = require("../utils/deviceUtils");
const { signUserToken, verifyUser } = require("../utils/userAuth");
const { verifyFirebaseIdToken } = require("../utils/firebaseAdmin");
const { isWithinMobileLoginWindowIST } = require("../utils/timeUtils");
const { generateAndSendOtp, verifyOtp } = require("../utils/otpService");

function generateUsername(name, email) {
  const base = (name || email?.split("@")[0] || "user")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 12);
  return `${base}_${crypto.randomInt(100, 999)}`;
}

async function evaluateLoginSecurity(req, user) {
  const client = parseClientInfo(req);
  client.location = await lookupLocation(client.ipAddress);

  // B. Mobile device login restriction: 10:00 AM - 1:00 PM IST
  if (client.deviceType === "mobile" && !isWithinMobileLoginWindowIST()) {
    await LoginHistory.create({
      uid: user.uid,
      email: user.email,
      ...client,
      status: "blocked_time_window",
      otpVerified: false,
      isNewEnvironment: false,
      isActiveSession: false,
    });
    return {
      blocked: true,
      statusCode: 403,
      message: "Mobile login is only allowed between 10:00 AM and 1:00 PM IST.",
    };
  }

  const isChrome = client.browser.toLowerCase().includes("chrome");
  const isTrusted = (user.trustedDevices || []).some(
    (d) => d.fingerprint === client.fingerprint && d.ipAddress === client.ipAddress
  );
  const isNewEnvironment = !isTrusted;

  const sessionId = crypto.randomUUID();
  let otpRequired = false;
  let otpPurpose = null;
  let devOtp = null;

  if (isChrome && !isTrusted) {
    otpRequired = true;
    otpPurpose = "chrome_login";
  } else if (isNewEnvironment) {
    otpRequired = true;
    otpPurpose = "unrecognized_device";
  }

  if (otpRequired && user.email) {
    const otpRes = await generateAndSendOtp({
      identifier: user.email,
      uid: user.uid,
      sessionId,
      purpose: otpPurpose,
    });
    devOtp = otpRes.devOtp;
  }

  await LoginHistory.create({
    uid: user.uid,
    email: user.email,
    ...client,
    status: otpRequired ? "otp_required" : "success",
    otpVerified: !otpRequired,
    isNewEnvironment,
    sessionId,
    isActiveSession: !otpRequired,
  });

  return {
    blocked: false,
    otpRequired,
    otpPurpose,
    sessionId,
    isNewEnvironment,
    client,
    ...(devOtp ? { devOtp } : {}),
  };
}

// Sync Firebase or OAuth user & run login security checks
router.post("/sync", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Firebase ID token is required" });
    }
    const idToken = authHeader.split(" ")[1];
    let decoded;
    try {
      decoded = await verifyFirebaseIdToken(idToken);
    } catch (err) {
      if (err.statusCode === 503) {
        return res.status(503).json({ error: err.message });
      }
      return res.status(401).json({ error: "Invalid or expired Firebase ID token" });
    }

    const uid = decoded.uid;
    const email = decoded.email || "";
    const name = decoded.name || "internsurf User";
    const photo = decoded.picture || "";
    const phoneNumber = decoded.phone_number || "";

    let user = await UserProfile.findOne({ uid });
    if (!user) {
      user = await UserProfile.create({
        uid,
        email,
        name,
        username: generateUsername(name, email),
        photo,
        phoneNumber,
      });
    } else {
      if (email && !user.email) user.email = email;
      if (name && !user.name) user.name = name;
      if (photo && !user.photo) user.photo = photo;
      if (phoneNumber && !user.phoneNumber) user.phoneNumber = phoneNumber;
      await user.save();
    }

    const security = await evaluateLoginSecurity(req, user);
    if (security.blocked) {
      return res.status(security.statusCode).json({ error: security.message, blocked: true });
    }

    res.json({
      user,
      ...(security.otpRequired ? {} : { token: signUserToken(user) }),
      otpRequired: security.otpRequired,
      otpPurpose: security.otpPurpose,
      sessionId: security.sessionId,
      isNewEnvironment: security.isNewEnvironment,
      ...(security.devOtp ? { devOtp: security.devOtp } : {}),
    });
  } catch (err) {
    console.error("Auth sync error:", err);
    res.status(500).json({ error: "Failed to sync user profile" });
  }
});

// Local email + password login (supports temporary password flow)
router.post("/local-login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = await UserProfile.findOne({ email: email.toLowerCase().trim() });
    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      const client = parseClientInfo(req);
      await LoginHistory.create({
        uid: user.uid,
        email: user.email,
        ...client,
        status: "failed",
        isActiveSession: false,
      });
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const security = await evaluateLoginSecurity(req, user);
    if (security.blocked) {
      return res.status(security.statusCode).json({ error: security.message, blocked: true });
    }

    res.json({
      user: {
        uid: user.uid,
        email: user.email,
        name: user.name,
        username: user.username,
        photo: user.photo,
        phoneNumber: user.phoneNumber,
        preferredLanguage: user.preferredLanguage,
        mustChangePassword: user.mustChangePassword,
        subscription: user.subscription,
      },
      otpRequired: security.otpRequired,
      otpPurpose: security.otpPurpose,
      sessionId: security.sessionId,
      ...(security.devOtp ? { devOtp: security.devOtp } : {}),
    });
  } catch (err) {
    console.error("Local login error:", err);
    res.status(500).json({ error: "Login failed" });
  }
});

// Verify OTP for Chrome or unrecognized device login
router.post("/verify-login-otp", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Firebase ID token is required" });
    }
    let decoded;
    try {
      decoded = await verifyFirebaseIdToken(authHeader.split(" ")[1]);
    } catch (err) {
      if (err.statusCode === 503) return res.status(503).json({ error: err.message });
      return res.status(401).json({ error: "Invalid or expired Firebase ID token" });
    }

    const { otp, purpose, sessionId } = req.body;
    const uid = decoded.uid;
    const email = decoded.email;
    if (!email || !otp || !purpose || !sessionId) {
      return res.status(400).json({ error: "Email, OTP, purpose, and sessionId are required" });
    }

    await verifyOtp({ identifier: email, purpose, otp, uid, sessionId });

    const client = parseClientInfo(req);
    const user = await UserProfile.findOne({ uid });
    if (!user) return res.status(404).json({ error: "User not found" });

    const alreadyTrusted = user.trustedDevices.some(
      (d) => d.fingerprint === client.fingerprint && d.ipAddress === client.ipAddress
    );
    if (!alreadyTrusted) {
      user.trustedDevices.push({
        fingerprint: client.fingerprint,
        browser: client.browser,
        os: client.os,
        deviceType: client.deviceType,
        ipAddress: client.ipAddress,
      });
      await user.save();
    }

    await LoginHistory.findOneAndUpdate(
      { sessionId, uid },
      { status: "success", otpVerified: true, isActiveSession: true }
    );

    res.json({ verified: true, token: signUserToken(user), message: "Device verified and trusted" });
  } catch (err) {
    res.status(err.statusCode || 400).json({ error: err.message });
  }
});

// Change password (clears mustChangePassword)
router.post("/change-password", verifyUser, async (req, res) => {
  try {
    const uid = req.user.uid;
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    const user = await UserProfile.findOneAndUpdate(
      { uid },
      { passwordHash, mustChangePassword: false },
      { new: true }
    );
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ success: true, message: "Password updated successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to update password" });
  }
});

// Get login history & active sessions
router.get("/login-history/:uid", verifyUser, async (req, res) => {
  try {
    if (req.user.uid !== req.params.uid) {
      return res.status(403).json({ error: "Forbidden: cannot access another user's login history" });
    }
    const history = await LoginHistory.find({ uid: req.params.uid })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(history);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch login history" });
  }
});

// Revoke an active session remotely
router.post("/revoke-session", verifyUser, async (req, res) => {
  try {
    const uid = req.user.uid;
    const { sessionId } = req.body;
    if (!sessionId) return res.status(400).json({ error: "sessionId is required" });
    await LoginHistory.findOneAndUpdate({ uid, sessionId }, { isActiveSession: false });
    res.json({ success: true, message: "Session signed out remotely" });
  } catch (err) {
    res.status(500).json({ error: "Failed to revoke session" });
  }
});

// Get user profile
router.get("/profile/:uid", verifyUser, async (req, res) => {
  try {
    if (req.user.uid !== req.params.uid) {
      return res.status(403).json({ error: "Forbidden: cannot access another user's profile" });
    }
    const user = await UserProfile.findOne({ uid: req.params.uid }).select("-passwordHash");
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch profile" });
  }
});

module.exports = router;
