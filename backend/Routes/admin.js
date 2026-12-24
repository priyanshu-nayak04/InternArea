
const UserProfile = require("../Model/UserProfile");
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

router.post("/adminlogin", (req, res) => {
  const { username, password } = req.body;
  console.log("Login Debug:", {
    receivedUsername: username,
    usernameMatches: username === adminuser,
    passwordReceived: typeof password === "string",
    passwordMatches: password === adminpass
  });

  if (username === adminuser && password === adminpass) {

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
