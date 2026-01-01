import Register from "./public-portal/pages/Register.jsx";
import { Routes, Route } from "react-router-dom";

function App() {
  return (
    <Routes>
      {/* ONLY this route */}
      <Route path="/register" element={<Register />} />
    </Routes>
  );
}

export default App;