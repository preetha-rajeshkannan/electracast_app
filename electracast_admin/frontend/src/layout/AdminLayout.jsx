import React from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import "./AdminLayout.css";

// Import logos
import logo from "../assets/images/logo.png";
import dashboardIcon from "../assets/images/dashboard_logo.png";
import userIcon from "../assets/images/user_logo.png";
import rssIcon from "../assets/images/rss_logo.png";
import systemIcon from "../assets/images/system_logo.png";
import contentIcon from "../assets/images/content_logo.png";
import auditIcon from "../assets/images/audit_trail_logo.png";
import publishingIcon from "../assets/images/publishing_logo.png";
import notificationsIcon from "../assets/images/warning_logo.png"; // Using warning icon as notification icon
import engagementIcon from "../assets/images/engagement.png";
import reportsAnalyticsIcon from "../assets/images/reports_analytics.png";

const AdminLayout = () => {
  const location = useLocation();

  const navItems = [
    { path: "/admin", label: "Dashboard", icon: dashboardIcon },
    { path: "/admin/users", label: "Users", icon: userIcon },
    { path: "/admin/rss-feeds", label: "RSS Feeds", icon: rssIcon },
    { path: "/admin/system-logs", label: "System Logs", icon: systemIcon },
    { path: "/admin/content", label: "Content", icon: contentIcon },
    { path: "/admin/audit-trail", label: "Audit Trail", icon: auditIcon },
    { path: "/admin/publishing", label: "Publishing", icon: publishingIcon },
    { path: "/admin/reports", label: "Reports", icon: reportsAnalyticsIcon },
    { path: "/admin/notifications", label: "Notifications", icon: notificationsIcon },
  ];

  const isActive = (path) => {
    if (path === "/admin") return location.pathname === "/admin";
    return location.pathname.startsWith(path);
  };

  return (
    <div className="admin-layout-mobile">
      {/* Main Content Wrapper */}
      <div className="main-wrapper">
        {/* Header with Logo */}
        <header className="mobile-header">
          <div className="logo-container">
            <img src={logo} alt="ElectraCast" className="app-logo" />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <Link to="/admin/profile" className="user-avatar-mobile">
              <span>A</span>
            </Link>
            <button
              onClick={() => window.location.href = '/admin/login'}
              style={{ background: 'transparent', border: '1px solid rgba(232, 210, 29, 0.3)', color: 'var(--accent-primary)', padding: '5px 10px', borderRadius: '5px', fontSize: '0.8rem', cursor: 'pointer' }}
            >
              Logout
            </button>
          </div>
        </header>

        {/* Navigation Tabs */}
        <nav className="mobile-nav-tabs">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-tab ${isActive(item.path) ? "active" : ""}`}
            >
              <img src={item.icon} alt={item.label} className="nav-tab-icon" />
              <span className="nav-tab-label">{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* Main Content */}
        <main className="mobile-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
