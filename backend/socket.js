// Thin wrapper around socket.io so any route/controller can emit events
// without needing direct access to the http server / io instance.
let io;

const initSocket = (server) => {
  const { Server } = require("socket.io");
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    // Each connected client joins a room scoped to their own user id so
    // order-status updates are pushed only to the relevant customer.
    socket.on("join:user", (userId) => {
      if (userId) socket.join(`user:${userId}`);
    });

    // Admins join a shared room so the order-management panel updates live
    // whenever a new order comes in or a status changes elsewhere.
    socket.on("join:admin", () => {
      socket.join("admins");
    });

    socket.on("disconnect", () => {});
  });

  return io;
};

const getIO = () => {
  if (!io) throw new Error("Socket.io not initialized yet");
  return io;
};

// Notify a specific customer that their order status changed
const emitOrderStatusUpdate = (userId, order) => {
  if (!io) return;
  io.to(`user:${userId}`).emit("order:status", {
    orderId: order._id,
    status: order.status,
    statusHistory: order.statusHistory,
  });
  io.to("admins").emit("order:updated", order);
};

// Notify admin dashboard of a brand-new order
const emitNewOrder = (order) => {
  if (!io) return;
  io.to("admins").emit("order:new", order);
};

// Notify admin dashboard of a live inventory change
const emitInventoryUpdate = (item) => {
  if (!io) return;
  io.to("admins").emit("inventory:updated", item);
};

module.exports = { initSocket, getIO, emitOrderStatusUpdate, emitNewOrder, emitInventoryUpdate };
