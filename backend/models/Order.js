const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
  {
    base: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Inventory",
      required: true,
    },
    sauce: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Inventory",
      required: true,
    },
    cheese: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Inventory",
      required: true,
    },
    vegetables: [{ type: mongoose.Schema.Types.ObjectId, ref: "Inventory" }],
    quantity: { type: Number, default: 1, min: 1 },
    lineTotal: { type: Number, required: true },
    // snapshot of names so the order remains readable even if inventory items are later renamed/removed
    snapshot: {
      base: String,
      sauce: String,
      cheese: String,
      vegetables: [String],
    },
  },
  { _id: false },
);

const ORDER_STATUSES = [
  "Order Received",
  "In Kitchen",
  "Sent to Delivery",
  "Delivered",
  "Cancelled",
];

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: [orderItemSchema],
    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, default: 60 },
    total: { type: Number, required: true },
    status: { type: String, enum: ORDER_STATUSES, default: "Order Received" },
    statusHistory: [
      {
        status: { type: String, enum: ORDER_STATUSES },
        changedAt: { type: Date, default: Date.now },
      },
    ],
    payment: {
      provider: { type: String, default: "sslcommerz" },
      tranId: { type: String },
      valId: { type: String },
      status: {
        type: String,
        enum: ["pending", "paid", "failed"],
        default: "pending",
      },
    },
    deliveryAddress: { type: String, required: true },
    contactPhone: { type: String, required: true },
  },
  { timestamps: true },
);

orderSchema.pre("save", function (next) {
  if (this.isModified("status") || this.isNew) {
    this.statusHistory.push({ status: this.status, changedAt: new Date() });
  }
  next();
});

module.exports = mongoose.model("Order", orderSchema);
module.exports.ORDER_STATUSES = ORDER_STATUSES;
