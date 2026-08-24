const express = require("express");
const SSLCommerzPayment = require("sslcommerz-lts");
const { protectUser } = require("../middleware/auth");
const PendingOrder = require("../models/PendingOrder");
const { createOrderFromCart } = require("../services/orderService");

const router = express.Router();

const store_id = process.env.SSLCOMMERZ_STORE_ID;
const store_passwd = process.env.SSLCOMMERZ_STORE_PASSWORD;
const is_live = process.env.SSLCOMMERZ_IS_LIVE === "true";
const SERVER_URL = process.env.SERVER_URL || "http://localhost:5000";
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

// @route   POST /api/payment/create-order
// @desc    Stores the pending order and starts an SSLCommerz sandbox session.
//          Returns a GatewayPageURL the frontend redirects the browser to.
router.post("/create-order", protectUser, async (req, res) => {
  try {
    const { items, deliveryAddress, contactPhone, amount } = req.body;
    if (!items?.length || !deliveryAddress || !contactPhone || !amount || amount <= 0) {
      return res.status(400).json({ message: "items, deliveryAddress, contactPhone and amount are required" });
    }

    const tran_id = `pizza_${req.user._id}_${Date.now()}`;

    await PendingOrder.create({
      tranId: tran_id,
      user: req.user._id,
      items,
      deliveryAddress,
      contactPhone,
      amount,
    });

    const data = {
      total_amount: amount,
      currency: "BDT",
      tran_id,
      success_url: `${SERVER_URL}/api/payment/success`,
      fail_url: `${SERVER_URL}/api/payment/fail`,
      cancel_url: `${SERVER_URL}/api/payment/cancel`,
      ipn_url: `${SERVER_URL}/api/payment/ipn`,
      shipping_method: "Courier",
      product_name: "Pizza Order",
      product_category: "Food",
      product_profile: "general",
      cus_name: req.user.name || "Customer",
      cus_email: req.user.email,
      cus_add1: deliveryAddress,
      cus_city: "Dhaka",
      cus_postcode: "1200",
      cus_country: "Bangladesh",
      cus_phone: contactPhone,
      ship_name: req.user.name || "Customer",
      ship_add1: deliveryAddress,
      ship_city: "Dhaka",
      ship_postcode: "1200",
      ship_country: "Bangladesh",
    };

    const sslcz = new SSLCommerzPayment(store_id, store_passwd, is_live);
    const apiResponse = await sslcz.init(data);

    if (!apiResponse?.GatewayPageURL) {
      await PendingOrder.deleteOne({ tranId: tran_id });
      return res.status(500).json({ message: "Failed to initiate SSLCommerz session", details: apiResponse });
    }

    res.json({ gatewayUrl: apiResponse.GatewayPageURL });
  } catch (err) {
    res.status(500).json({ message: "Failed to create SSLCommerz session", error: err.message });
  }
});

// SSLCommerz redirects the user's browser here (as a POST) after payment.
// These are NOT called by your frontend JS — SSLCommerz's servers call them.
router.post("/success", async (req, res) => {
  const { tran_id, val_id } = req.body;
  try {
    const sslcz = new SSLCommerzPayment(store_id, store_passwd, is_live);
    const validation = await sslcz.validate({ val_id });

    if (!["VALID", "VALIDATED"].includes(validation.status)) {
      return res.redirect(`${CLIENT_URL}/order-summary?payment=failed`);
    }

    const pending = await PendingOrder.findOne({ tranId: tran_id });
    if (!pending) {
      return res.redirect(`${CLIENT_URL}/order-summary?payment=error`);
    }

    const order = await createOrderFromCart({
      userId: pending.user,
      items: pending.items,
      deliveryAddress: pending.deliveryAddress,
      contactPhone: pending.contactPhone,
      payment: { provider: "sslcommerz", tranId: tran_id, valId: val_id, status: "paid" },
    });

    await PendingOrder.deleteOne({ tranId: tran_id });

    return res.redirect(`${CLIENT_URL}/orders/${order._id}`);
  } catch (err) {
    console.error("SSLCommerz success handler error:", err);
    return res.redirect(`${CLIENT_URL}/order-summary?payment=error`);
  }
});

router.post("/fail", async (req, res) => {
  await PendingOrder.deleteOne({ tranId: req.body.tran_id }).catch(() => {});
  res.redirect(`${CLIENT_URL}/order-summary?payment=failed`);
});

router.post("/cancel", async (req, res) => {
  await PendingOrder.deleteOne({ tranId: req.body.tran_id }).catch(() => {});
  res.redirect(`${CLIENT_URL}/order-summary?payment=cancelled`);
});

// Server-to-server confirmation ping from SSLCommerz — just acknowledge it
router.post("/ipn", (req, res) => {
  res.status(200).send("IPN received");
});

module.exports = router;