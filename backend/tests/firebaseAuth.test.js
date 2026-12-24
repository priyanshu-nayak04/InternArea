const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const http = require("node:http");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret_for_unit_tests";

// Mock firebaseAdmin before requiring authProfile
const firebaseAdmin = require("../utils/firebaseAdmin");
let mockVerifyImpl = async (token) => {
  if (token === "valid_fb_token") {
    return {
      uid: "fb_uid_1",
      email: "student@test.com",
      name: "Test Student",
      picture: "https://example.com/pic.jpg",
    };
  }
  const err = new Error("Invalid token");
  throw err;
};
firebaseAdmin.verifyFirebaseIdToken = (t) => mockVerifyImpl(t);

// Mock Mongoose models & otpService for isolated unit/integration testing
const UserProfile = require("../Model/UserProfile");
const LoginHistory = require("../Model/LoginHistory");
const otpService = require("../utils/otpService");
const { signUserToken } = require("../utils/userAuth");

const fakeUsers = new Map();
const fakeSessions = new Map();

UserProfile.findOne = async (query) => {
  if (query.uid) return fakeUsers.get(query.uid) || null;
  return null;
};
UserProfile.create = async (data) => {
  const doc = {
    ...data,
    trustedDevices: [],
    save: async () => doc,
  };
  fakeUsers.set(data.uid, doc);
  return doc;
};
UserProfile.findOneAndUpdate = async (query, update) => {
  const u = fakeUsers.get(query.uid);
  if (!u) return null;
  Object.assign(u, update);
  return u;
};

LoginHistory.create = async (data) => {
  fakeSessions.set(data.sessionId, { ...data });
  return data;
};
LoginHistory.findOneAndUpdate = async (query, update) => {
  const s = fakeSessions.get(query.sessionId);
  if (s && (!query.uid || s.uid === query.uid)) {
    Object.assign(s, update);
  }
  return s;
};
LoginHistory.find = () => ({
  sort: () => ({
    limit: async () => Array.from(fakeSessions.values()),
  }),
});

let lastOtpArgs = null;
otpService.generateAndSendOtp = async (args) => {
  lastOtpArgs = args;
  return { message: "OTP sent", expiresInMinutes: 10, devOtp: "123456" };
};
otpService.verifyOtp = async ({ uid, sessionId, otp }) => {
  if (!lastOtpArgs || lastOtpArgs.uid !== uid || lastOtpArgs.sessionId !== sessionId) {
    const err = new Error("OTP session mismatch");
    err.statusCode = 400;
    throw err;
  }
  if (otp !== "123456") {
    const err = new Error("Invalid OTP");
    err.statusCode = 400;
    throw err;
  }
  return { verified: true };
};

const authProfileRouter = require("../Routes/authProfile");
const app = express();
app.use(express.json());
app.use("/api/auth", authProfileRouter);

async function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, () => {
      const { port } = server.address();
      const data = body ? JSON.stringify(body) : null;
      const req = http.request(
        {
          hostname: "127.0.0.1",
          port,
          path,
          method,
          headers: {
            "Content-Type": "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0",
            ...headers,
          },
        },
        (res) => {
          let raw = "";
          res.on("data", (c) => (raw += c));
          res.on("end", () => {
            server.close();
            resolve({ status: res.statusCode, body: raw ? JSON.parse(raw) : {} });
          });
        }
      );
      req.on("error", (e) => {
        server.close();
        reject(e);
      });
      if (data) req.write(data);
      req.end();
    });
  });
}

test("1. Missing Firebase token is rejected with 401", async () => {
  const res = await request("POST", "/api/auth/sync", {});
  assert.equal(res.status, 401);
});

test("2. Invalid Firebase token is rejected with 401", async () => {
  const res = await request("POST", "/api/auth/sync", {}, { Authorization: "Bearer bad_token" });
  assert.equal(res.status, 401);
});

test("3-6. Valid Firebase sync ignores spoofed body UID, binds OTP to session, and withholds JWT until OTP verified", async () => {
  fakeUsers.clear();
  fakeSessions.clear();
  const syncRes = await request(
    "POST",
    "/api/auth/sync",
    { uid: "spoofed_uid", email: "spoof@evil.com" },
    { Authorization: "Bearer valid_fb_token" }
  );
  assert.equal(syncRes.status, 200);
  assert.equal(syncRes.body.user.uid, "fb_uid_1");
  assert.equal(syncRes.body.otpRequired, true);
  assert.equal(syncRes.body.token, undefined);
  assert.ok(syncRes.body.sessionId);
  assert.equal(lastOtpArgs.uid, "fb_uid_1");
  assert.equal(lastOtpArgs.sessionId, syncRes.body.sessionId);

  // Wrong sessionId fails OTP verification
  const badSessionRes = await request(
    "POST",
    "/api/auth/verify-login-otp",
    { otp: "123456", purpose: syncRes.body.otpPurpose, sessionId: "wrong_session" },
    { Authorization: "Bearer valid_fb_token" }
  );
  assert.equal(badSessionRes.status, 400);

  // Valid OTP + sessionId issues backend JWT
  const verifyRes = await request(
    "POST",
    "/api/auth/verify-login-otp",
    { otp: "123456", purpose: syncRes.body.otpPurpose, sessionId: syncRes.body.sessionId },
    { Authorization: "Bearer valid_fb_token" }
  );
  assert.equal(verifyRes.status, 200);
  assert.equal(verifyRes.body.verified, true);
  assert.ok(verifyRes.body.token);
});

test("7. Cross-user profile access is rejected with 403", async () => {
  const token = signUserToken({ uid: "fb_uid_1", email: "student@test.com", role: "student" });
  const res = await request("GET", "/api/auth/profile/other_uid", null, {
    Authorization: `Bearer ${token}`,
  });
  assert.equal(res.status, 403);
});

test("8. Unauthorized password change is rejected with 401", async () => {
  const res = await request("POST", "/api/auth/change-password", { newPassword: "newpassword123" });
  assert.equal(res.status, 401);
});

test("9. Unauthorized session revocation is rejected with 401", async () => {
  const res = await request("POST", "/api/auth/revoke-session", { sessionId: "s1" });
  assert.equal(res.status, 401);
});
