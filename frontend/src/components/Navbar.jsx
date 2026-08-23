import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

// This is the ONLY nav bar for the customer-facing app. It intentionally
// never links to /admin/login - the admin login is a separate, unlisted
// route so it isn't discoverable/accessible from the user registration
// or login flow, per the requirement.
const Navbar = () => {
  const { user, logoutUser } = useAuth();
  const navigate = useNavigate();

  return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-display font-extrabold text-xl text-crust">
          🍕 <span>Pizza Hub</span>
        </Link>

        <div className="flex items-center gap-4">
          {user ? (
            <>
              <Link to="/dashboard" className="text-sm font-medium text-gray-700 hover:text-tomato">Dashboard</Link>
              <Link to="/builder" className="text-sm font-medium text-gray-700 hover:text-tomato">Build a Pizza</Link>
              <Link to="/orders" className="text-sm font-medium text-gray-700 hover:text-tomato">My Orders</Link>
              <span className="text-sm text-gray-500 hidden sm:inline">Hi, {user.name.split(" ")[0]}</span>
              <button
                onClick={() => { logoutUser(); navigate("/login"); }}
                className="btn-secondary !px-3 !py-1.5 text-sm"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm font-medium text-gray-700 hover:text-tomato">Login</Link>
              <Link to="/register" className="btn-primary !px-4 !py-2 text-sm">Sign Up</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
