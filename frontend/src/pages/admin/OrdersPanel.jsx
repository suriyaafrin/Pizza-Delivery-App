import React, { useEffect, useState } from "react";
import api from "../../api/axios";
import { useSocket } from "../../context/SocketContext.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";

const STATUSES = ["Order Received", "In Kitchen", "Sent to Delivery", "Delivered", "Cancelled"];

const OrdersPanel = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const { socket } = useSocket();

  const load = () => {
    api.get("/orders", { params: filter ? { status: filter } : {} })
      .then(({ data }) => setOrders(data))
      .finally(() => setLoading(false));
  };

  useEffect(load, [filter]);

  // New orders and status changes pushed live to the admin panel
  useEffect(() => {
    if (!socket) return;
    const onNew = (order) => setOrders((prev) => [order, ...prev]);
    const onUpdated = (order) => setOrders((prev) => prev.map((o) => (o._id === order._id ? order : o)));
    socket.on("order:new", onNew);
    socket.on("order:updated", onUpdated);
    return () => {
      socket.off("order:new", onNew);
      socket.off("order:updated", onUpdated);
    };
  }, [socket]);

  const updateStatus = async (id, status) => {
    const { data } = await api.patch(`/orders/${id}/status`, { status });
    setOrders((prev) => prev.map((o) => (o._id === id ? data : o)));
  };

  if (loading) return <div className="text-center text-gray-500 py-10">Loading orders...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-display font-bold text-gray-900">Order Management</h1>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="input-field !w-auto text-sm">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="space-y-4">
        {orders.map((order) => (
          <div key={order._id} className="card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-semibold text-gray-900">
                  Order #{order._id.slice(-6).toUpperCase()} — {order.user?.name || "Customer"}
                </div>
                <div className="text-sm text-gray-500">{order.user?.email}</div>
                <div className="text-sm text-gray-500 mt-1">
                  {order.items.length} item(s) · ৳{order.total} · {new Date(order.createdAt).toLocaleString()}
                </div>
                <div className="text-xs text-gray-400 mt-1">
                  Deliver to: {order.deliveryAddress} · {order.contactPhone}
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <StatusBadge status={order.status} />
                <select
                  value={order.status}
                  onChange={(e) => updateStatus(order._id, e.target.value)}
                  className="input-field !w-auto !py-1.5 text-sm"
                >
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-gray-100 text-sm text-gray-600 space-y-1">
              {order.items.map((item, i) => (
                <div key={i}>
                  ×{item.quantity} — {item.snapshot?.base}, {item.snapshot?.sauce}, {item.snapshot?.cheese}
                  {item.snapshot?.vegetables?.length > 0 && `, ${item.snapshot.vegetables.join(", ")}`}
                </div>
              ))}
            </div>
          </div>
        ))}
        {orders.length === 0 && <div className="card text-center text-gray-400">No orders found.</div>}
      </div>
    </div>
  );
};

export default OrdersPanel;
