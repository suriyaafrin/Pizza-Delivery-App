require("dotenv").config();
const express = require("express");
const cors = require("cors");
const http = require("http");
const connectDB = require("./config/db");
const { initSocket } = require("./socket");
const { scheduleStockAlertJob } = require("./jobs/stockAlertJob");

const authRoutes = require("./routes/authRoutes");
const adminAuthRoutes = require("./routes/adminAuthRoutes");
const pizzaRoutes = require("./routes/pizzaRoutes");
const inventoryRoutes = require("./routes/inventoryRoutes");
const orderRoutes = require("./routes/orderRoutes");
const paymentRoutes = require("./routes/paymentRoutes");

const app = express();
const server = http.createServer(app);

// --- Middleware ---
app.use(cors({ origin: process.env.CLIENT_URL || "*", credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- Routes ---
app.get("/api/health", (req, res) => res.json({ status: "ok", time: new Date().toISOString() }));

app.use("/api/auth", authRoutes);           // user register / login / verify / forgot-reset password
app.use("/api/admin/auth", adminAuthRoutes); // separate admin login, not linked to user flow
app.use("/api/pizza", pizzaRoutes);          // pizza varieties + builder options
app.use("/api/inventory", inventoryRoutes);  // admin inventory dashboard + manual stock updates
app.use("/api/orders", orderRoutes);         // place orders, order history, admin order management
app.use("/api/payment", paymentRoutes);      // SSLCommerz sandbox integration    

// --- 404 + error handling ---
app.use((req, res) => res.status(404).json({ message: "Route not found" }));
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Unexpected server error" });
});

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  initSocket(server);          // real-time order status updates
  scheduleStockAlertJob();     // node-cron low-stock email alerts

  server.listen(PORT, () => {
    console.log(`[Server] Pizza Delivery API running on port ${PORT}`);
  });
};

start();
