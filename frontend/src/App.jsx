import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import { UserPrivateRoute, AdminPrivateRoute } from "./components/PrivateRoute.jsx";

import Register from "./pages/Register.jsx";
import VerifyEmail from "./pages/VerifyEmail.jsx";
import Login from "./pages/Login.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import PizzaBuilder from "./pages/PizzaBuilder.jsx";
import OrderSummary from "./pages/OrderSummary.jsx";
import Orders from "./pages/Orders.jsx";
import OrderStatus from "./pages/OrderStatus.jsx";

import AdminLogin from "./pages/admin/AdminLogin.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";

const AppLayout = ({ children }) => (
  <div className="min-h-screen bg-gray-50">
    <Navbar />
    {children}
  </div>
);

function App() {
  return (
    <Routes>
      {/* --- Public / user auth routes --- */}
      <Route path="/" element={<AppLayout><Navigate to="/dashboard" replace /></AppLayout>} />
      <Route path="/register" element={<AppLayout><Register /></AppLayout>} />
      <Route path="/verify-email/:token" element={<AppLayout><VerifyEmail /></AppLayout>} />
      <Route path="/login" element={<AppLayout><Login /></AppLayout>} />
      <Route path="/forgot-password" element={<AppLayout><ForgotPassword /></AppLayout>} />
      <Route path="/reset-password/:token" element={<AppLayout><ResetPassword /></AppLayout>} />

      {/* --- User-protected routes --- */}
      <Route path="/dashboard" element={<AppLayout><UserPrivateRoute><Dashboard /></UserPrivateRoute></AppLayout>} />
      <Route path="/builder" element={<AppLayout><UserPrivateRoute><PizzaBuilder /></UserPrivateRoute></AppLayout>} />
      <Route path="/order-summary" element={<AppLayout><UserPrivateRoute><OrderSummary /></UserPrivateRoute></AppLayout>} />
      <Route path="/orders" element={<AppLayout><UserPrivateRoute><Orders /></UserPrivateRoute></AppLayout>} />
      <Route path="/orders/:id" element={<AppLayout><UserPrivateRoute><OrderStatus /></UserPrivateRoute></AppLayout>} />

      {/* --- Admin routes: completely separate, not linked from user nav --- */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin/dashboard" element={<AdminPrivateRoute><AdminDashboard /></AdminPrivateRoute>} />
      <Route path="/admin" element={<Navigate to="/admin/login" replace />} />

      <Route path="*" element={<AppLayout><div className="p-10 text-center text-gray-500">Page not found.</div></AppLayout>} />
    </Routes>
  );
}

export default App;
