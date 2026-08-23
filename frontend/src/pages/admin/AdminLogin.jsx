import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

// Deliberately NOT linked from the customer Navbar or the user register/login
// pages - reachable only by navigating directly to /admin/login, which keeps
// admin access separate from the user-facing flow as required.
const AdminLogin = () => {
  const { loginAdmin } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      await loginAdmin(form.email, form.password);
      navigate("/admin/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Admin login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4">
      <div className="card w-full max-w-md">
        <h1 className="text-2xl font-display font-bold text-gray-900 mb-1">Admin Portal</h1>
        <p className="text-sm text-gray-500 mb-6">Restricted access — Pizza Hub staff only.</p>

        {error && <div className="mb-4 text-sm bg-red-50 text-red-700 rounded-lg px-4 py-2">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="email" required className="input-field" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="admin@pizzahub.com" />
          <input type="password" required className="input-field" value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Password" />
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;
