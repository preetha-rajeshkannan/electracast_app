import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Notifications.css";

export default function Notifications() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        notificationType: "email",
        targetAudience: "all",
        title: "",
        message: "",
        link: "",
        // Schedule removed, defaulting to 'now' logic implicitly
    });
    const [stats, setStats] = useState({
        sentToday: 0,
        openRate: "0%",
        clickRate: "0%",
        scheduled: 0
    });
    const [loading, setLoading] = useState(true);

    React.useEffect(() => {
        const fetchNotifications = async () => {
            try {
                const res = await fetch('http://localhost:5001/api/notifications');
                if (res.ok) {
                    const data = await res.json();
                    setStats(data.stats);
                }
            } catch (error) {
                console.error("Error fetching notifications:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchNotifications();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                ...formData,
                scheduleType: 'now' // Force 'now'
            };

            const res = await fetch('http://localhost:5001/api/notifications', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                alert('Notification Sent Successfully!');
                // Reset form
                setFormData({
                    notificationType: "email",
                    targetAudience: "all",
                    title: "",
                    message: "",
                    link: ""
                });
                // Refresh stats
                const statsRes = await fetch('http://localhost:5001/api/notifications');
                if (statsRes.ok) {
                    const data = await statsRes.json();
                    setStats(data.stats);
                }
            } else {
                alert('Failed to send notification.');
            }
        } catch (error) {
            console.error("Error sending notification:", error);
            alert('Error sending notification.');
        }
    };

    const handleInputChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    return (
        <div className="notifications-container fade-in">
            {/* Header */}
            <header className="notifications-header">
                <button onClick={() => navigate(-1)} className="back-btn">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polyline points="15 18 9 12 15 6"></polyline>
                    </svg>
                </button>
                <h1>Notification</h1>
                <div className="header-spacer"></div>
            </header>

            {/* Stats Grid */}
            <div className="notification-stats-grid">
                <div className="notification-stat-card">
                    <div className="notification-stat-info">
                        <div className="notification-stat-label">Sent Today</div>
                        <div className="notification-stat-value">{stats.sentToday}</div>
                    </div>
                    <div className="notification-stat-icon sent">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"></path>
                        </svg>
                    </div>
                </div>

                <div className="notification-stat-card">
                    <div className="notification-stat-info">
                        <div className="notification-stat-label">Open Rate</div>
                        <div className="notification-stat-value">{stats.openRate}</div>
                    </div>
                    <div className="notification-stat-icon open">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"></path>
                        </svg>
                    </div>
                </div>

                <div className="notification-stat-card">
                    <div className="notification-stat-info">
                        <div className="notification-stat-label">Click Rate</div>
                        <div className="notification-stat-value">{stats.clickRate}</div>
                    </div>
                    <div className="notification-stat-icon click">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2z"></path>
                            <circle cx="12" cy="12" r="3" fill="#2a2d1a"></circle>
                        </svg>
                    </div>
                </div>

                <div className="notification-stat-card">
                    <div className="notification-stat-info">
                        <div className="notification-stat-label">Scheduled</div>
                        <div className="notification-stat-value">{stats.scheduled}</div>
                    </div>
                    <div className="notification-stat-icon scheduled">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <circle cx="12" cy="12" r="10"></circle>
                            <polyline points="12 6 12 12 16 14" stroke="#2a2d1a" strokeWidth="2" fill="none"></polyline>
                        </svg>
                    </div>
                </div>
            </div>

            {/* Create Notification Form */}
            <div className="create-notification-section">
                <h2>Create New Notification</h2>
                <p className="section-subtitle">Compose And Send Notifications To Your Users</p>

                <form onSubmit={handleSubmit} className="notification-form">
                    {/* Notification Type */}
                    <div className="form-group">
                        <label>Notification Type</label>
                        <select
                            className="form-select"
                            value={formData.notificationType}
                            onChange={(e) => handleInputChange('notificationType', e.target.value)}
                        >
                            <option value="email"> Email</option>
                            <option value="in-app"> In-App</option>
                        </select>
                    </div>

                    {/* Target Audience */}
                    <div className="form-group">
                        <label>Target Audience</label>
                        <select
                            className="form-select"
                            value={formData.targetAudience}
                            onChange={(e) => handleInputChange('targetAudience', e.target.value)}
                        >
                            <option value="all">All Users</option>
                            <option value="listeners">Listeners Only</option>
                            <option value="podcasters">Podcasters Only</option>
                            <option value="active">Active Users</option>
                            <option value="inactive">Inactive Users</option>
                        </select>
                        <span className="form-hint">≈ Estimated Reach: 234,567 Users</span>
                    </div>

                    {/* Title */}
                    <div className="form-group">
                        <label>Title</label>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Notification Title (Max 50 Characters)"
                            maxLength={50}
                            value={formData.title}
                            onChange={(e) => handleInputChange('title', e.target.value)}
                        />
                    </div>

                    {/* Message */}
                    <div className="form-group">
                        <label>Message</label>
                        <textarea
                            className="form-textarea"
                            placeholder="Notification Message (Max 200 Characters)"
                            maxLength={200}
                            rows={4}
                            value={formData.message}
                            onChange={(e) => handleInputChange('message', e.target.value)}
                        ></textarea>
                    </div>

                    {/* Link (Optional) */}
                    <div className="form-group">
                        <label>Link (Optional)</label>
                        <input
                            type="url"
                            className="form-input"
                            placeholder="/Podcast/123 Or https://"
                            value={formData.link}
                            onChange={(e) => handleInputChange('link', e.target.value)}
                        />
                        <span className="form-hint">Where Users Will Be Directed When They Tap The Notification</span>
                    </div>

                    {/* Submit Button - Simplified */}
                    <button type="submit" className="send-notification-btn">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"></path>
                        </svg>
                        Send Now
                    </button>
                </form>
            </div>
        </div>
    );
}

