import React, { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const bootstrap = async () => {
      const userToken = localStorage.getItem("userToken");
      const adminToken = localStorage.getItem("adminToken");
      try {
        if (userToken) {
          const { data } = await api.get("/auth/me");
          setUser(data.user);
        }
        if (adminToken) {
          const { data } = await api.get("/admin/auth/me");
          setAdmin(data.admin);
        }
      } catch {
        localStorage.removeItem("userToken");
        localStorage.removeItem("adminToken");
      } finally {
        setLoading(false);
      }
    };
    bootstrap();
  }, []);

  const loginUser = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("userToken", data.token);
    setUser(data.user);
    return data;
  };

  const registerUser = async (name, email, password) => {
    const { data } = await api.post("/auth/register", { name, email, password });
    return data;
  };

  const logoutUser = () => {
    localStorage.removeItem("userToken");
    setUser(null);
  };

  const loginAdmin = async (email, password) => {
    const { data } = await api.post("/admin/auth/login", { email, password });
    localStorage.setItem("adminToken", data.token);
    setAdmin(data.admin);
    return data;
  };

  const logoutAdmin = () => {
    localStorage.removeItem("adminToken");
    setAdmin(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user, admin, loading,
        loginUser, registerUser, logoutUser,
        loginAdmin, logoutAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
