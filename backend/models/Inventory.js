const mongoose = require("mongoose");

// A single flexible model covers bases, sauces, cheeses and vegetables -
// distinguished by `category`. Each item tracks current stock and the
// low-stock threshold used by the cron alert job.
const inventorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: ["base", "sauce", "cheese", "vegetable"],
    },
    stock: { type: Number, required: true, default: 0, min: 0 },
    unit: { type: String, default: "units" },
    lowStockThreshold: { type: Number, default: 20 },
    priceDelta: { type: Number, default: 0 }, // extra cost this option adds (BDT), 0 for included items
    isActive: { type: Boolean, default: true },
    lastAlertSentAt: { type: Date, default: null }, // avoids spamming admin every cron tick
  },
  { timestamps: true }
);

inventorySchema.index({ category: 1, name: 1 }, { unique: true });

module.exports = mongoose.model("Inventory", inventorySchema);
