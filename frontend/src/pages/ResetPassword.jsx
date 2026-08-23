import React, { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setMessage("");
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post(`/auth/reset-password/${token}`, { password });
      setMessage(data.message);
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setError(err.response?.data?.message || "Reset failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="card w-full max-w-md">
        <h1 className="text-2xl font-display font-bold text-crust mb-1">Set a new password</h1>
        {error && <div className="my-4 text-sm bg-red-50 text-red-700 rounded-lg px-4 py-2">{error}</div>}
        {message && <div className="my-4 text-sm bg-green-50 text-green-700 rounded-lg px-4 py-2">{message}</div>}
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <input type="password" required minLength={6} className="input-field" value={password}
            onChange={(e) => setPassword(e.target.value)} placeholder="New password" />
          <input type="password" required minLength={6} className="input-field" value={confirm}
            onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm new password" />
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Resetting..." : "Reset Password"}
          </button>
        </form>
        <p className="text-sm text-gray-500 mt-6 text-center">
          <Link to="/login" className="text-tomato font-semibold">Back to login</Link>
        </p>
      </div>
    </div>
  );
};

export default ResetPassword;
