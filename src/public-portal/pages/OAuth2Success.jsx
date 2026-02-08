import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

const OAuth2Success = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");

    if (token) {
      // Save token first
      localStorage.setItem("token", token);

      // Navigate AFTER token is set
      setTimeout(() => {
        navigate("/dashboard", { replace: true });
      }, 0); // ensures ProtectedRoute sees token
    } else {
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  return <p style={{ textAlign: "center" }}>Signing you in...</p>;
};

export default OAuth2Success;
