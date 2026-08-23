import React, { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setMessage(""); setLoading(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      setMessage(data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="card w-full max-w-md">
        <h1 className="text-2xl font-display font-bold text-crust mb-1">Reset your password</h1>
        <p className="text-sm text-gray-500 mb-6">Enter your email and we'll send you a reset link.</p>

        {error && <div className="mb-4 text-sm bg-red-50 text-red-700 rounded-lg px-4 py-2">{error}</div>}
        {message && <div className="mb-4 text-sm bg-green-50 text-green-700 rounded-lg px-4 py-2">{message}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="email" required className="input-field" value={email}
            onChange={(e) => setEmail(e.target.value)} placeholder="jane@example.com" />
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        <p className="text-sm text-gray-500 mt-6 text-center">
          <Link to="/login" className="text-tomato font-semibold">Back to login</Link>
        </p>
      </div>
    </div>
  );
};

export default ForgotPassword;
