import React, { useState } from "react";
import { Link } from "react-router-dom";
import "./Auth.css";

export default function RequestAccess() {
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        reason: ""
    });
    const [status, setStatus] = useState("idle"); // idle, loading, success, error
    const [message, setMessage] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus("loading");
        setMessage("");

        try {
            const response = await fetch('http://localhost:5001/api/auth/request-access', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Request failed');
            }

            setStatus("success");
            setMessage(data.message);
        } catch (err) {
            setStatus("error");
            setMessage(err.message);
        }
    };

    if (status === "success") {
        return (
            <div className="auth-container fade-in">
                <div className="auth-card">
                    <div className="auth-header">
                        <div className="success-icon-wrapper">
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--success)' }}>
                                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                <polyline points="22 4 12 14.01 9 11.01" />
                            </svg>
                        </div>
                        <h1>Request Submitted</h1>
                        <p>{message}</p>
                    </div>
                    <div className="auth-footer">
                        <Link to="/login" className="auth-link-button">Return to Login</Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="auth-container fade-in">
            <div className="auth-card">
                <div className="auth-header">
                    <h1>Request Access</h1>
                    <p>Apply for an administrator account</p>
                </div>
                <form onSubmit={handleSubmit} className="auth-form">
                    {status === "error" && <div className="auth-error">{message}</div>}

                    <div className="form-group">
                        <label>Full Name</label>
                        <input
                            type="text"
                            placeholder="Jane Doe"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Email Address</label>
                        <input
                            type="email"
                            placeholder="jane@example.com"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Reason for Access</label>
                        <textarea
                            placeholder="I need access to manage podcast analytics..."
                            value={formData.reason}
                            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                            required
                            rows="3"
                        ></textarea>
                    </div>

                    <button type="submit" className="auth-btn" disabled={status === "loading"}>
                        {status === "loading" ? "Submitting..." : "Submit Request"}
                    </button>
                </form>
                <div className="auth-footer">
                    <p>Already have an account? <Link to="/login">Log In</Link></p>
                </div>
            </div>
        </div>
    );
}

