import React, { useState, useEffect } from "react";
import "./Users.css";

// Import logos
import verifyUserLogo from "../assets/images/verify_user_logo.png";
import userLogo from "../assets/images/user_logo.png";
import listenerLogo from "../assets/images/listener_logo.png";
import podcasterLogo from "../assets/images/podcaster_logo.png";

export default function Users() {
  const [activeTab, setActiveTab] = useState("listeners"); // 'listeners' or 'podcasters' (matching DB enum if possible but DB is singular 'listener', frontend uses plural for UI state)
  const [openMenuId, setOpenMenuId] = useState(null);

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [verifiedFilter, setVerifiedFilter] = useState("Verified");
  const [userStats, setUserStats] = useState({ recentSignups: 0, totalVerified: 0 });

  // Toast notification state
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000);
  };

  // Fetch users function
  const fetchUsers = async () => {
    setLoading(true);
    try {
      // Map activeTab to DB type ('listeners' -> 'listener', 'podcasters' -> 'podcaster')
      const typeParam = activeTab === 'listeners' ? 'listener' : 'podcaster';

      let url = `http://localhost:5001/api/users?type=${typeParam}`;
      if (statusFilter !== "All Status") url += `&status=${statusFilter}`;
      if (verifiedFilter !== "All") url += `&verified=${verifiedFilter}`;
      if (searchTerm) url += `&search=${encodeURIComponent(searchTerm)}`;

      const response = await fetch(url);
      const data = await response.json();
      setUsers(data);
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch stats function
  const fetchStats = async () => {
    try {
      const response = await fetch('http://localhost:5001/api/users/stats');
      const data = await response.json();
      setUserStats(data);
    } catch (error) {
      console.error("Error fetching user stats:", error);
    }
  };

  // Fetch users when tab or filters change
  useEffect(() => {
    // Debounce search
    const timeoutId = setTimeout(() => {
      fetchUsers();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [activeTab, statusFilter, searchTerm, verifiedFilter]);

  // Fetch stats on mount
  useEffect(() => {
    fetchStats();
  }, []);

  const handleMenuClick = (id) => {
    setOpenMenuId(openMenuId === id ? null : id);
  };

  const handleStatusUpdate = async (userId, newStatus) => {
    try {
      // Map status to correct endpoint
      let endpoint;
      if (newStatus === 'Suspended') {
        endpoint = `http://localhost:5001/api/users/${userId}/suspend`;
      } else if (newStatus === 'Blocked') {
        endpoint = `http://localhost:5001/api/users/${userId}/block`;
      } else if (newStatus === 'Active') {
        endpoint = `http://localhost:5001/api/users/${userId}/activate`;
      } else {
        // Fallback to old endpoint for unknown statuses
        endpoint = `http://localhost:5001/api/users/${userId}/status`;
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason: `Status changed to ${newStatus}` }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update status');
      }

      const result = await response.json();

      // Update local state with the new status
      setUsers(users.map(u => u.id === userId ? { ...u, status: newStatus } : u));
      setOpenMenuId(null);

      // Show success toast
      showToast(result.message || `User status changed to ${newStatus}`, 'success');
    } catch (error) {
      showToast(error.message, 'error');
    }
  };

  return (
    <div className="users-container">
      {/* Toast Notification */}
      {toast.show && (
        <div className={`toast-notification ${toast.type}`}>
          <span>{toast.message}</span>
          <button onClick={() => setToast({ ...toast, show: false })}>×</button>
        </div>
      )}

      {/* Header */}
      <div className="users-header">
        <h1>User Management</h1>
        <p className="users-subtitle">View And Manage Platform Users</p>
      </div>

      {/* Stats Section */}
      <div className="users-stats-grid">
        <div className="users-stat-card">
          <div className="users-stat-icon-wrapper">
            <img src={userLogo} alt="Recent Signups" className="users-stat-icon" />
          </div>
          <div className="users-stat-info">
            <h3>Recent Signups</h3>
            <div style={{ display: "flex", alignItems: "center" }}>
              <span className="users-stat-value">{userStats.recentSignups}</span>
              <span className="users-stat-change positive">{userStats.recentSignupsChange || '+ 1.5%'}</span>
            </div>
          </div>
        </div>

        <div className="users-stat-card">
          <div className="users-stat-icon-wrapper">
            <img src={verifyUserLogo} alt="Verified Users" className="users-stat-icon" />
          </div>
          <div className="users-stat-info">
            <h3>Verified Users</h3>
            <div style={{ display: "flex", alignItems: "center" }}>
              <span className="users-stat-value">{userStats.totalVerified?.toLocaleString()}</span>
              <span className="users-stat-change positive">{userStats.verifiedUsersChange || '+ 1.5%'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* User Type Toggle */}
      <div className="user-type-toggle">
        <button
          className={`toggle-btn ${activeTab === "listeners" ? "active" : ""}`}
          onClick={() => setActiveTab("listeners")}
        >
          <img src={listenerLogo} alt="Listeners" />
          Listeners
        </button>
        <button
          className={`toggle-btn ${activeTab === "podcasters" ? "active" : ""}`}
          onClick={() => setActiveTab("podcasters")}
        >
          <img src={podcasterLogo} alt="Podcasters" />
          Podcasters
        </button>
      </div>

      {/* Search and Filters */}
      <div className="filters-bar">
        <input
          type="text"
          placeholder={`Search ${activeTab === "listeners" ? "Listeners" : "Podcasters"}...`}
          className="search-input"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <select
          className="filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option>All Status</option>
          <option>Active</option>
          <option>Blocked</option>
          <option>Suspended</option>
        </select>
        <select
          className="filter-select"
          value={verifiedFilter}
          onChange={(e) => setVerifiedFilter(e.target.value)}
        >
          <option>All</option>
          <option>Verified</option>
          <option>Unverified</option>
        </select>
      </div>

      {/* Users List */}
      <div className="users-list">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '20px' }}>Loading users...</div>
        ) : (
          users.map((user) => (
            <div key={user.id} className="user-card">
              <div className="user-info-left">
                <img src={user.avatar} alt={user.name} className="user-avatar" />
                <div className="user-details">
                  <h4>{user.name}</h4>

                  {/* Specific Layout based on Active Tab */}
                  {activeTab === "listeners" ? (
                    <>
                      <div className="user-handle">{user.handle}</div>
                      <div className="user-stats listener-stats">
                        <div className="stat-item">
                          <span>{user.shows_count}</span> Shows
                        </div>
                        <div className="stat-item">
                          Plays : <span>{user.plays_count?.toLocaleString()}</span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="user-email">{user.email}</div>
                      <div className="user-meta-row">
                        <span className="meta-item location">📍 {user.location}</span>
                        <span className="meta-item time">🕒 {new Date(user.lastActive).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div className="podcaster-stats">
                        Following : <span>{user.following_count}</span> | Playlists : <span>{user.playlists_count}</span>
                      </div>
                      <div className="joined-date">
                        📅 Joined {user.joinedDate}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="user-actions">
                <span className="status-badge" style={{
                  background: user.status === 'Active' ? 'var(--accent-primary)' : '#ff4d4d',
                  color: user.status === 'Active' ? 'var(--bg-primary)' : 'white'
                }}>
                  {user.status}
                </span>

                <div style={{ position: 'relative' }}>
                  <button
                    className="more-options-btn"
                    onClick={() => handleMenuClick(user.id)}
                  >
                    &#8942; {/* Vertical Ellipsis */}
                  </button>

                  {openMenuId === user.id && (
                    <div className="context-menu">
                      {user.status !== 'Active' && (
                        <button onClick={() => handleStatusUpdate(user.id, 'Active')}>Activate User</button>
                      )}
                      {user.status !== 'Suspended' && (
                        <button onClick={() => handleStatusUpdate(user.id, 'Suspended')}>Suspend User</button>
                      )}
                      {user.status !== 'Blocked' && (
                        <button onClick={() => handleStatusUpdate(user.id, 'Blocked')}>Block User</button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
        {!loading && users.length === 0 && (
          <div style={{ textAlign: 'center', padding: '20px' }}>No users found.</div>
        )}
      </div>
    </div>
  );
}


