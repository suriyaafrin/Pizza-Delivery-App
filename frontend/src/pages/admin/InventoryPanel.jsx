import React, { useEffect, useState } from "react";
import api from "../../api/axios";
import { useSocket } from "../../context/SocketContext.jsx";

const CATEGORY_LABELS = { base: "Pizza Bases", sauce: "Sauces", cheese: "Cheeses", vegetable: "Vegetables" };

const StockRow = ({ item, onUpdated }) => {
  const [value, setValue] = useState(item.stock);
  const [saving, setSaving] = useState(false);
  const isLow = item.stock < item.lowStockThreshold;

  useEffect(() => setValue(item.stock), [item.stock]);

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.patch(`/inventory/${item._id}/stock`, { stock: Number(value) });
      onUpdated(data);
    } finally {
      setSaving(false);
    }
  };

  const adjust = async (delta) => {
    setSaving(true);
    try {
      const { data } = await api.patch(`/inventory/${item._id}/stock`, { delta });
      onUpdated(data);
    } finally {
      setSaving(false);
    }
  };

  return (
    <tr className={isLow ? "bg-red-50" : ""}>
      <td className="py-2.5 px-3 font-medium text-gray-800">{item.name}</td>
      <td className="py-2.5 px-3 text-gray-500">{item.lowStockThreshold}</td>
      <td className="py-2.5 px-3">
        <div className="flex items-center gap-1.5">
          <button onClick={() => adjust(-1)} disabled={saving} className="w-7 h-7 rounded bg-gray-100 hover:bg-gray-200 text-gray-700">−</button>
          <input
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-20 text-center border border-gray-300 rounded-lg py-1"
          />
          <button onClick={() => adjust(1)} disabled={saving} className="w-7 h-7 rounded bg-gray-100 hover:bg-gray-200 text-gray-700">+</button>
        </div>
      </td>
      <td className="py-2.5 px-3">
        {isLow && <span className="badge bg-red-100 text-red-700">Low stock</span>}
      </td>
      <td className="py-2.5 px-3 text-right">
        <button onClick={save} disabled={saving || Number(value) === item.stock} className="btn-secondary !px-3 !py-1.5 text-xs">
          {saving ? "Saving..." : "Update"}
        </button>
      </td>
    </tr>
  );
};

const InventoryPanel = () => {
  const [grouped, setGrouped] = useState({ base: [], sauce: [], cheese: [], vegetable: [] });
  const [loading, setLoading] = useState(true);
  const { socket } = useSocket();

  const load = () => {
    api.get("/inventory").then(({ data }) => setGrouped(data.grouped)).finally(() => setLoading(false));
  };

  useEffect(load, []);

  // Live updates when stock changes elsewhere (e.g. a customer places an order)
  useEffect(() => {
    if (!socket) return;
    const handler = (item) => {
      setGrouped((prev) => ({
        ...prev,
        [item.category]: prev[item.category].map((i) => (i._id === item._id ? item : i)),
      }));
    };
    socket.on("inventory:updated", handler);
    return () => socket.off("inventory:updated", handler);
  }, [socket]);

  const handleUpdated = (item) => {
    setGrouped((prev) => ({
      ...prev,
      [item.category]: prev[item.category].map((i) => (i._id === item._id ? item : i)),
    }));
  };

  if (loading) return <div className="text-center text-gray-500 py-10">Loading inventory...</div>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-display font-bold text-gray-900">Inventory Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">
          Stock automatically decrements as orders come in. Rows in red are below their configured
          low-stock threshold — an email alert is sent to all admins automatically (checked on a schedule).
        </p>
      </div>

      {Object.entries(grouped).map(([category, items]) => (
        <div key={category} className="card !p-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 font-semibold text-gray-800">
            {CATEGORY_LABELS[category]}
          </div>
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="text-left py-2 px-3 font-medium">Name</th>
                <th className="text-left py-2 px-3 font-medium">Threshold</th>
                <th className="text-left py-2 px-3 font-medium">Stock</th>
                <th className="text-left py-2 px-3 font-medium">Status</th>
                <th className="text-right py-2 px-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {items.map((item) => (
                <StockRow key={item._id} item={item} onUpdated={handleUpdated} />
              ))}
              {items.length === 0 && (
                <tr><td colSpan={5} className="text-center text-gray-400 py-6">No items yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
};

export default InventoryPanel;
