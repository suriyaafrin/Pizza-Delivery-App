const express = require("express");
const Inventory = require("../models/Inventory");
const { protectAdmin } = require("../middleware/auth");
const { emitInventoryUpdate } = require("../socket");
const { checkAndAlertItem } = require("../jobs/stockAlertJob");

const router = express.Router();

// All inventory management routes are admin-only.

// @route   GET /api/inventory
// @desc    Full inventory dashboard - stock of bases, sauces, cheeses, vegetables
router.get("/", protectAdmin, async (req, res) => {
  try {
    const items = await Inventory.find().sort({ category: 1, name: 1 });
    const grouped = { base: [], sauce: [], cheese: [], vegetable: [] };
    for (const item of items) grouped[item.category].push(item);
    res.json({ items, grouped });
  } catch (err) {
    res.status(500).json({ message: "Server error fetching inventory", error: err.message });
  }
});

// @route   POST /api/inventory
// @desc    Create a new inventory item (e.g. add a new sauce option)
router.post("/", protectAdmin, async (req, res) => {
  try {
    const { name, category, stock, unit, lowStockThreshold, priceDelta } = req.body;
    if (!name || !category) {
      return res.status(400).json({ message: "name and category are required" });
    }
    const item = await Inventory.create({
      name,
      category,
      stock: stock ?? 0,
      unit,
      lowStockThreshold,
      priceDelta,
    });
    res.status(201).json(item);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: "An item with this name already exists in this category" });
    }
    res.status(500).json({ message: "Server error creating item", error: err.message });
  }
});

// @route   PATCH /api/inventory/:id/stock
// @desc    Manual stock update for a single inventory item (admin sets an
//          absolute new value or adjusts by a delta).
router.patch("/:id/stock", protectAdmin, async (req, res) => {
  try {
    const { stock, delta } = req.body;
    const item = await Inventory.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Inventory item not found" });

    if (typeof stock === "number") {
      item.stock = Math.max(0, stock);
    } else if (typeof delta === "number") {
      item.stock = Math.max(0, item.stock + delta);
    } else {
      return res.status(400).json({ message: "Provide either 'stock' (absolute) or 'delta' (relative)" });
    }

    await item.save();
    emitInventoryUpdate(item);

    // Manual restocks above the threshold should reset the alert cooldown so
    // a future dip below threshold triggers a fresh email.
    if (item.stock > item.lowStockThreshold && item.lastAlertSentAt) {
      item.lastAlertSentAt = null;
      await item.save();
    } else {
      // if admin update pushed stock below threshold, fire an immediate check
      await checkAndAlertItem(item);
    }

    res.json(item);
  } catch (err) {
    res.status(500).json({ message: "Server error updating stock", error: err.message });
  }
});

// @route   PATCH /api/inventory/:id
// @desc    Update item metadata (name, threshold, price, active flag)
router.patch("/:id", protectAdmin, async (req, res) => {
  try {
    const allowed = ["name", "lowStockThreshold", "priceDelta", "isActive", "unit"];
    const updates = {};
    for (const key of allowed) if (key in req.body) updates[key] = req.body[key];

    const item = await Inventory.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!item) return res.status(404).json({ message: "Inventory item not found" });

    emitInventoryUpdate(item);
    res.json(item);
  } catch (err) {
    res.status(500).json({ message: "Server error updating item", error: err.message });
  }
});

// @route   DELETE /api/inventory/:id
router.delete("/:id", protectAdmin, async (req, res) => {
  try {
    const item = await Inventory.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: "Inventory item not found" });
    res.json({ message: "Item removed" });
  } catch (err) {
    res.status(500).json({ message: "Server error deleting item", error: err.message });
  }
});

module.exports = router;
