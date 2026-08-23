import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../api/axios";

const DELIVERY_FEE = 60;

const OrderSummary = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [cart, setCart] = useState([]);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    const stored = sessionStorage.getItem("pizzaCart");
    if (!stored) {
      navigate("/builder");
      return;
    }
    setCart(JSON.parse(stored));

    const paymentStatus = searchParams.get("payment");
    if (paymentStatus === "failed") setError("Payment failed. Please try again.");
    else if (paymentStatus === "cancelled") setError("Payment was cancelled.");
    else if (paymentStatus === "error") setError("Something went wrong confirming your payment. Please try again.");
  }, [navigate, searchParams]);

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const total = subtotal + DELIVERY_FEE;

  // Starts an SSLCommerz sandbox session, then redirects the whole browser
  // to their hosted payment page. The actual order gets created server-side
  // once SSLCommerz confirms payment and redirects back to our backend.
  const handleCheckout = async () => {
    if (!address.trim() || !phone.trim()) {
      setError("Please enter your delivery address and contact phone");
      return;
    }
    setError("");
    setPlacing(true);
    try {
      const { data } = await api.post("/payment/create-order", {
        items: cart.map(({ baseId, sauceId, cheeseId, vegetableIds, quantity }) => ({
          baseId, sauceId, cheeseId, vegetableIds, quantity,
        })),
        deliveryAddress: address,
        contactPhone: phone,
        amount: total,
      });

      window.location.href = data.gatewayUrl;
    } catch (err) {
      setError(err.response?.data?.message || "Could not start checkout");
      setPlacing(false);
    }
  };

  if (cart.length === 0) return null;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-display font-bold text-crust mb-6">Order Summary</h1>

      <div className="card mb-6">
        {cart.map((item, i) => (
          <div key={i} className="flex justify-between items-start py-3 border-b last:border-0 border-gray-100">
            <div>
              <div className="font-semibold text-gray-900">Custom Pizza ×{item.quantity}</div>
              <div className="text-sm text-gray-500 mt-1">
                {item.snapshot.base} · {item.snapshot.sauce} · {item.snapshot.cheese}
                {item.snapshot.vegetables?.length > 0 && ` · ${item.snapshot.vegetables.join(", ")}`}
              </div>
            </div>
            <div className="font-semibold text-gray-800">৳{item.unitPrice * item.quantity}</div>
          </div>
        ))}

        <div className="pt-4 space-y-1.5 text-sm">
          <div className="flex justify-between text-gray-600">
            <span>Subtotal</span><span>৳{subtotal}</span>
          </div>
          <div className="flex justify-between text-gray-600">
            <span>Delivery Fee</span><span>৳{DELIVERY_FEE}</span>
          </div>
          <div className="flex justify-between font-bold text-gray-900 text-base pt-2 border-t border-gray-100">
            <span>Total</span><span>৳{total}</span>
          </div>
        </div>
      </div>

      <div className="card mb-6 space-y-4">
        <h2 className="font-semibold text-gray-900">Delivery Details</h2>
        <div>
          <label className="text-sm font-medium text-gray-700">Delivery Address</label>
          <textarea className="input-field mt-1" rows={3} value={address}
            onChange={(e) => setAddress(e.target.value)} placeholder="House, road, area, city" />
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700">Contact Phone</label>
          <input className="input-field mt-1" value={phone}
            onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" />
        </div>
      </div>

      {error && <div className="mb-4 text-sm bg-red-50 text-red-700 rounded-lg px-4 py-2">{error}</div>}

      <button onClick={handleCheckout} disabled={placing} className="btn-primary w-full text-base py-3">
        {placing ? "Redirecting to payment..." : `Pay ৳${total} with SSLCommerz (Sandbox)`}
      </button>
      <p className="text-xs text-gray-400 text-center mt-3">
        Sandbox mode: you'll be redirected to SSLCommerz's test payment page — choose "Success" to simulate a successful payment.
      </p>
    </div>
  );
};

export default OrderSummary;