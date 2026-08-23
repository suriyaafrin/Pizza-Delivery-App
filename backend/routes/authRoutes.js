const express = require("express");
const crypto = require("crypto");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const { sendEmail } = require("../config/mailer");
const { protectUser } = require("../middleware/auth");

const router = express.Router();

const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

// @route   POST /api/auth/register
// @desc    Register a new user & send email verification link
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: "An account with this email already exists" });
    }

    const user = new User({ name, email: email.toLowerCase(), password });
    const rawToken = user.generateVerificationToken();
    await user.save();

    const verifyUrl = `${CLIENT_URL}/verify-email/${rawToken}`;
    await sendEmail({
      to: user.email,
      subject: "Verify your Pizza Hub account",
      html: `<p>Hi ${user.name},</p>
             <p>Welcome to Pizza Hub! Please verify your email by clicking the link below (valid for 24 hours):</p>
             <p><a href="${verifyUrl}">${verifyUrl}</a></p>`,
      text: `Verify your account: ${verifyUrl}`,
    });

    res.status(201).json({
      message: "Registration successful. Please check your email to verify your account.",
    });
  } catch (err) {
    res.status(500).json({ message: "Server error during registration", error: err.message });
  }
});

// @route   GET /api/auth/verify-email/:token
// @desc    Verify a user's email via the token emailed to them
router.get("/verify-email/:token", async (req, res) => {
  try {
    const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");
    const user = await User.findOne({
      verificationToken: hashedToken,
      verificationTokenExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: "Verification link is invalid or has expired" });
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;
    await user.save();

    res.json({ message: "Email verified successfully. You can now log in." });
  } catch (err) {
    res.status(500).json({ message: "Server error during verification", error: err.message });
  }
});

// @route   POST /api/auth/resend-verification
router.post("/resend-verification", async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: (email || "").toLowerCase() });
    if (!user) return res.status(404).json({ message: "No account found with that email" });
    if (user.isVerified) return res.status(400).json({ message: "Account is already verified" });

    const rawToken = user.generateVerificationToken();
    await user.save();
    const verifyUrl = `${CLIENT_URL}/verify-email/${rawToken}`;
    await sendEmail({
      to: user.email,
      subject: "Verify your Pizza Hub account",
      html: `<p>Click to verify: <a href="${verifyUrl}">${verifyUrl}</a></p>`,
    });

    res.json({ message: "Verification email resent" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// @route   POST /api/auth/login
// @desc    User login (JWT) - separate from admin login entirely
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || "").toLowerCase() });

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (!user.isVerified) {
      return res.status(403).json({ message: "Please verify your email before logging in" });
    }

    const token = generateToken({ id: user._id, role: "user" });
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    res.status(500).json({ message: "Server error during login", error: err.message });
  }
});

// @route   GET /api/auth/me
router.get("/me", protectUser, async (req, res) => {
  res.json({ user: req.user });
});

// @route   POST /api/auth/forgot-password
// @desc    Emails a password-reset link
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: (email || "").toLowerCase() });

    // Respond with a generic message either way so we don't leak which emails are registered
    const genericMsg = { message: "If that email is registered, a reset link has been sent." };
    if (!user) return res.json(genericMsg);

    const rawToken = user.generateResetToken();
    await user.save();

    const resetUrl = `${CLIENT_URL}/reset-password/${rawToken}`;
    await sendEmail({
      to: user.email,
      subject: "Reset your Pizza Hub password",
      html: `<p>You requested a password reset. This link is valid for 1 hour:</p>
             <p><a href="${resetUrl}">${resetUrl}</a></p>
             <p>If you didn't request this, you can safely ignore this email.</p>`,
    });

    res.json(genericMsg);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// @route   POST /api/auth/reset-password/:token
router.post("/reset-password/:token", async (req, res) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: "Reset link is invalid or has expired" });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: "Password reset successful. You can now log in." });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;
