const express = require("express");
const Order = require("../models/Order");
const { protectUser, protectAdmin } = require("../middleware/auth");
const { emitOrderStatusUpdate } = require("../socket");
const { ORDER_STATUSES } = require("../models/Order");
const { createOrderFromCart } = require("../services/orderService");

const router = express.Router();

// @route   POST /api/orders
// @desc    Direct order placement (kept for potential future Cash-on-Delivery
//          support). The main SSLCommerz flow creates orders via
//          orderService.createOrderFromCart directly from the payment
//          success callback, not through this route.
router.post("/", protectUser, async (req, res) => {
  try {
    const { items, deliveryAddress, contactPhone } = req.body;
    if (!items || !items.length || !deliveryAddress || !contactPhone) {
      return res.status(400).json({ message: "items, deliveryAddress and contactPhone are required" });
    }

    const order = await createOrderFromCart({
      userId: req.user._id,
      items,
      deliveryAddress,
      contactPhone,
      payment: { provider: "cod", status: "pending" },
    });

    res.status(201).json(order);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message || "Server error placing order" });
  }
});

// @route   GET /api/orders/mine
router.get("/mine", protectUser, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: "Server error fetching orders", error: err.message });
  }
});

// @route   GET /api/orders/mine/:id
router.get("/mine/:id", protectUser, async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: "Server error fetching order", error: err.message });
  }
});

// -------------------- ADMIN ORDER MANAGEMENT --------------------

router.get("/", protectAdmin, async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const orders = await Order.find(filter).populate("user", "name email").sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: "Server error fetching orders", error: err.message });
  }
});

router.patch("/:id/status", protectAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${ORDER_STATUSES.join(", ")}` });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });

    order.status = status;
    await order.save();

    emitOrderStatusUpdate(order.user.toString(), order);

    res.json(order);
  } catch (err) {
    res.status(500).json({ message: "Server error updating order status", error: err.message });
  }
});

module.exports = router;