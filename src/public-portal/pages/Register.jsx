import React, { useState } from "react";
import '../styles/Register.css';

const Register = () => {
  const [formData, setFormData] = useState({
    firstname: "",
    lastname: "",
    email: "",
    password: "",
    phone: "",
    dob: "",
    address: "",
    city: "",
    state: "",
    zip: "",
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const validate = () => {
    let tempErrors = {};

    if (!formData.firstname.trim())
      tempErrors.firstname = "First name is required";

    if (!formData.lastname.trim())
      tempErrors.lastname = "Last name is required";

    if (!formData.email.trim())
      tempErrors.email = "Email is required";
    else if (!/^\S+@\S+\.\S+$/.test(formData.email))
      tempErrors.email = "Invalid email format";

    if (!formData.password)
      tempErrors.password = "Password is required";
    else if (formData.password.length < 6)
      tempErrors.password = "Password must be at least 6 characters";

    if (!formData.phone)
      tempErrors.phone = "Phone number is required";
    else if (!/^\d{10}$/.test(formData.phone))
      tempErrors.phone = "Phone must be 10 digits";

    if (!formData.dob)
      tempErrors.dob = "Date of birth is required";

    if (!formData.address.trim())
      tempErrors.address = "Address is required";

    if (!formData.city.trim())
      tempErrors.city = "City is required";

    if (!formData.state.trim())
      tempErrors.state = "State is required";

    if (!formData.zip)
      tempErrors.zip = "Zip code is required";
    else if (!/^\d{5,6}$/.test(formData.zip))
      tempErrors.zip = "Invalid zip code";

    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate()) {
      console.log("Registration Data:", formData);
      // API call will go here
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
          Already had an account? <span>Login</span>
        </p>
      </div>
    </div>
  );
};

export default Register;
