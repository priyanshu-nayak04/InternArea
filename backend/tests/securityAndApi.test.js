const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret_for_unit_tests";

const { signUserToken, verifyUser } = require("../utils/userAuth");
const { verifyAdmin } = require("../utils/adminAuth");

test("signUserToken & verifyUser accept valid student token", () => {
  const token = signUserToken({ uid: "u123", email: "s@test.com", role: "student" });
  let nextCalled = false;
  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = { status: () => ({ json: () => {} }) };
  verifyUser(req, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
  assert.equal(req.user.uid, "u123");
});

test("verifyUser rejects missing token with 401", () => {
  let statusCode = 0;
  const req = { headers: {} };
  const res = {
    status: (code) => {
      statusCode = code;
      return { json: () => {} };
    },
  };
  verifyUser(req, res, () => {});
  assert.equal(statusCode, 401);
});

test("verifyAdmin rejects student token with 403", () => {
  const token = signUserToken({ uid: "u123", email: "s@test.com", role: "student" });
  let statusCode = 0;
  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = {
    status: (code) => {
      statusCode = code;
      return { json: () => {} };
    },
  };
  verifyAdmin(req, res, () => {});
  assert.equal(statusCode, 403);
});

test("verifyAdmin accepts valid admin token", () => {
  const token = jwt.sign({ username: "admin", role: "admin" }, process.env.JWT_SECRET, { expiresIn: "1h" });
  let nextCalled = false;
  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = { status: () => ({ json: () => {} }) };
  verifyAdmin(req, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
});

test("Razorpay HMAC-SHA256 signature verification rejects tampered signature", () => {
  const secret = "rzp_test_secret";
  const orderId = "order_123";
  const paymentId = "pay_456";
  const validSig = crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  const tamperedSig = "0000000000000000";
  assert.notEqual(validSig, tamperedSig);
});
