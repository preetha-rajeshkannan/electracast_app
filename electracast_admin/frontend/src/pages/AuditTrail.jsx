import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./AuditTrail.css";

export default function AuditTrail() {
    const navigate = useNavigate();
    const [searchQuery, setSearchQuery] = useState("");
    const [actionFilter, setActionFilter] = useState("all");

    const [stats, setStats] = useState({
        totalActions: 0,
        totalFlags: 0,
        actionsChange: '+0%',
        flagsChange: '+0%'
    });
    const [auditLogs, setAuditLogs] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await fetch('http://localhost:5001/api/audit/stats');
                if (res.ok) {
                    const data = await res.json();
                    setStats(data);
                }
            } catch (error) {
                console.error("Error fetching audit stats:", error);
            }
        };
        fetchStats();
    }, []);

    useEffect(() => {
        const fetchLogs = async () => {
            try {
                const queryParams = new URLSearchParams({
                    search: searchQuery,
                    filter: actionFilter
                });
                const res = await fetch(`http://localhost:5001/api/audit/logs?${queryParams}`);
                if (res.ok) {
                    const data = await res.json();
                    setAuditLogs(data);
                }
            } catch (error) {
                console.error("Error fetching audit logs:", error);
            } finally {
                setLoading(false);
            }
        };

        // Debounce search marginally or just run it
        const timeoutId = setTimeout(() => {
            fetchLogs();
        }, 300);

        return () => clearTimeout(timeoutId);
    }, [searchQuery, actionFilter]);

    if (loading) return <div className="audit-trail-container">Loading Audit Logs...</div>;

    return (
        <div className="audit-trail-container fade-in">
            {/* Header */}
            <header className="audit-trail-header">
                <h1>Audit Trail</h1>
                <p className="audit-trail-subtitle">Complete Log Of All Admin Actions</p>
            </header>

            {/* Stats */}
            <div className="audit-stats">
                <div className="audit-stat-card">
                    <div className="audit-stat-icon actions">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M9 11H3v2h6v-2zm0-4H3v2h6V7zm0 8H3v2h6v-2zm2-8v10h10V7H11zm8 8h-6v-6h6v6z" />
                        </svg>
                    </div>
                    <div className="audit-stat-info">
                        <div className="audit-stat-label">Total Actions</div>
                        <div className="audit-stat-row">
                            <span className="audit-stat-value">{stats.totalActions}</span>
                            <span className="audit-stat-change positive">{stats.actionsChange}</span>
                        </div>
                    </div>
                </div>

                <div className="audit-stat-card">
                    <div className="audit-stat-icon flags">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6z" />
                        </svg>
                    </div>
                    <div className="audit-stat-info">
                        <div className="audit-stat-label">Total Flags</div>
                        <div className="audit-stat-row">
                            <span className="audit-stat-value">{stats.totalFlags}</span>
                            <span className="audit-stat-change negative">{stats.flagsChange}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Search and Filter */}
            <div className="audit-filters">
                <input
                    type="text"
                    placeholder="Search Audit Trails"
                    className="audit-search-input"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
                <select
                    className="audit-filter-select"
                    value={actionFilter}
                    onChange={(e) => setActionFilter(e.target.value)}
                >
                    <option value="all">All Actions</option>
                    <option value="suspend">Suspensions</option>
                    <option value="flag">Flags</option>
                    <option value="deactivate">Deactivations</option>
                </select>
            </div>

            {/* Audit Logs List */}
            <div className="audit-logs-list">
                {auditLogs.map((log) => (
                    <div key={log.id} className="audit-log-item">
                        <div className="audit-log-avatar">
                            <span>A</span>
                        </div>
                        <div className="audit-log-content">
                            <div className="audit-log-action">{log.action}</div>
                            <div className="audit-log-details">
                                {log.details} • {log.timestamp}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

