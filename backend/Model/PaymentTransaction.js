const mongoose = require("mongoose");

const PaymentTransactionSchema = new mongoose.Schema(
  {
    uid: { type: String, required: true, index: true },
    type: { type: String, enum: ["subscription", "resume", "course"], required: true },
    plan: { type: String, enum: ["free", "bronze", "silver", "gold", null], default: null },
    amount: { type: Number, required: true },
    currency: { type: String, default: "INR" },
    razorpayOrderId: { type: String, required: true, unique: true },
    razorpayPaymentId: { type: String, default: "" },
    razorpaySignature: { type: String, default: "" },
    status: { type: String, enum: ["created", "paid", "failed", "cancelled"], default: "created" },
    invoiceNumber: { type: String, unique: true, sparse: true },
    billingDetails: {
      name: String,
      email: String,
      phone: String,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PaymentTransaction", PaymentTransactionSchema);
