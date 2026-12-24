const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const UserProfile = require("../Model/UserProfile");
const Resume = require("../Model/Resume");
const PaymentTransaction = require("../Model/PaymentTransaction");
const config = require("../config/appConfig");
const { generateAndSendOtp, verifyOtp } = require("../utils/otpService");

// Check if user is Premium (Silver or Gold)
function isPremiumUser(user) {
  return (
    user?.subscription?.status === "active" &&
    ["silver", "gold"].includes(user?.subscription?.plan)
  );
}

// List user's resumes
router.get("/:uid", async (req, res) => {
  try {
    const user = await UserProfile.findOne({ uid: req.params.uid });
    if (!user) return res.status(404).json({ error: "User not found" });
    const resumes = await Resume.find({ uid: req.params.uid }).sort({ createdAt: -1 });
    res.json({ isPremium: isPremiumUser(user), resumes, defaultResumeId: user.defaultResumeId });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch resumes" });
  }
});

// Step 1: Send OTP for resume generation
router.post("/send-otp", async (req, res) => {
  try {
    const { uid } = req.body;
    const user = await UserProfile.findOne({ uid });
    if (!user) return res.status(404).json({ error: "User not found" });
    if (!isPremiumUser(user)) {
      return res.status(403).json({ error: "Resume Builder is exclusively for Silver & Gold Premium users." });
    }
    const otpRes = await generateAndSendOtp({
      identifier: user.email,
      uid: user.uid,
      purpose: "resume_builder",
    });
    res.json(otpRes);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
});

// Step 2: Verify OTP
router.post("/verify-otp", async (req, res) => {
  try {
    const { uid, otp } = req.body;
    const user = await UserProfile.findOne({ uid });
    if (!user) return res.status(404).json({ error: "User not found" });
    await verifyOtp({ identifier: user.email, purpose: "resume_builder", otp });
    res.json({ verified: true, message: "OTP verified. Proceed to ₹50 payment." });
  } catch (err) {
    res.status(err.statusCode || 400).json({ error: err.message });
  }
});

// Step 3: Create ₹50 Razorpay order for resume generation
router.post("/create-order", async (req, res) => {
  try {
    const { uid } = req.body;
    const user = await UserProfile.findOne({ uid });
    if (!user || !isPremiumUser(user)) {
      return res.status(403).json({ error: "Premium subscription required" });
    }

    const orderId = `order_res_${crypto.randomBytes(6).toString("hex")}`;
    const tx = await PaymentTransaction.create({
      uid,
      type: "resume",
      amount: config.RESUME_GENERATION_PRICE_INR,
      currency: "INR",
      razorpayOrderId: orderId,
      status: "created",
    });

    res.json({
      orderId,
      amount: config.RESUME_GENERATION_PRICE_INR * 100,
      currency: "INR",
      keyId: process.env.RAZORPAY_KEY_ID || "rzp_test_internsurf_demo",
      transactionId: tx._id,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to create resume payment order" });
  }
});

// Step 4: Verify payment & save generated resume (sets as default)
router.post("/generate", async (req, res) => {
  try {
    const { uid, razorpayOrderId, razorpayPaymentId, resumeData } = req.body;
    const tx = await PaymentTransaction.findOne({ razorpayOrderId, uid });
    if (!tx) return res.status(404).json({ error: "Payment order not found" });

    tx.razorpayPaymentId = razorpayPaymentId || `pay_res_${crypto.randomBytes(6).toString("hex")}`;
    tx.status = "paid";
    tx.invoiceNumber = `RES-${Date.now()}-${crypto.randomInt(100, 999)}`;
    await tx.save();

    await Resume.updateMany({ uid }, { isDefault: false });
    const resume = await Resume.create({
      uid,
      ...resumeData,
      isDefault: true,
      paymentTransactionId: tx._id,
      downloadHistory: [{ downloadedAt: new Date(), ipAddress: req.ip }],
    });

    await UserProfile.findOneAndUpdate({ uid }, { defaultResumeId: resume._id });
    res.status(201).json({ success: true, resume, transaction: tx });
  } catch (err) {
    console.error("Generate resume error:", err);
    res.status(500).json({ error: "Failed to generate and save resume" });
  }
});

// Set default resume
router.post("/set-default", async (req, res) => {
  try {
    const { uid, resumeId } = req.body;
    await Resume.updateMany({ uid }, { isDefault: false });
    await Resume.findOneAndUpdate({ _id: resumeId, uid }, { isDefault: true });
    await UserProfile.findOneAndUpdate({ uid }, { defaultResumeId: resumeId });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to set default resume" });
  }
});

module.exports = router;
