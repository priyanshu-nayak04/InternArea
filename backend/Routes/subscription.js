const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const Razorpay = require("razorpay");
const UserProfile = require("../Model/UserProfile");
const PaymentTransaction = require("../Model/PaymentTransaction");
const config = require("../config/appConfig");
const { isWithinPaymentWindowIST } = require("../utils/timeUtils");
const { sendEmail } = require("../utils/emailService");

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || "rzp_test_internsurf_demo",
  key_secret: process.env.RAZORPAY_KEY_SECRET || "rzp_test_secret_internsurf_demo",
});

// Get available plans
router.get("/plans", (req, res) => {
  res.json(Object.values(config.SUBSCRIPTION_PLANS));
});

// Get user subscription & transaction history
router.get("/status/:uid", async (req, res) => {
  try {
    const user = await UserProfile.findOne({ uid: req.params.uid });
    if (!user) return res.status(404).json({ error: "User not found" });

    // Auto-reset quota if renewalDate has passed
    if (user.subscription?.renewalDate && new Date() > new Date(user.subscription.renewalDate)) {
      user.subscription.usedQuota = 0;
      user.subscription.renewalDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      await user.save();
    }

    const transactions = await PaymentTransaction.find({
      uid: req.params.uid,
      type: "subscription",
    }).sort({ createdAt: -1 });

    res.json({ subscription: user.subscription, transactions });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch subscription status" });
  }
});

// Create Razorpay order (restricted to 5:00 AM - 11:45 AM IST)
router.post("/create-order", async (req, res) => {
  try {
    const { uid, planId, billingDetails } = req.body;
    const plan = config.SUBSCRIPTION_PLANS[planId];
    if (!plan) return res.status(400).json({ error: "Invalid subscription plan" });

    if (plan.price === 0) {
      // Free plan activation
      const user = await UserProfile.findOneAndUpdate(
        { uid },
        {
          subscription: {
            plan: "free",
            status: "active",
            startDate: new Date(),
            renewalDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            monthlyQuota: plan.monthlyApplications,
            usedQuota: 0,
            isUnlimited: false,
          },
        },
        { new: true }
      );
      return res.json({ freeActivated: true, subscription: user.subscription });
    }

    if (!isWithinPaymentWindowIST()) {
      return res.status(403).json({
        error: "Payment initiation is only allowed between 5:00 AM and 11:45 AM IST.",
      });
    }

    const amountPaise = plan.price * 100;
    let orderId = `order_test_${crypto.randomBytes(6).toString("hex")}`;

    if (process.env.RAZORPAY_KEY_ID && !process.env.RAZORPAY_KEY_ID.includes("demo")) {
      const rzpOrder = await razorpay.orders.create({
        amount: amountPaise,
        currency: "INR",
        receipt: `sub_${uid.slice(0, 8)}_${Date.now()}`,
      });
      orderId = rzpOrder.id;
    }

    const tx = await PaymentTransaction.create({
      uid,
      type: "subscription",
      plan: plan.id,
      amount: plan.price,
      currency: "INR",
      razorpayOrderId: orderId,
      status: "created",
      billingDetails,
    });

    res.json({
      orderId,
      amount: amountPaise,
      currency: "INR",
      keyId: process.env.RAZORPAY_KEY_ID || "rzp_test_internsurf_demo",
      transactionId: tx._id,
      plan,
    });
  } catch (err) {
    console.error("Create order error:", err);
    res.status(500).json({ error: "Failed to initiate payment" });
  }
});

// Verify payment signature & activate subscription
router.post("/verify-payment", async (req, res) => {
  try {
    const { uid, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;
    const tx = await PaymentTransaction.findOne({ razorpayOrderId });
    if (!tx) return res.status(404).json({ error: "Transaction not found" });
    if (tx.uid !== uid) return res.status(403).json({ error: "Transaction ownership mismatch" });
    if (tx.status === "paid") return res.status(409).json({ error: "Duplicate payment verification" });

    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      return res.status(503).json({ error: "Payment gateway secret is not configured on the server" });
    }
    if (!razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({ error: "razorpayPaymentId and razorpaySignature are required" });
    }

    const expectedSig = crypto
      .createHmac("sha256", secret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");
    if (expectedSig !== razorpaySignature) {
      tx.status = "failed";
      await tx.save();
      return res.status(400).json({ error: "Invalid payment signature" });
    }

    const invoiceNumber = `INV-${Date.now()}-${crypto.randomInt(100, 999)}`;
    tx.razorpayPaymentId = razorpayPaymentId || `pay_test_${crypto.randomBytes(6).toString("hex")}`;
    tx.razorpaySignature = razorpaySignature || "test_verified";
    tx.status = "paid";
    tx.invoiceNumber = invoiceNumber;
    await tx.save();

    const plan = config.SUBSCRIPTION_PLANS[tx.plan];
    const startDate = new Date();
    const renewalDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const user = await UserProfile.findOneAndUpdate(
      { uid },
      {
        subscription: {
          plan: plan.id,
          status: "active",
          startDate,
          renewalDate,
          monthlyQuota: plan.monthlyApplications === Infinity ? 999999 : plan.monthlyApplications,
          usedQuota: 0,
          isUnlimited: plan.monthlyApplications === Infinity,
        },
      },
      { new: true }
    );

    if (user?.email) {
      await sendEmail({
        to: user.email,
        subject: `internsurf Subscription Invoice (${invoiceNumber})`,
        text: `Plan: ${plan.name} (₹${plan.price}/month)\nTransaction ID: ${tx.razorpayPaymentId}\nInvoice: ${invoiceNumber}\nValid until: ${renewalDate.toDateString()}`,
        html: `<h2>internsurf Subscription Confirmed</h2>
               <p><strong>Plan:</strong> ${plan.name} (₹${plan.price}/month)</p>
               <p><strong>Transaction ID:</strong> ${tx.razorpayPaymentId}</p>
               <p><strong>Invoice Number:</strong> ${invoiceNumber}</p>
               <p><strong>Valid Until:</strong> ${renewalDate.toDateString()}</p>`,
      });
    }

    res.json({ success: true, subscription: user.subscription, transaction: tx });
  } catch (err) {
    res.status(500).json({ error: "Payment verification failed" });
  }
});

// Cancel subscription
router.post("/cancel", async (req, res) => {
  try {
    const { uid } = req.body;
    const user = await UserProfile.findOneAndUpdate(
      { uid },
      { "subscription.status": "cancelled" },
      { new: true }
    );
    res.json({ success: true, subscription: user?.subscription });
  } catch (err) {
    res.status(500).json({ error: "Failed to cancel subscription" });
  }
});

module.exports = router;
