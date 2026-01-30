import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./Profile.css";

export default function EditProfile() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        role: "admin",
        phone: "",
        bio: ""
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const response = await fetch('http://localhost:5001/api/profile');
                if (response.ok) {
                    const data = await response.json();
                    setFormData({
                        name: data.name || "",
                        email: data.email || "",
                        role: data.role || "admin",
                        phone: data.phone || "",
                        bio: data.bio || ""
                    });
                }
            } catch (error) {
                console.error('Error fetching profile:', error);
            }
        };
        fetchProfile();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            const response = await fetch('http://localhost:5001/api/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });

            if (!response.ok) {
                throw new Error('Failed to update profile');
            }

            navigate("/admin/profile");
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="profile-container fade-in">
            {/* Header */}
            <header className="profile-header">
                <button onClick={() => navigate(-1)} className="back-btn" aria-label="Go back">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="15 18 9 12 15 6"></polyline>
                    </svg>
                </button>
                <h1>Edit Profile</h1>
                <div className="header-spacer"></div>
            </header>

            {/* Profile Card (Keeping it common) */}
            <section className="profile-card">
                <div className="profile-info-row">
                    <div className="profile-avatar-large">
                        <span>A</span>
                    </div>
                    <div className="profile-details-main">
                        <h2>{formData.name}</h2>
                        <div className="profile-email">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                                <polyline points="22,6 12,13 2,6"></polyline>
                            </svg>
                            {formData.email}
                        </div>
                        <div className="profile-role">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                            </svg>
                            <span>{formData.role}</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* Edit Form */}
            <form onSubmit={handleSubmit} className="settings-section" style={{ paddingBottom: '40px' }}>
                <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                    <label style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '8px', display: 'block', fontWeight: '600' }}>Full Name</label>
                    <input
                        type="text"
                        className="auth-input-styled"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                </div>
                <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                    <label style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '8px', display: 'block', fontWeight: '600' }}>Email Address</label>
                    <input
                        type="email"
                        className="auth-input-styled"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                </div>
                <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                    <label style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '8px', display: 'block', fontWeight: '600' }}>Phone Number</label>
                    <input
                        type="tel"
                        className="auth-input-styled"
                        placeholder="+1 (555) 000-0000"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                </div>
                <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                    <label style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '8px', display: 'block', fontWeight: '600' }}>Bio</label>
                    <textarea
                        className="auth-input-styled"
                        placeholder="Tell us about yourself..."
                        rows="4"
                        style={{ height: 'auto', resize: 'none' }}
                        value={formData.bio}
                        onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    ></textarea>
                </div>

                {error && <div style={{ color: 'var(--error)', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}

                <div className="profile-footer" style={{ marginTop: '20px' }}>
                    <button type="submit" className="footer-action-btn primary logout" disabled={loading}>
                        {loading ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button type="button" onClick={() => navigate(-1)} className="footer-action-btn secondary">
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    );
}

