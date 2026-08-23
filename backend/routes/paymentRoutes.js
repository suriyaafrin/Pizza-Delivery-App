const express = require("express");
const crypto = require("crypto");
const Razorpay = require("razorpay");
const { protectUser } = require("../middleware/auth");

const router = express.Router();

// Razorpay client - uses TEST MODE keys from .env. In test mode, the
// checkout widget shows a "Success" / "Failure" simulation button instead of
// real card entry, per Razorpay's documented test flow.
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// @route   POST /api/payment/create-order
// @desc    Creates a Razorpay order for the given amount (in BDT, converted to paise-equivalent smallest unit)
router.post("/create-order", protectUser, async (req, res) => {
  try {
    const { amount } = req.body; // amount in the display currency (e.g. BDT), not smallest unit
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: "A valid amount is required" });
    }

    const options = {
      amount: Math.round(amount * 100), // Razorpay expects the smallest currency unit
      currency: "BDT",
      receipt: `receipt_${req.user._id}_${Date.now()}`,
      notes: { userId: req.user._id.toString() },
    };

    const razorpayOrder = await razorpay.orders.create(options);
    res.json({
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to create Razorpay order", error: err.message });
  }
});

// @route   POST /api/payment/verify
// @desc    Verifies the Razorpay payment signature returned by the checkout widget
router.post("/verify", protectUser, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: "Missing payment verification fields" });
    }

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const isValid = expectedSignature === razorpay_signature;
    if (!isValid) {
      return res.status(400).json({ verified: false, message: "Payment signature verification failed" });
    }

    res.json({ verified: true, message: "Payment verified successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error verifying payment", error: err.message });
  }
});

module.exports = router;
