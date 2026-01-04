import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";
import { getUserIdFromToken } from "../../utils/jwtUtils";
import "../styles/Dashboard.css";

const Dashboard = () => {
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  const userId = getUserIdFromToken();

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const res = await axiosInstance.get(
          "/api/v1/grievance/getAllApplications",
          { params: { userId } }
        );
        setApplications(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchApplications();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login", { replace: true });
  };

  return (
    <div className="dashboard-page">
      {/* Banner */}
      <div className="banner">
        <div className="banner-overlay">
          <h1>Citizen Grievance Portal</h1>
          <p>Your voice matters. Track and manage your grievances.</p>
        </div>
      </div>

      {/* Actions */}
      <div className="actions-row">
        <button className="btn logout-btn" onClick={handleLogout}>
          Logout
        </button>

        <button
          className="btn submit-btn"
          onClick={() => navigate("/grievance/submit")}
        >
          Submit Grievance
        </button>
      </div>

      {/* Title */}
      <h2 className="page-title">My Grievances</h2>

      {/* Content */}
      <div className="content">
        {loading && <p className="info">Loading grievances...</p>}

        {!loading && applications.length === 0 && (
          <p className="info">No grievances submitted yet.</p>
        )}

        {!loading &&
          applications.map((app) => (
            <div key={app.id} className="card">
              <div className="card-header">
                <h3>{app.title}</h3>
                <span className={`status ${app.status.toLowerCase()}`}>
                  {app.status}
                </span>
              </div>

              <p className="desc">{app.description}</p>

              <p className="date">
                Submitted on{" "}
                {new Date(app.createdAt).toLocaleDateString("en-IN")}
              </p>
            </div>
          ))}
      </div>
    </div>
  );
};

export default Dashboard;