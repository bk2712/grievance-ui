// src/public-portal/pages/VerifyOtp.jsx
import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "../styles/ForgetPassword.css";

const VerifyOtp = () => {
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email || "";

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!otp) {
      setError("OTP is required");
      return;
    }

    setError("");

    // TODO: Call BE API to verify OTP
    console.log("API call to verify OTP", otp, "for email", email);

    // On success navigate to reset password page
    navigate("/accounts/password/reset", { state: { email } });
  };

  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <h2>Enter OTP</h2>
        <p>An OTP has been sent to your email: {email}</p>
        <form onSubmit={handleSubmit} className="modal-form">
          <input
            type="text"
            placeholder="Enter OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
          />
          {error && <span className="error">{error}</span>}
          <button type="submit">Verify OTP</button>
        </form>
      </div>
    </div>
  );
};

export default VerifyOtp;
