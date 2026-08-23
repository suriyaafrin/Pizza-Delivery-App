import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

const DELIVERY_FEE = 60;

const OrderSummary = () => {
  const navigate = useNavigate();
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
  }, [navigate]);

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const total = subtotal + DELIVERY_FEE;

  const placeOrder = async (paymentPayload) => {
    setPlacing(true);
    setError("");
    try {
      const { data } = await api.post("/orders", {
        items: cart.map(({ baseId, sauceId, cheeseId, vegetableIds, quantity }) => ({
          baseId, sauceId, cheeseId, vegetableIds, quantity,
        })),
        deliveryAddress: address,
        contactPhone: phone,
        payment: paymentPayload,
      });
      sessionStorage.removeItem("pizzaCart");
      navigate(`/orders/${data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to place order");
    } finally {
      setPlacing(false);
    }
  };

  // Razorpay TEST MODE checkout: opens the standard Razorpay widget which,
  // in test mode, includes a "Success" simulation button instead of real
  // card entry. On success we verify the signature server-side, then create
  // the order (which also decrements inventory stock).
  const handleCheckout = async () => {
    if (!address.trim() || !phone.trim()) {
      setError("Please enter your delivery address and contact phone");
      return;
    }
    setError("");
    setPlacing(true);
    try {
      const { data: orderData } = await api.post("/payment/create-order", { amount: total });

      if (!window.Razorpay) {
        setError("Razorpay checkout script failed to load. Check your network/ad-blocker.");
        setPlacing(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "Pizza Hub",
        description: "Pizza order payment (Test Mode)",
        order_id: orderData.razorpayOrderId,
        handler: async (response) => {
          try {
            const { data: verifyData } = await api.post("/payment/verify", response);
            if (verifyData.verified) {
              await placeOrder(response);
            } else {
              setError("Payment verification failed. Please try again.");
              setPlacing(false);
            }
          } catch (err) {
            setError("Payment verification error. Please try again.");
            setPlacing(false);
          }
        },
        modal: {
          ondismiss: () => setPlacing(false),
        },
        theme: { color: "#d94f30" },
      });

      rzp.on("payment.failed", () => {
        setError("Payment failed. Please try again.");
        setPlacing(false);
      });

      rzp.open();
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
        {placing ? "Processing..." : `Pay ৳${total} with Razorpay (Test Mode)`}
      </button>
      <p className="text-xs text-gray-400 text-center mt-3">
        Test mode: click "Success" in the Razorpay popup to simulate a successful payment.
      </p>
    </div>
  );
};

export default OrderSummary;
