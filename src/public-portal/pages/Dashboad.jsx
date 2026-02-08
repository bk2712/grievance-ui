import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";
import { getUserIdFromToken, getUserNameFromToken } from "../../utils/jwtUtils";
import "../styles/Dashboard.css";

const Dashboard = () => {
  const navigate = useNavigate();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [userName, setUserName] = useState("");

  const userId = getUserIdFromToken();

  useEffect(() => {
    const name = getUserNameFromToken();
    if (name) setUserName(name);

    const fetchApplications = async () => {
      try {
        const res = await axiosInstance.get(
          "/api/v1/grievance/getAllApplications",
          { params: { userId } }
        );
        setApplications(res.data);
      } catch (err) {
        console.error("Failed to fetch applications", err);
      } finally {
        setLoading(false);
      }
    };

    if (userId) {
      fetchApplications();
    } else {
      navigate("/login", { replace: true });
    }
  }, [userId, navigate]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login", { replace: true });
  };

  const handlePayNow = async (grievanceId) => {
    try {
      const res = await axiosInstance.post(
        "/api/v1/checkout",
        { grievanceId },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (res.data && res.data.sessionUrl) {
        window.location.href = res.data.sessionUrl;
      } else {
        alert("Unable to initiate payment. Please try again.");
      }
    } catch (error) {
      console.error("Payment initiation failed", error);
      alert("Payment initiation failed. Please try again later.");
    }
  };

  const handleDownloadReceipt = async (applicationId) => {
    try {
      setDownloadingId(applicationId);

      const response = await axiosInstance.get(
        `/api/v1/${applicationId}/receipt`,
        { responseType: "blob" }
      );

      const blob = new Blob([response.data], {
        type: "application/pdf",
      });
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = "Order_Receipt.pdf";
      document.body.appendChild(link);
      link.click();

      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to download receipt", error);
      alert("Failed to download receipt.");
    } finally {
      setDownloadingId(null);
      setOpenMenuId(null);
    }
  };

  return (
    <div className="dashboard-page">
      {/* Banner */}
      <div className="banner">
        <div className="banner-overlay banner-flex">
          <div>
            <h1>Citizen Grievance Portal</h1>
            <p>Your voice matters. Track and manage your grievances.</p>
          </div>

          <div className="welcome-text">
            Welcome Back{userName ? ` : ${userName}` : ""}
          </div>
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

                <div style={{ position: "relative" }}>
                  <span className={`status ${app.status.toLowerCase()}`}>
                    {app.status}
                  </span>

                  {app.status === "SUBMITTED" && (
                    <span
                      style={{
                        marginLeft: "10px",
                        cursor: "pointer",
                        fontSize: "18px",
                      }}
                      onClick={() =>
                        setOpenMenuId(openMenuId === app.id ? null : app.id)
                      }
                    >
                      ⋮
                    </span>
                  )}

                  {openMenuId === app.id && (
                    <div
                      style={{
                        position: "absolute",
                        right: 0,
                        top: "25px",
                        background: "#fff",
                        border: "1px solid #ddd",
                        padding: "6px 12px",
                        zIndex: 10,
                        fontSize: "14px",
                        cursor:
                          downloadingId === app.id
                            ? "not-allowed"
                            : "pointer",
                        opacity: downloadingId === app.id ? 0.6 : 1,
                      }}
                      onClick={() =>
                        downloadingId !== app.id &&
                        handleDownloadReceipt(app.id)
                      }
                    >
                      {downloadingId === app.id
                        ? "Downloading..."
                        : "Download Receipt"}
                    </div>
                  )}
                </div>
              </div>

              <p className="desc">{app.description}</p>

              <p className="date">
                Submitted on{" "}
                {new Date(app.createdAt).toLocaleDateString("en-IN")}
              </p>

              {app.status === "PAYMENT_PENDING" && (
                <button
                  className="btn submit-btn"
                  onClick={() => handlePayNow(app.id)}
                >
                  Pay Now
                </button>
              )}
            </div>
          ))}
      </div>
    </div>
  );
};

export default Dashboard;