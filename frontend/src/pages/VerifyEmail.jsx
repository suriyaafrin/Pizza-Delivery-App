import React, { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";

const VerifyEmail = () => {
  const { token } = useParams();
  const [status, setStatus] = useState("verifying"); // verifying | success | error
  const [message, setMessage] = useState("");
  const hasVerified = useRef(false);

  useEffect(() => {
    if (hasVerified.current) return;
    hasVerified.current = true;

    const verify = async () => {
      try {
        const { data } = await api.get(`/auth/verify-email/${token}`);
        setMessage(data.message);
        setStatus("success");
      } catch (err) {
        setMessage(err.response?.data?.message || "Verification failed");
        setStatus("error");
      }
    };
    verify();
  }, [token]);

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="card w-full max-w-md text-center">
        {status === "verifying" && <p className="text-gray-600">Verifying your email...</p>}
        {status === "success" && (
          <>
            <div className="text-4xl mb-3">✅</div>
            <h1 className="text-xl font-bold text-crust mb-2">Email Verified</h1>
            <p className="text-gray-600 mb-6">{message}</p>
            <Link to="/login" className="btn-primary inline-block">Go to Login</Link>
          </>
        )}
        {status === "error" && (
          <>
            <div className="text-4xl mb-3">⚠️</div>
            <h1 className="text-xl font-bold text-crust mb-2">Verification Failed</h1>
            <p className="text-gray-600 mb-6">{message}</p>
            <Link to="/register" className="btn-secondary inline-block">Back to Sign Up</Link>
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyEmail;