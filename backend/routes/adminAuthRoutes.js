const express = require("express");
const Admin = require("../models/Admin");
const generateToken = require("../utils/generateToken");
const { protectAdmin } = require("../middleware/auth");

const router = express.Router();

// Admin accounts are NOT self-service. There is no "admin register" endpoint
// exposed to the public app - accounts are created via seed.js or directly
// by a super-admin, which keeps the admin login completely unreachable from
// the user registration/login flow as required.

// @route   POST /api/admin/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const admin = await Admin.findOne({ email: (email || "").toLowerCase() });

    if (!admin || !(await admin.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid admin credentials" });
    }

    const token = generateToken({ id: admin._id, role: "admin" });
    res.json({
      token,
      admin: { id: admin._id, name: admin.name, email: admin.email },
    });
  } catch (err) {
    res.status(500).json({ message: "Server error during admin login", error: err.message });
  }
});

// @route   GET /api/admin/auth/me
router.get("/me", protectAdmin, async (req, res) => {
  res.json({ admin: req.admin });
});

module.exports = router;
