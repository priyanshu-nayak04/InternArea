const crypto = require("crypto");
const OtpRecord = require("../Model/OtpRecord");
const config = require("../config/appConfig");
const { sendEmail } = require("./emailService");

function hashOtp(otp) {
  return crypto.createHash("sha256").update(String(otp)).digest("hex");
}

function generateNumericOtp(length = 6) {
  let otp = "";
  for (let i = 0; i < length; i++) {
    otp += crypto.randomInt(0, 10).toString();
  }
  return otp;
}

async function generateAndSendOtp({ identifier, uid = null, sessionId = null, purpose }) {
  const existingQuery = {
    identifier,
    purpose,
    used: false,
    expiresAt: { $gt: new Date() },
  };
  if (sessionId) existingQuery.sessionId = sessionId;

  const existing = await OtpRecord.findOne(existingQuery).sort({ createdAt: -1 });

  if (existing && existing.resendCount >= config.OTP_RESEND_LIMIT) {
    const err = new Error("Maximum OTP resend limit reached. Please try again later.");
    err.statusCode = 429;
    throw err;
  }

  const otp = generateNumericOtp(6);
  const otpHash = hashOtp(otp);
  const expiresAt = new Date(Date.now() + config.OTP_EXPIRY_MINUTES * 60 * 1000);

  if (existing) {
    existing.otpHash = otpHash;
    existing.expiresAt = expiresAt;
    existing.attempts = 0;
    existing.resendCount += 1;
    existing.verified = false;
    await existing.save();
  } else {
    await OtpRecord.create({
      identifier,
      uid,
      sessionId,
      purpose,
      otpHash,
      expiresAt,
      maxAttempts: config.OTP_MAX_ATTEMPTS,
    });
  }

  if (identifier.includes("@")) {
    await sendEmail({
      to: identifier,
      subject: `internsurf Verification OTP (${purpose.replace("_", " ")})`,
      text: `Your internsurf OTP is ${otp}. It expires in ${config.OTP_EXPIRY_MINUTES} minutes.`,
      html: `<p>Your <strong>internsurf</strong> verification OTP is <h2>${otp}</h2></p><p>It expires in ${config.OTP_EXPIRY_MINUTES} minutes.</p>`,
    });
  } else {
    console.log(`[DEV SMS] To: ${identifier} | Your internsurf OTP is ${otp}. Expires in ${config.OTP_EXPIRY_MINUTES} min.`);
  }

  // In test/development mode, return devOtp so automated tests & local QA can verify without SMTP
  const isDev = process.env.NODE_ENV !== "production";
  return {
    message: "OTP sent successfully",
    expiresInMinutes: config.OTP_EXPIRY_MINUTES,
    ...(isDev ? { devOtp: otp } : {}),
  };
}

async function verifyOtp({ identifier, purpose, otp, uid = null, sessionId = null }) {
  const query = {
    identifier,
    purpose,
    used: false,
  };
  if (uid) query.uid = uid;
  if (sessionId) query.sessionId = sessionId;

  const record = await OtpRecord.findOne(query).sort({ createdAt: -1 });

  if (!record) {
    const err = new Error("No active OTP found. Please request a new one.");
    err.statusCode = 400;
    throw err;
  }

  if (record.expiresAt < new Date()) {
    const err = new Error("OTP has expired. Please request a new one.");
    err.statusCode = 400;
    throw err;
  }

  if (record.attempts >= record.maxAttempts) {
    const err = new Error("Maximum verification attempts exceeded. Please request a new OTP.");
    err.statusCode = 429;
    throw err;
  }

  const incomingHash = hashOtp(otp);
  if (incomingHash !== record.otpHash) {
    record.attempts += 1;
    await record.save();
    const remaining = Math.max(0, record.maxAttempts - record.attempts);
    const err = new Error(`Invalid OTP. ${remaining} attempts remaining.`);
    err.statusCode = 400;
    throw err;
  }

  record.verified = true;
  record.used = true;
  await record.save();
  return record;
}

module.exports = {
  generateAndSendOtp,
  verifyOtp,
};
