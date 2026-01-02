// src/public-portal/pages/VerifyEmail.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/ForgetPassword.css";

const VerifyEmail = () => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!email) {
      setError("Email is required");
      return;
    }

    setError("");

    // TODO: Call BE API to send OTP
    console.log("API call to send OTP to", email);

    // On success navigate to OTP page
    navigate("/accounts/verify-otp", { state: { email } });
  };

  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <h2>Verify Your Email</h2>
        <p>Enter your registered email to receive OTP</p>
        <form onSubmit={handleSubmit} className="modal-form">
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {error && <span className="error">{error}</span>}
          <button type="submit">Send OTP</button>
        </form>
      </div>
    </div>
  );
};

export default VerifyEmail;
