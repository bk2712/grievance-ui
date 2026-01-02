// src/public-portal/pages/Login.jsx
import React from "react";
import { Link } from "react-router-dom";
import "../styles/Login.css"; // Import the separate CSS file

const Login = () => {
  return (
    <div className="login-page">
      <div className="login-card">
        {/* Top Image */}
        <div className="login-image">
          <img
            src="https://cdn-icons-png.flaticon.com/512/747/747545.png"
            alt="Login Illustration"
          />
        </div>

        {/* Heading */}
        <h2 className="login-title">Login to Your Account</h2>

        {/* Login Form */}
        <form className="login-form">
          <div className="input-group">
            <label htmlFor="email">Email</label>
            <input type="email" id="email" placeholder="Enter your email" />
          </div>

          <div className="input-group">
            <label htmlFor="password">Password</label>
            <input type="password" id="password" placeholder="Enter your password" />
          </div>

          <button type="submit" className="login-button">Login</button>
        </form>

        {/* Bottom Links */}
        <div className="login-links">
          <Link to="/register">Create Account</Link>
          <Link to="/forgot-password">Forgot Password?</Link>
        </div>
      </div>
    </div>
  );
};

export default Login;