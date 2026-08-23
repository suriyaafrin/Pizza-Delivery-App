import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext.jsx";

const EMOJI = {
  margherita: "🍕", pepperoni: "🌶️", "veggie-supreme": "🥦",
  "bbq-chicken": "🍗", "four-cheese": "🧀", custom: "🛠️",
};

const Dashboard = () => {
  const { user } = useAuth();
  const [varieties, setVarieties] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/pizza/varieties").then(({ data }) => setVarieties(data)).finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-display font-bold text-crust mb-1">Hi {user?.name?.split(" ")[0]}, what are we craving today?</h1>
      <p className="text-gray-500 mb-8">Pick a signature pizza or build your own from scratch.</p>

      {loading ? (
        <div className="text-gray-500">Loading menu...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {varieties.map((v) => (
            <div key={v.key} className="card flex flex-col">
              <div className="text-4xl mb-3">{EMOJI[v.key] || "🍕"}</div>
              <h3 className="font-display font-bold text-lg text-gray-900">{v.name}</h3>
              <p className="text-sm text-gray-500 mt-1 flex-1">{v.description}</p>
              <div className="flex items-center justify-between mt-4">
                <span className="font-bold text-crust">৳{v.basePrice}+</span>
                <button onClick={() => navigate("/builder")} className="btn-primary !px-4 !py-2 text-sm">
                  {v.key === "custom" ? "Start Building" : "Customize"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
