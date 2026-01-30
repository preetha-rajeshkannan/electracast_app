import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./SystemLogs.css";

export default function SystemLogs() {
  const navigate = useNavigate();
  const [selectedLog, setSelectedLog] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("all");

  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({ warnings: 0, errors: 0 });
  const [loading, setLoading] = useState(true);

  const fetchReports = async () => {
    try {
      const [reportsRes, statsRes] = await Promise.all([
        fetch('http://localhost:5001/api/reports'),
        fetch('http://localhost:5001/api/reports/stats')
      ]);

      const reportsData = await reportsRes.json();
      const statsData = await statsRes.json();

      setLogs(reportsData);
      setStats(statsData);
    } catch (error) {
      console.error("Error fetching reports:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleLogClick = (log) => {
    setSelectedLog(selectedLog?.id === log.id ? null : log);
  };

  const handleAction = async (handle, action, reportId) => {
    try {
      const response = await fetch('http://localhost:5001/api/users/action-by-handle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handle, action, reportId })
      });

      if (response.ok) {
        const data = await response.json();
        alert(data.message);
        // Refresh reports to show new status
        fetchReports();
      } else {
        alert('Failed to perform action');
      }
    } catch (error) {
      console.error("Action failed:", error);
    }
  };

  if (loading) return <div className="system-logs-container">Loading Logs...</div>;

  return (
    <div className="system-logs-container fade-in">
      {/* Header */}
      <header className="system-logs-header">
        <h1>System Logs</h1>
        <p className="system-logs-subtitle">Monitor All Errors, Crash Jobs, And System Events</p>
      </header>

      {/* Stats */}
      <div className="logs-stats">
        <div className="log-stat-card warning">
          <div className="log-stat-icon">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"></path>
            </svg>
          </div>
          <div className="log-stat-info">
            <div className="log-stat-label">Warnings</div>
            <div className="log-stat-row">
              <span className="log-stat-value">{stats.warnings}</span>
              <span className="log-stat-change negative">{stats.warningsChange || '-7.2%'}</span>
            </div>
          </div>
        </div>

        <div className="log-stat-card error">
          <div className="log-stat-icon">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"></path>
            </svg>
          </div>
          <div className="log-stat-info">
            <div className="log-stat-label">Errors</div>
            <div className="log-stat-row">
              <span className="log-stat-value">{stats.errors}</span>
              <span className="log-stat-change positive">{stats.errorsChange || '+5.6%'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="logs-filters">
        <input
          type="text"
          placeholder="Search Logs..."
          className="logs-search-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <div className="filter-row">
          <select
            className="logs-filter-select"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
          <button className="logs-filter-btn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
            </svg>
            Filters
          </button>
        </div>
      </div>

      {/* Logs List */}
      <div className="logs-list">
        {logs.filter(log =>
          log.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
          log.reporter.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          log.target.username.toLowerCase().includes(searchQuery.toLowerCase())
        ).map((log) => (
          <div key={log.id} className="log-item-wrapper">
            <div
              className={`log-item ${selectedLog?.id === log.id ? 'active' : ''}`}
              onClick={() => handleLogClick(log)}
            >
              <div className="log-icon-wrapper">
                <div className={`log-type-icon ${log.type}`}>
                  {log.type === 'warning' ? (
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"></path>
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"></path>
                    </svg>
                  )}
                </div>
              </div>
              <div className="log-main-info">
                <div className="log-id">{log.id}</div>
                <div className="log-date">{log.date}</div>
              </div>
              <button className="view-details-btn">View Details</button>
            </div>

            {selectedLog?.id === log.id && (
              <div className="log-details-panel fade-in">
                <div className="detail-section">
                  <h4>Reporter</h4>
                  <div className="reporter-info">
                    <div className="reporter-avatar">
                      <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"></path>
                      </svg>
                    </div>
                    <div className="reporter-details">
                      <div className="reporter-name">{log.reporter.name}</div>
                      <div className="reporter-email">{log.reporter.email}</div>
                    </div>
                  </div>
                </div>

                <div className="detail-section">
                  <h4>Target</h4>
                  <div className="target-info">
                    <div className="target-avatar">
                      <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"></path>
                      </svg>
                    </div>
                    <div className="target-details">
                      <div className="target-username">{log.target.username}</div>
                      <div className="target-type">{log.target.type}</div>
                    </div>
                  </div>
                </div>

                <div className="detail-section">
                  <h4>Reason</h4>
                  <p className="reason-text">{log.reason}</p>
                  <p className="reason-details">{log.details}</p>
                  <div className="status-display" style={{ marginTop: '10px' }}>
                    Status: <span style={{ fontWeight: 'bold', color: log.status === 'Resolved' ? 'green' : 'orange' }}>{log.status || 'Pending'}</span>
                  </div>
                </div>

                <div className="log-actions">
                  <button
                    className="log-action-btn suspend"
                    onClick={() => handleAction(log.target.username, 'Suspend', log.id)}
                  >
                    Suspend
                  </button>
                  <button
                    className="log-action-btn block"
                    onClick={() => handleAction(log.target.username, 'Block User', log.id)}
                  >
                    Block User
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

