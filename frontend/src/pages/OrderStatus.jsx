import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import { useSocket } from "../context/SocketContext.jsx";
import OrderTracker from "../components/OrderTracker.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

// Real-time order status: subscribes to the socket.io "order:status" event
// (scoped to this user via the `join:user` room) so status updates pushed
// by the admin order-management panel appear live, without a page refresh.
const OrderStatus = () => {
  const { id } = useParams();
  const { socket } = useSocket();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/orders/mine/${id}`).then(({ data }) => setOrder(data)).finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!socket) return;
    const handler = (payload) => {
      if (payload.orderId === id) {
        setOrder((prev) => (prev ? { ...prev, status: payload.status, statusHistory: payload.statusHistory } : prev));
      }
    };
    socket.on("order:status", handler);
    return () => socket.off("order:status", handler);
  }, [socket, id]);

  if (loading) return <div className="p-10 text-center text-gray-500">Loading order...</div>;
  if (!order) return <div className="p-10 text-center text-gray-500">Order not found.</div>;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-display font-bold text-crust">Order #{order._id.slice(-6).toUpperCase()}</h1>
        <StatusBadge status={order.status} />
      </div>

      <div className="card mb-6">
        <OrderTracker status={order.status} />
      </div>

      <div className="card mb-6">
        <h2 className="font-semibold text-gray-900 mb-3">Items</h2>
        {order.items.map((item, i) => (
          <div key={i} className="flex justify-between items-start py-2 border-b last:border-0 border-gray-100 text-sm">
            <div>
              <div className="font-medium text-gray-800">Custom Pizza ×{item.quantity}</div>
              <div className="text-gray-500 mt-0.5">
                {item.snapshot?.base} · {item.snapshot?.sauce} · {item.snapshot?.cheese}
                {item.snapshot?.vegetables?.length > 0 && ` · ${item.snapshot.vegetables.join(", ")}`}
              </div>
            </div>
            <div className="font-semibold text-gray-700">৳{item.lineTotal}</div>
          </div>
        ))}
        <div className="flex justify-between font-bold text-gray-900 pt-3 mt-2 border-t border-gray-100">
          <span>Total</span><span>৳{order.total}</span>
        </div>
      </div>

      <div className="card text-sm text-gray-600 space-y-1">
        <div><span className="font-medium text-gray-800">Delivery to:</span> {order.deliveryAddress}</div>
        <div><span className="font-medium text-gray-800">Contact:</span> {order.contactPhone}</div>
        <div><span className="font-medium text-gray-800">Payment:</span> {order.payment?.status}</div>
      </div>
    </div>
  );
};

export default OrderStatus;
