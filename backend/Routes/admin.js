
const UserProfile = require("../Model/UserProfile");
const AdminUser = require("../Model/AdminUser");
const bcrypt = require("bcryptjs");
const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");

const adminuser = process.env.ADMIN_USER;
const adminpass = process.env.ADMIN_PASS;

console.log("Admin config:", {
  userLoaded: !!adminuser,
  passwordLoaded: !!adminpass,
  jwtLoaded: !!process.env.JWT_SECRET
});

router.post("/register", async (req, res) => {
  try {
    const adminCount = await AdminUser.countDocuments();
    if (adminCount > 0) {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(403).json({ success: false, message: "Only an existing admin can register new admins" });
      }
      try {
        const decoded = jwt.verify(authHeader.split(" ")[1], process.env.JWT_SECRET);
        if (decoded.role !== "admin") {
          return res.status(403).json({ success: false, message: "Admin access required" });
        }
      } catch {
        return res.status(401).json({ success: false, message: "Invalid admin token" });
      }
    }

    const { name, email, username, phone, department, password } = req.body;
    if (!name || !email || !username || !phone || !password) {
      return res.status(400).json({ success: false, message: "All required fields must be filled" });
    }
    const existing = await AdminUser.findOne({ $or: [{ email: email.toLowerCase() }, { username }] });
    if (existing) {
      return res.status(409).json({ success: false, message: "Admin with this email or username already exists" });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const admin = await AdminUser.create({ name, email, username, phone, department, passwordHash });
    const token = jwt.sign({ id: admin._id, username: admin.username, role: "admin" }, process.env.JWT_SECRET, { expiresIn: "1h" });
    return res.status(201).json({ success: true, message: "Admin registered successfully", token });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to register admin" });
  }
});

router.post("/adminlogin", async (req, res) => {
  const { username, password } = req.body;

  // 1. Check registered AdminUser in MongoDB
  try {
    const dbAdmin = await AdminUser.findOne({ $or: [{ username }, { email: String(username).toLowerCase() }] });
    if (dbAdmin && (await bcrypt.compare(password, dbAdmin.passwordHash))) {
      const token = jwt.sign(
        { id: dbAdmin._id, username: dbAdmin.username, role: "admin" },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
      );
      return res.status(200).json({ success: true, message: "Admin login successful", token });
    }
  } catch (e) {
    // Fall through to env check
  }

  // 2. Fallback to .env ADMIN_USER / ADMIN_PASS
  if (adminuser && adminpass && username === adminuser && password === adminpass) {

    const token = jwt.sign(
      { username: adminuser, role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    return res.status(200).json({
      success: true,
      message: "Admin login successful",
      token: token
    });

  } else {
    return res.status(401).json({
      success: false,
      message: "Invalid credentials"
    });
  }
});

const { verifyAdmin } = require("../utils/adminAuth");

router.get("/dashboard", verifyAdmin, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to Admin Dashboard",
    admin: req.admin.username
  });
});


// GET ALL USERS
router.get("/users", verifyAdmin, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit) || 10)
    );

    const search = req.query.search?.trim();

    let filter = {};

    if (search) {
      const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const regex = new RegExp(escapedSearch, "i");

      filter = {
        $or: [
          { name: regex },
          { username: regex },
          { email: regex },
          { phoneNumber: regex }
        ]
      };
    }

    const totalUsers = await UserProfile.countDocuments(filter);

    const users = await UserProfile.find(filter)
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return res.status(200).json({
      success: true,
      totalUsers,
      currentPage: page,
      totalPages: Math.ceil(totalUsers / limit),
      users
    });

  } catch (error) {
    console.error("Admin users error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch users"
    });
  }
});

module.exports = router;
