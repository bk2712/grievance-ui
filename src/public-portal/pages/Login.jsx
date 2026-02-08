// src/public-portal/pages/Login.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";
import "../styles/Login.css";
import { FcGoogle } from "react-icons/fc"; // Google Icon
import { FaGithub } from "react-icons/fa"; // GitHub Icon

const BACKEND_URL = "http://localhost:8080";

const OAUTH_PROVIDERS = [
  { id: "google", label: "Login with Google", icon: <FcGoogle />, bgColor: "#fff", textColor: "#000", border: "1px solid #ccc" },
  { id: "github", label: "Login with GitHub", icon: <FaGithub />, bgColor: "#24292f", textColor: "#fff", border: "none" }
];

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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

  const loginWithOAuth = (provider) => {
    window.location.href = `${BACKEND_URL}/oauth2/authorization/${provider}`;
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

        {/* OAuth2 Buttons */}
        <div style={{ marginTop: "20px", display: "flex", flexDirection: "column", gap: "10px" }}>
          {OAUTH_PROVIDERS.map((provider) => (
            <button
              key={provider.id}
              type="button"
              onClick={() => loginWithOAuth(provider.id)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "10px",
                padding: "10px 15px",
                fontSize: "16px",
                fontWeight: 500,
                borderRadius: "6px",
                cursor: "pointer",
                backgroundColor: provider.bgColor,
                color: provider.textColor,
                border: provider.border,
                transition: "all 0.2s ease-in-out"
              }}
              onMouseOver={(e) => e.currentTarget.style.opacity = 0.9}
              onMouseOut={(e) => e.currentTarget.style.opacity = 1}
            >
              {provider.icon} {provider.label}
            </button>
          ))}
        </div>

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
