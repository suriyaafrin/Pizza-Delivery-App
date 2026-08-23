const express = require("express");
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Inventory = require("../models/Inventory");
const { protectUser, protectAdmin } = require("../middleware/auth");
const { emitOrderStatusUpdate, emitNewOrder, emitInventoryUpdate } = require("../socket");
const { checkAndAlertItem } = require("../jobs/stockAlertJob");
const { ORDER_STATUSES } = require("../models/Order");

const router = express.Router();

const DELIVERY_FEE = 60;

// Helper: pull an inventory item and validate it belongs to the expected category
const getItem = async (id, category) => {
  const item = await Inventory.findById(id);
  if (!item || item.category !== category || !item.isActive) return null;
  return item;
};

// @route   POST /api/orders
// @desc    Places a new order. Expects payment to already be confirmed
//          (Razorpay test-mode "Success") before this is called, OR is
//          called immediately after /api/payment/verify succeeds.
//          Decrements inventory stock for every ingredient used.
router.post("/", protectUser, async (req, res) => {
  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    const { items, deliveryAddress, contactPhone, payment } = req.body;
    if (!items || !items.length || !deliveryAddress || !contactPhone) {
      await session.abortTransaction();
      return res.status(400).json({ message: "items, deliveryAddress and contactPhone are required" });
    }

    let subtotal = 0;
    const preparedItems = [];

    for (const line of items) {
      const { baseId, sauceId, cheeseId, vegetableIds = [], quantity = 1 } = line;

      const base = await getItem(baseId, "base");
      const sauce = await getItem(sauceId, "sauce");
      const cheese = await getItem(cheeseId, "cheese");
      if (!base || !sauce || !cheese) {
        await session.abortTransaction();
        return res.status(400).json({ message: "Invalid or unavailable base/sauce/cheese selected" });
      }

      const vegetables = [];
      for (const vId of vegetableIds) {
        const veg = await getItem(vId, "vegetable");
        if (!veg) {
          await session.abortTransaction();
          return res.status(400).json({ message: "Invalid or unavailable vegetable selected" });
        }
        vegetables.push(veg);
      }

      // Stock check
      if (base.stock < quantity || sauce.stock < quantity || cheese.stock < quantity) {
        await session.abortTransaction();
        return res.status(409).json({ message: `Insufficient stock for ${base.name}/${sauce.name}/${cheese.name}` });
      }
      for (const veg of vegetables) {
        if (veg.stock < quantity) {
          await session.abortTransaction();
          return res.status(409).json({ message: `Insufficient stock for ${veg.name}` });
        }
      }

      const unitPrice =
        300 + base.priceDelta + sauce.priceDelta + cheese.priceDelta +
        vegetables.reduce((sum, v) => sum + v.priceDelta, 0);
      const lineTotal = unitPrice * quantity;
      subtotal += lineTotal;

      preparedItems.push({
        base: base._id,
        sauce: sauce._id,
        cheese: cheese._id,
        vegetables: vegetables.map((v) => v._id),
        quantity,
        lineTotal,
        snapshot: {
          base: base.name,
          sauce: sauce.name,
          cheese: cheese.name,
          vegetables: vegetables.map((v) => v.name),
        },
        _stockRefs: { base, sauce, cheese, vegetables }, // used below, stripped before save
      });
    }

    // Decrement stock for every ingredient used
    const touchedItems = [];
    for (const line of preparedItems) {
      const { base, sauce, cheese, vegetables } = line._stockRefs;
      base.stock -= line.quantity;
      sauce.stock -= line.quantity;
      cheese.stock -= line.quantity;
      for (const veg of vegetables) veg.stock -= line.quantity;

      await base.save({ session });
      await sauce.save({ session });
      await cheese.save({ session });
      for (const veg of vegetables) await veg.save({ session });

      touchedItems.push(base, sauce, cheese, ...vegetables);
      delete line._stockRefs;
    }

    const total = subtotal + DELIVERY_FEE;

    const order = new Order({
      user: req.user._id,
      items: preparedItems,
      subtotal,
      deliveryFee: DELIVERY_FEE,
      total,
      deliveryAddress,
      contactPhone,
      payment: {
        provider: "razorpay",
        razorpayOrderId: payment?.razorpay_order_id,
        razorpayPaymentId: payment?.razorpay_payment_id,
        razorpaySignature: payment?.razorpay_signature,
        status: payment?.razorpay_payment_id ? "paid" : "pending",
      },
    });

    await order.save({ session });
    await session.commitTransaction();

    // Post-commit side effects (real-time + low stock alerts) - fire and forget
    emitNewOrder(order);
    for (const item of touchedItems) {
      emitInventoryUpdate(item);
      checkAndAlertItem(item);
    }

    res.status(201).json(order);
  } catch (err) {
    await session.abortTransaction();
    res.status(500).json({ message: "Server error placing order", error: err.message });
  } finally {
    session.endSession();
  }
});

// @route   GET /api/orders/mine
// @desc    Current user's order history + live status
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

// @route   GET /api/orders
// @desc    Admin: view all incoming orders (optionally filter by status)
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

// @route   PATCH /api/orders/:id/status
// @desc    Admin: update an order's status - pushed live to the customer via socket.io
router.patch("/:id/status", protectAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${ORDER_STATUSES.join(", ")}` });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });

    order.status = status; // pre-save hook appends to statusHistory
    await order.save();

    emitOrderStatusUpdate(order.user.toString(), order);

    res.json(order);
  } catch (err) {
    res.status(500).json({ message: "Server error updating order status", error: err.message });
  }
});

module.exports = router;
