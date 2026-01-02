// src/public-portal/pages/ResetPassword.jsx
import React, { useState } from "react";
import { useLocation } from "react-router-dom";
import "../styles/ForgetPassword.css"; // reuse modal styles

const ResetPassword = () => {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const location = useLocation();
  const email = location.state?.email || "";

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!password || !confirmPassword) {
      setError("Both fields are required");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setError("");

    // TODO: Call BE API to reset password
    console.log("API call to reset password for email", email, password);

    alert("Password reset successful! You can now login.");
  };

  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <h2>Reset Password</h2>
        <p>Set a new password for your account: {email}</p>
        <form onSubmit={handleSubmit} className="modal-form">
          <input
            type="password"
            placeholder="New Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <input
            type="password"
            placeholder="Confirm Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          {error && <span className="error">{error}</span>}
          <button type="submit">Reset Password</button>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;
