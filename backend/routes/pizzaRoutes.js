const express = require("express");
const Inventory = require("../models/Inventory");

const router = express.Router();

// @route   GET /api/pizza/options
// @desc    Returns available (in-stock, active) bases/sauces/cheeses/vegetables
//          for the custom pizza builder, grouped by category.
router.get("/options", async (req, res) => {
  try {
    const items = await Inventory.find({ isActive: true }).sort({ name: 1 });

    const grouped = { base: [], sauce: [], cheese: [], vegetable: [] };
    for (const item of items) {
      grouped[item.category].push({
        _id: item._id,
        name: item.name,
        inStock: item.stock > 0,
        stock: item.stock,
        priceDelta: item.priceDelta,
      });
    }

    res.json(grouped);
  } catch (err) {
    res.status(500).json({ message: "Server error fetching pizza options", error: err.message });
  }
});

// @route   GET /api/pizza/varieties
// @desc    A small curated list of "signature" pizza varieties shown on the
//          user dashboard as quick-order shortcuts (still built from the same
//          inventory items under the hood).
router.get("/varieties", async (req, res) => {
  const varieties = [
    {
      key: "margherita",
      name: "Classic Margherita",
      description: "Tomato sauce, mozzarella, fresh basil on a classic base.",
      basePrice: 350,
      image: "margherita",
    },
    {
      key: "pepperoni",
      name: "Pepperoni Feast",
      description: "Spicy pepperoni, extra mozzarella, tomato sauce.",
      basePrice: 420,
      image: "pepperoni",
    },
    {
      key: "veggie-supreme",
      name: "Veggie Supreme",
      description: "Loaded with bell peppers, onions, mushrooms, corn & olives.",
      basePrice: 400,
      image: "veggie-supreme",
    },
    {
      key: "bbq-chicken",
      name: "BBQ Chicken",
      description: "BBQ sauce, grilled chicken, red onions, mozzarella.",
      basePrice: 460,
      image: "bbq-chicken",
    },
    {
      key: "four-cheese",
      name: "Four Cheese",
      description: "A rich blend of four cheeses on a thin crust base.",
      basePrice: 440,
      image: "four-cheese",
    },
    {
      key: "custom",
      name: "Build Your Own",
      description: "Pick your base, sauce, cheese and vegetables step by step.",
      basePrice: 300,
      image: "custom",
    },
  ];
  res.json(varieties);
});

module.exports = router;
