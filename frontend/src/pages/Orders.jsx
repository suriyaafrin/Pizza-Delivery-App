import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import StatusBadge from "../components/StatusBadge.jsx";

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/orders/mine").then(({ data }) => setOrders(data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-10 text-center text-gray-500">Loading orders...</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-display font-bold text-crust mb-6">My Orders</h1>

      {orders.length === 0 ? (
        <div className="card text-center text-gray-500">
          No orders yet. <Link to="/builder" className="text-tomato font-semibold">Build your first pizza →</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link to={`/orders/${order._id}`} key={order._id} className="card flex items-center justify-between hover:shadow-md transition-shadow">
              <div>
                <div className="font-semibold text-gray-900">
                  Order #{order._id.slice(-6).toUpperCase()}
                </div>
                <div className="text-sm text-gray-500 mt-1">
                  {order.items.length} item(s) · ৳{order.total} · {new Date(order.createdAt).toLocaleString()}
                </div>
              </div>
              <StatusBadge status={order.status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default Orders;
