import Register from "./public-portal/pages/Register.jsx";
import Login from "./public-portal/pages/Login";
import VerifyEmail from "./public-portal/pages/VerifyEmail";
import VerifyOtp from "./public-portal/pages/VerifyOtp";
import ResetPassword from "./public-portal/pages/ResetPassword";
import { Routes, Route, Navigate } from "react-router-dom";
import Dashboard from "./public-portal/pages/Dashboad.jsx";
import SubmitGrievance from "./public-portal/pages/SubmitGrievance.jsx";
import ProtectedRoute from "./routes/ProtectedRoute";
import OAuth2Success from "./public-portal/pages/OAuth2Success";

function App() {
  return (
    <Routes>

      {/* 🔁 Redirect root to login */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Public routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/accounts/verify-email" element={<VerifyEmail />} />
      <Route path="/accounts/verify-otp" element={<VerifyOtp />} />
      <Route path="/accounts/password/reset" element={<ResetPassword />} />

      {/* Protected routes */}
      <Route path="/dashboard" element={ <ProtectedRoute> <Dashboard /> </ProtectedRoute>} />
      <Route path="/grievance/submit" element={<ProtectedRoute> <SubmitGrievance /></ProtectedRoute>}/>

      {/* OAuth callback */}
      <Route path="/oauth2/success" element={<OAuth2Success />} />
    </Routes>
  );
}

export default App;
