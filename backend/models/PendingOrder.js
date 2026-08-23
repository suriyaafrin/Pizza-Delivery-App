const mongoose = require("mongoose");

const pendingOrderSchema = new mongoose.Schema({
  tranId: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  items: { type: Array, required: true },
  deliveryAddress: { type: String, required: true },
  contactPhone: { type: String, required: true },
  amount: { type: Number, required: true },
  // Auto-deletes after 1 hour in case the user never completes payment
  createdAt: { type: Date, default: Date.now, expires: 3600 },
});

module.exports = mongoose.model("PendingOrder", pendingOrderSchema);