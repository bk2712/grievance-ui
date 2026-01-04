// src/public-portal/pages/VerifyOtp.jsx
import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "../styles/ForgetPassword.css";

const VerifyOtp = () => {
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  const email = location.state?.email || "";

  // 🚨 Redirect if user refreshes or opens URL directly
  useEffect(() => {
    if (!email) {
      navigate("/accounts/verify-email");
    }
  }, [email, navigate]);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!otp) {
      setError("OTP is required");
      return;
    }

    setError("");

    // TODO: Call backend API to verify OTP
    console.log("Verifying OTP:", otp, "Email:", email);

    // ✅ On successful OTP verification
    navigate("/accounts/password/reset", { state: { email } });
  };

  return (
    <>
      {/* 🔔 Bottom-right notification */}
      <div
        style={{
          position: "fixed",
          bottom: "20px",
          right: "20px",
          backgroundColor: "#1e293b",
          color: "#ffffff",
          padding: "12px 18px",
          borderRadius: "8px",
          fontSize: "14px",
          boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
          zIndex: 10000,
        }}
      >
        OTP has been sent to <b>{email}</b>
      </div>

      {/* 🔐 OTP Modal */}
      <div className="modal-overlay">
        <div className="modal-card">
          <h2>Enter OTP</h2>
          <p>Please enter the OTP sent to your email</p>

          <form onSubmit={handleSubmit} className="modal-form">
            <input
              type="text"
              placeholder="Enter OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              maxLength={6}
            />

            {error && <span className="error">{error}</span>}

            <button type="submit">Verify OTP</button>
          </form>
        </div>
      </div>
    </>
  );
};

export default VerifyOtp;
