// src/public-portal/pages/Login.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance"; // use your configured instance
import "../styles/Login.css";

const Login = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // ✅ Clear token on mount
  useEffect(() => {
    localStorage.removeItem("token");
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      setError("Email and Password are required");
      return;
    }
    setError("");
    setLoading(true);

    try {
      const res = await axiosInstance.post("/api/v1/user/login", formData);
      const token = res.data.token;
      localStorage.setItem("token", token);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed.");
      setFormData((prev) => ({ ...prev, password: "" }));
    } finally {
      setLoading(false);
    }
  };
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

        {/* Error Message */}
        {error && <p style={{ color: "red", textAlign: "center" }}>{error}</p>}

        {/* Login Form */}
        <form className="login-form" onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="input-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        {/* Bottom Links */}
        <div className="login-links">
          <Link to="/register">Create Account</Link>
          <Link to="/accounts/verify-email">Forgot Password?</Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
