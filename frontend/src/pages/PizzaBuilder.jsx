import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

const STEPS = ["Base", "Sauce", "Cheese", "Vegetables"];

const PizzaBuilder = () => {
  const navigate = useNavigate();
  const [options, setOptions] = useState({ base: [], sauce: [], cheese: [], vegetable: [] });
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(0); // 0 base, 1 sauce, 2 cheese, 3 vegetables
  const [error, setError] = useState("");

  const [baseId, setBaseId] = useState(null);
  const [sauceId, setSauceId] = useState(null);
  const [cheeseId, setCheeseId] = useState(null);
  const [vegetableIds, setVegetableIds] = useState([]);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    api.get("/pizza/options").then(({ data }) => setOptions(data)).finally(() => setLoading(false));
  }, []);

  const findById = (list, id) => list.find((i) => i._id === id);

  const price = useMemo(() => {
    let base = 300;
    base += findById(options.base, baseId)?.priceDelta || 0;
    base += findById(options.sauce, sauceId)?.priceDelta || 0;
    base += findById(options.cheese, cheeseId)?.priceDelta || 0;
    for (const vId of vegetableIds) base += findById(options.vegetable, vId)?.priceDelta || 0;
    return base * quantity;
  }, [options, baseId, sauceId, cheeseId, vegetableIds, quantity]);

  const toggleVeg = (id) => {
    setVegetableIds((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
  };

  const canProceed = () => {
    if (step === 0) return !!baseId;
    if (step === 1) return !!sauceId;
    if (step === 2) return !!cheeseId;
    return true; // vegetables are optional
  };

  const handleNext = () => {
    setError("");
    if (!canProceed()) { setError("Please make a selection to continue"); return; }
    if (step < 3) setStep(step + 1);
  };

  const handleFinish = () => {
    if (!baseId || !sauceId || !cheeseId) {
      setError("Base, sauce and cheese are required");
      return;
    }
    const cartItem = {
      baseId, sauceId, cheeseId, vegetableIds, quantity,
      snapshot: {
        base: findById(options.base, baseId)?.name,
        sauce: findById(options.sauce, sauceId)?.name,
        cheese: findById(options.cheese, cheeseId)?.name,
        vegetables: vegetableIds.map((id) => findById(options.vegetable, id)?.name),
      },
      unitPrice: price / quantity,
    };
    sessionStorage.setItem("pizzaCart", JSON.stringify([cartItem]));
    navigate("/order-summary");
  };

  const renderOptionGrid = (list, selectedId, onSelect, multi = false, selectedIds = []) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {list.map((item) => {
        const selected = multi ? selectedIds.includes(item._id) : selectedId === item._id;
        const disabled = !item.inStock;
        return (
          <button
            key={item._id}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(item._id)}
            className={`text-left rounded-xl border-2 p-4 transition-all ${
              selected ? "border-tomato bg-tomato/5" : "border-gray-200 hover:border-gray-300"
            } ${disabled ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <div className="font-semibold text-gray-900">{item.name}</div>
            <div className="text-xs text-gray-500 mt-1">
              {item.priceDelta > 0 ? `+৳${item.priceDelta}` : "Included"}
            </div>
            {disabled && <div className="text-xs text-red-500 mt-1">Out of stock</div>}
          </button>
        );
      })}
      {list.length === 0 && <p className="text-sm text-gray-400 col-span-full">No options available right now.</p>}
    </div>
  );

  if (loading) return <div className="p-10 text-center text-gray-500">Loading builder...</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-display font-bold text-crust mb-1">Build Your Own Pizza</h1>
      <p className="text-gray-500 mb-6">Step {step + 1} of 4 — {STEPS[step]}</p>

      {/* progress bar */}
      <div className="flex gap-2 mb-8">
        {STEPS.map((s, i) => (
          <div key={s} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-tomato" : "bg-gray-200"}`} />
        ))}
      </div>

      {error && <div className="mb-4 text-sm bg-red-50 text-red-700 rounded-lg px-4 py-2">{error}</div>}

      <div className="card mb-6">
        {step === 0 && renderOptionGrid(options.base, baseId, setBaseId)}
        {step === 1 && renderOptionGrid(options.sauce, sauceId, setSauceId)}
        {step === 2 && renderOptionGrid(options.cheese, cheeseId, setCheeseId)}
        {step === 3 && renderOptionGrid(options.vegetable, null, toggleVeg, true, vegetableIds)}
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          disabled={step === 0}
          onClick={() => setStep(step - 1)}
          className="btn-secondary"
        >
          Back
        </button>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">Qty</span>
            <input
              type="number" min={1} max={10} value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
              className="input-field !w-16 !py-1.5 text-center"
            />
          </div>
          <span className="font-bold text-crust">৳{price}</span>
          {step < 3 ? (
            <button type="button" onClick={handleNext} className="btn-primary">Next</button>
          ) : (
            <button type="button" onClick={handleFinish} className="btn-primary">Review Order</button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PizzaBuilder;
