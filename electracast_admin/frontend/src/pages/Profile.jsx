import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./Profile.css";

export default function Profile() {
    const navigate = useNavigate();
    const [systemAlerts, setSystemAlerts] = useState(true);
    const [automationAlerts, setAutomationAlerts] = useState(true);
    const [profile, setProfile] = useState({
        name: 'Admin User',
        email: 'admin@podcast.admin',
        role: 'admin',
        phone: '',
        bio: ''
    });

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const response = await fetch('http://localhost:5001/api/profile');
                if (response.ok) {
                    const data = await response.json();
                    setProfile(data);
                }
            } catch (error) {
                console.error('Error fetching profile:', error);
            }
        };
        fetchProfile();
    }, []);

    return (
        <div className="profile-container fade-in">
            {/* Header */}
            <header className="profile-header">
                <button onClick={() => navigate(-1)} className="back-btn" aria-label="Go back">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="15 18 9 12 15 6"></polyline>
                    </svg>
                </button>
                <h1>Admin Profile</h1>
                <div className="header-spacer"></div>
            </header>

            {/* Profile Card */}
            <section className="profile-card">
                <div className="profile-info-row">
                    <div className="profile-avatar-large">
                        <span>{profile.name ? profile.name.charAt(0).toUpperCase() : 'A'}</span>
                    </div>
                    <div className="profile-details-main">
                        <h2>{profile.name}</h2>
                        <div className="profile-email">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                                <polyline points="22,6 12,13 2,6"></polyline>
                            </svg>
                            {profile.email}
                        </div>
                        <div className="profile-role">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                            </svg>
                            <span>{profile.role === 'admin' ? 'Administrator' : profile.role}</span>
                        </div>
                    </div>
                </div>
                <div className="edit-profile-btn-container">
                    <button className="edit-profile-btn" onClick={() => navigate("/admin/edit-profile")}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                            <circle cx="12" cy="7" r="4"></circle>
                        </svg>
                        Edit Profile
                    </button>
                </div>
            </section>

            {/* Notifications Section */}
            <section className="settings-section">
                <div className="section-title-row">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="section-icon">
                        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                        <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                    </svg>
                    <h3>Notifications</h3>
                </div>

                <div className="setting-item">
                    <div className="setting-info">
                        <h4>System Alerts</h4>
                        <p>Critical System Notifications</p>
                    </div>
                    <label className="toggle-switch">
                        <input
                            type="checkbox"
                            checked={systemAlerts}
                            onChange={() => setSystemAlerts(!systemAlerts)}
                        />
                        <span className="toggle-slider"></span>
                    </label>
                </div>

                <div className="setting-item">
                    <div className="setting-info">
                        <h4>Failed Automation Alerts</h4>
                        <p>When Automated Tasks Fail</p>
                    </div>
                    <label className="toggle-switch">
                        <input
                            type="checkbox"
                            checked={automationAlerts}
                            onChange={() => setAutomationAlerts(!automationAlerts)}
                        />
                        <span className="toggle-slider"></span>
                    </label>
                </div>
            </section>

            {/* Bottom Actions */}
            <footer className="profile-footer">
                <button className="footer-action-btn secondary" onClick={() => navigate("/admin/verify-otp")}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                        <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                    </svg>
                    Change Password
                </button>
                <button className="footer-action-btn primary logout" onClick={() => navigate("/admin/login")}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                        <polyline points="16 17 21 12 16 7"></polyline>
                        <line x1="21" y1="12" x2="9" y2="12"></line>
                    </svg>
                    Log Out
                </button>
            </footer>
        </div>
    );
}

