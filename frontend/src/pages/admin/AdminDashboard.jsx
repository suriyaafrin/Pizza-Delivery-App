import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import InventoryPanel from "./InventoryPanel.jsx";
import OrdersPanel from "./OrdersPanel.jsx";

const AdminDashboard = () => {
  const { admin, logoutAdmin } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("orders"); // orders | inventory

  const handleLogout = () => {
    logoutAdmin();
    navigate("/admin/login");
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-gray-900 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div>
            <div className="font-display font-bold text-lg">🍕 Pizza Hub — Admin</div>
            <div className="text-xs text-gray-400">Signed in as {admin?.name}</div>
          </div>
          <button onClick={handleLogout} className="text-sm bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded-lg">
            Logout
          </button>
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex gap-1 border-t border-gray-800">
          {[
            { key: "orders", label: "Order Management" },
            { key: "inventory", label: "Inventory Dashboard" },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                tab === t.key ? "border-tomato text-white" : "border-transparent text-gray-400 hover:text-gray-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {tab === "orders" ? <OrdersPanel /> : <InventoryPanel />}
      </main>
    </div>
  );
};

export default AdminDashboard;
