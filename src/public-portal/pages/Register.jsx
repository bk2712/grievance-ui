import React, { useState, useEffect } from "react";
import axiosInstance from "../../api/axiosInstance";
import { useNavigate } from "react-router-dom";
import "../styles/Register.css";

const Register = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    firstname: "",
    lastname: "",
    email: "",
    password: "",
    confirmPassword: "", // FE only
    phone: "",
    dob: "",
    address: "",
    city: "",
    state: "",
    zip: "",
  });

  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [success, setSuccess] = useState(false); // boolean to show toast

  useEffect(() => {
    localStorage.removeItem("token");
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const validate = () => {
    let tempErrors = {};

    if (!formData.firstname.trim()) tempErrors.firstname = "First name is required";
    if (!formData.lastname.trim()) tempErrors.lastname = "Last name is required";

    if (!formData.email.trim()) tempErrors.email = "Email is required";
    else if (!/^\S+@\S+\.\S+$/.test(formData.email)) tempErrors.email = "Invalid email format";

    if (!formData.password) tempErrors.password = "Password is required";
    else if (formData.password.length < 6) tempErrors.password = "Password must be at least 6 characters";

    if (!formData.confirmPassword) tempErrors.confirmPassword = "Confirm password is required";
    else if (formData.password !== formData.confirmPassword) tempErrors.confirmPassword = "Passwords do not match";

    if (!formData.phone) tempErrors.phone = "Phone number is required";
    else if (!/^\d{10}$/.test(formData.phone)) tempErrors.phone = "Phone must be 10 digits";

    if (!formData.dob) tempErrors.dob = "Date of birth is required";
    if (!formData.address.trim()) tempErrors.address = "Address is required";
    if (!formData.city.trim()) tempErrors.city = "City is required";
    if (!formData.state.trim()) tempErrors.state = "State is required";

    if (!formData.zip) tempErrors.zip = "Zip code is required";
    else if (!/^\d{5,6}$/.test(formData.zip)) tempErrors.zip = "Invalid zip code";

    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const formatDob = (dob) => {
    const [year, month, day] = dob.split("-");
    return `${day}/${month}/${year}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    setSuccess(false);

    if (!validate()) return;

    try {
      await axiosInstance.post(
  "/api/v1/user/register",
  {
    firstname: formData.firstname,
    lastname: formData.lastname,
    email: formData.email,
    password: formData.password,
    phone: formData.phone,
    dob: formatDob(formData.dob),
    address: formData.address,
    city: formData.city,
    state: formData.state,
    zip: Number(formData.zip),
    role: "PUBLIC",
  },
  {
    headers: {
      "Content-Type": "application/json",
    },
  }
);

      // Show toast
      setSuccess(true);

      // Clear form
      setFormData({
        firstname: "",
        lastname: "",
        email: "",
        password: "",
        confirmPassword: "",
        phone: "",
        dob: "",
        address: "",
        city: "",
        state: "",
        zip: "",
      });

      // Auto redirect after 3 seconds
      setTimeout(() => {
        navigate("/login");
      }, 2000);

    } catch (err) {
      setApiError(err.response?.data?.message || "Registration failed");
    }
  };

  return (
    <div className="register-container">
      <div className="register-card">
        <img
          src="https://cdn-icons-png.flaticon.com/512/942/942748.png"
          alt="Grievance System"
          className="register-image"
        />

        <h2>Register Yourself</h2>

        {apiError && <p className="error">{apiError}</p>}

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            name="firstname"
            placeholder="First Name"
            value={formData.firstname}
            onChange={handleChange}
          />
          <span className="error">{errors.firstname}</span>

          <input
            type="text"
            name="lastname"
            placeholder="Last Name"
            value={formData.lastname}
            onChange={handleChange}
          />
          <span className="error">{errors.lastname}</span>

          <input
            type="email"
            name="email"
            placeholder="Email"
            value={formData.email}
            onChange={handleChange}
          />
          <span className="error">{errors.email}</span>

          <input
            type="password"
            name="password"
            placeholder="Password"
            value={formData.password}
            onChange={handleChange}
          />
          <span className="error">{errors.password}</span>

          <input
            type="password"
            name="confirmPassword"
            placeholder="Confirm Password"
            value={formData.confirmPassword}
            onChange={handleChange}
          />
          <span className="error">{errors.confirmPassword}</span>

          <input
            type="text"
            name="phone"
            placeholder="Phone"
            value={formData.phone}
            onChange={handleChange}
          />
          <span className="error">{errors.phone}</span>

          <input
            type="date"
            name="dob"
            value={formData.dob}
            onChange={handleChange}
          />
          <span className="error">{errors.dob}</span>

          <input
            type="text"
            name="address"
            placeholder="Address"
            value={formData.address}
            onChange={handleChange}
          />
          <span className="error">{errors.address}</span>

          <input
            type="text"
            name="city"
            placeholder="City"
            value={formData.city}
            onChange={handleChange}
          />
          <span className="error">{errors.city}</span>

          <input
            type="text"
            name="state"
            placeholder="State"
            value={formData.state}
            onChange={handleChange}
          />
          <span className="error">{errors.state}</span>

          <input
            type="text"
            name="zip"
            placeholder="Zip Code"
            value={formData.zip}
            onChange={handleChange}
          />
          <span className="error">{errors.zip}</span>

          <button type="submit">Create Account</button>
        </form>

        <p className="login-link">
  Already have an account? <span onClick={() => navigate("/login")} style={{cursor: "pointer", color: "blue"}}>Login</span>
</p>

        {/* Toast message in bottom-right */}
        {success && (
          <div
            style={{
              position: "fixed",
              bottom: "20px",
              right: "20px",
              backgroundColor: "#4BB543",
              color: "white",
              padding: "10px 20px",
              borderRadius: "5px",
              boxShadow: "0 0 10px rgba(0,0,0,0.3)",
              zIndex: 9999,
            }}
          >
            Registration Successful! Redirecting to login...
          </div>
        )}
      </div>
    </div>
  );
};

export default Register;
