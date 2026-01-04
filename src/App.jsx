import Register from "./public-portal/pages/Register.jsx";
import Login from "./public-portal/pages/Login";
import VerifyEmail from "./public-portal/pages/VerifyEmail";
import VerifyOtp from "./public-portal/pages/VerifyOtp";
import ResetPassword from "./public-portal/pages/ResetPassword";
import { Routes, Route } from "react-router-dom";
import Dashboard from "./public-portal/pages/Dashboad.jsx";
import SubmitGrievance from "./public-portal/pages/SubmitGrievance.jsx";
import ProtectedRoute from "./routes/ProtectedRoute";

function App() {
  return (
    <Routes>

      {/* Public routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/accounts/verify-email" element={<VerifyEmail />} />
      <Route path="/accounts/verify-otp" element={<VerifyOtp />} />
      <Route path="/accounts/password/reset" element={<ResetPassword />} />
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>}/>
      <Route path="/grievance/submit" element={<ProtectedRoute><SubmitGrievance /></ProtectedRoute>}/>
    </Routes>
  );
}

export default App;