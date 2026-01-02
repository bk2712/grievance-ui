import Register from "./public-portal/pages/Register.jsx";
import Login from "./public-portal/pages/Login";
import VerifyEmail from "./public-portal/pages/VerifyEmail";
import VerifyOtp from "./public-portal/pages/VerifyOtp";
import ResetPassword from "./public-portal/pages/ResetPassword";
import { Routes, Route } from "react-router-dom";

function App() {
  return (
    <Routes>
      {/* ONLY this route */}
      <Route path="/register" element={<Register />} />
      <Route path="/login" element={<Login />} />
      <Route path="/accounts/verify-email" element={<VerifyEmail />} />
      <Route path="/accounts/verify-otp" element={<VerifyOtp />} />
      <Route path="/accounts/password/reset" element={<ResetPassword />} />
    </Routes>
  );
}

export default App;