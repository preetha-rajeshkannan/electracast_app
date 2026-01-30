import React, { useState, useEffect } from "react";
import "./Dashboard.css";

// Import logos
import contentLogo from "../assets/images/content_logo.png";
import userLogo from "../assets/images/user_logo.png";
import systemLogo from "../assets/images/system_logo.png";
import warningLogo from "../assets/images/warning_logo.png";
import pendingLogo from "../assets/images/pending_logo.png";
import podcasterlogo from "../assets/images/podcaster_logo.png"
import listenerlogo from "../assets/images/listener_logo.png"

export default function Dashboard() {
  const [stats, setStats] = useState({
    podcasters: 0,
    listeners: 0,
    activeUsers: 0,
    activity: 0
  });
  const [recentErrors, setRecentErrors] = useState([]);
  const [pendingPosts, setPendingPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, errorsRes, postsRes] = await Promise.all([
          fetch('http://localhost:5001/api/dashboard/stats'),
          fetch('http://localhost:5001/api/dashboard/errors'),
          fetch('http://localhost:5001/api/dashboard/pending-posts')
        ]);

        const statsData = await statsRes.json();
        const errorsData = await errorsRes.json();
        const postsData = await postsRes.json();

        setStats(statsData);
        setRecentErrors(errorsData);
        setPendingPosts(postsData);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return <div className="dashboard-container">Loading dashboard...</div>;
  }

  return (
    <div className="dashboard-container">
      {/* Dashboard Header */}
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        <p className="dashboard-subtitle">Overview of Your Podcast Platform</p>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <img src={podcasterlogo} alt="Podcaster" className="stat-icon" />
          <div className="stat-content">
            <div className="stat-label">Total Podcaster</div>
            <div className="stat-value">{stats.podcasters.toLocaleString()}</div>
            <div className="stat-change positive">+ 3.8%</div>
          </div>
        </div>

        <div className="stat-card">
          <img src={listenerlogo} alt="Listeners" className="stat-icon" />
          <div className="stat-content">
            <div className="stat-label">Total Listeners</div>
            <div className="stat-value">{stats.listeners.toLocaleString()}</div>
            <div className="stat-change positive">+ 8.6%</div>
          </div>
        </div>

        <div className="stat-card">
          <img src={userLogo} alt="Active Users" className="stat-icon" />
          <div className="stat-content">
            <div className="stat-label">Active Users</div>
            <div className="stat-value">{stats.activeUsers.toLocaleString()}</div>
            <div className="stat-change positive">+ 3.2%</div>
          </div>
        </div>

        <div className="stat-card">
          <img src={systemLogo} alt="Total Activity" className="stat-icon" />
          <div className="stat-content">
            <div className="stat-label">Total Activity</div>
            <div className="stat-value">{stats.activity.toLocaleString()}</div>
            <div className="stat-change positive">+ 9.3%</div>
          </div>
        </div>
      </div>

      {/* Recent Errors */}
      <div className="section-card">
        <h2 className="section-title">Recent Errors</h2>
        <div className="error-list">
          {recentErrors.map(error => (
            <div className="error-item" key={error.id}>
              <img src={warningLogo} alt="Warning" className="error-icon" />
              <div className="error-content">
                <div className="error-title">{error.title}</div>
                <div className="error-meta">{error.source} • {new Date(error.timestamp).toLocaleString()}</div>
              </div>
            </div>
          ))}
          {recentErrors.length === 0 && <p>No recent errors.</p>}
        </div>
      </div>

      {/* Pending Posts */}
      <div className="section-card">
        <h2 className="section-title">Pending Posts</h2>
        <div className="pending-list">
          {pendingPosts.map(post => (
            <div className="pending-item" key={post.id}>
              <img src={pendingLogo} alt="Pending" className="pending-icon" />
              <div className="pending-content">
                <div className="pending-title">{post.title}</div>
                <div className="pending-meta">{post.platform} • {new Date(post.scheduledDate).toLocaleString()}</div>
              </div>
            </div>
          ))}
          {pendingPosts.length === 0 && <p>No pending posts.</p>}
        </div>
      </div>
    </div>
  );
}

