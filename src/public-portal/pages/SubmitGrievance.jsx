import React, { useState } from "react";
import axiosInstance from "../../api/axiosInstance";
import { useNavigate } from "react-router-dom";
import "../styles/SubmitGrievance.css";

const SubmitGrievance = () => {
    const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "",
    description: "",
    location: ""
  });

  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const token = localStorage.getItem("token");
  const payload = token ? JSON.parse(atob(token.split(".")[1])) : {};
  const userId = payload.userId || localStorage.getItem("userId");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // ✅ Add multiple files with size check
  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    const maxFileSize = 5 * 1024 * 1024; // 5 MB limit per file

    const validFiles = selectedFiles.filter(file => {
      if (file.size > maxFileSize) {
        alert(`File "${file.name}" exceeds 5MB and will not be added.`);
        return false;
      }
      return true;
    });

    setFiles(prev => [...prev, ...validFiles]);
    e.target.value = null; // reset input
  };

  // ❌ Remove selected file
  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
  e.preventDefault();
  setLoading(true);
  setMessage("");

  try {
    if (!form.title || !form.description) {
      alert("Please fill all required fields");
      setLoading(false);
      return;
    }

    if (files.length === 0) {
      alert("Please select at least one file");
      setLoading(false);
      return;
    }

    const formData = new FormData();

    const grievanceDetails = {
      title: form.title,
      description: form.description,
      otherDetails: JSON.stringify({ location: form.location || "" }),
      users: { id: userId },
    };

    console.log(grievanceDetails);

    // ✅ Append grievanceDetails as Blob with application/json
    formData.append(
      "grievanceDetails",
      new Blob([JSON.stringify(grievanceDetails)], { type: "application/json" })
    );

    // Append files
    files.forEach(file => formData.append("documents", file));

    // POST request
    const res = await axiosInstance.post("/api/v1/grievance/submit", formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        // ❌ Do NOT set Content-Type manually
      },
    });

    setMessage("Grievance submitted successfully!");
    setForm({ title: "", description: "", location: "" });
    setFiles([]);
    setTimeout(() => {
        navigate("/dashboard");
      }, 1000);
  } catch (err) {
    console.error("Submit failed:", err.response || err);
    setMessage(
      err.response?.data?.message || "Error submitting grievance. Check console."
    );
  } finally {
    setLoading(false);
  }
};


  return (
    <div className="grievance-container">
      <div className="grievance-card">
        <img
          src="https://cdn-icons-png.flaticon.com/512/5956/5956592.png"
          alt="Grievance"
        />

        <h2>Submit Grievance</h2>

        <form onSubmit={handleSubmit}>
          <input
            name="title"
            placeholder="Grievance Title"
            value={form.title}
            onChange={handleChange}
            required
          />

          <textarea
            name="description"
            placeholder="Describe your issue"
            value={form.description}
            onChange={handleChange}
            required
          />

          <input
            name="location"
            placeholder="Location"
            value={form.location}
            onChange={handleChange}
          />

          {/* 📎 Multiple file upload */}
          <input
            type="file"
            multiple
            onChange={handleFileChange}
          />

          {/* 📄 Selected files list */}
          {files.length > 0 && (
            <div className="file-list">
              {files.map((file, index) => (
                <div key={index} className="file-item">
                  <span>{file.name}</span>
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                  >
                    ❌
                  </button>
                </div>
              ))}
            </div>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Submitting..." : "Submit Grievance"}
          </button>
        </form>

        {message && <p className="status-msg">{message}</p>}
      </div>
    </div>
  );
};

export default SubmitGrievance;
