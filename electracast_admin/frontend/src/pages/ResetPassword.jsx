import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Profile.css";

export default function ResetPassword() {
    const navigate = useNavigate();
    const [pwd, setPwd] = useState("");
    const [confirmPwd, setConfirmPwd] = useState("");
    const [isSuccess, setIsSuccess] = useState(false);

    const handleReset = (e) => {
        e.preventDefault();
        // Simulate password reset logic
        setIsSuccess(true);

        // Navigate back to profile after a short delay
        setTimeout(() => {
            navigate("/admin/profile");
        }, 2000);
    };

    return (
        <div className="profile-container fade-in">
            <header className="profile-header">
                {!isSuccess && (
                    <button onClick={() => navigate(-1)} className="back-btn">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"></polyline></svg>
                    </button>
                )}
                <h1>Reset Password</h1>
                <div className="header-spacer"></div>
            </header>

            <div className="reset-content" style={{ textAlign: 'center', marginTop: '40px' }}>
                {isSuccess ? (
                    <div className="success-message fade-in" style={{ padding: '40px 0' }}>
                        <div className="success-icon-wrapper" style={{
                            width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(74, 222, 128, 0.1)',
                            margin: '0 auto 24px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            border: '2px solid var(--success)', color: 'var(--success)'
                        }}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" style={{ width: '40px' }}>
                                <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                        </div>
                        <h2 style={{ color: 'var(--success)', marginBottom: '12px' }}>Success!</h2>
                        <p style={{ color: 'var(--text-secondary)' }}>Your password has been reset successfully.</p>
                        <p style={{ color: 'var(--text-tertiary)', fontSize: '0.8rem', marginTop: '24px' }}>Redirecting to profile...</p>
                    </div>
                ) : (
                    <>
                        <div className="reset-icon-wrapper" style={{
                            width: '70px', height: '70px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)',
                            margin: '0 auto 20px', display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '32px', color: 'var(--text-secondary)' }}>
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                            </svg>
                        </div>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '40px' }}>Create a secure password</p>

                        <form onSubmit={handleReset} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <input
                                type="password"
                                placeholder="Enter your new password"
                                className="auth-input-styled"
                                value={pwd}
                                onChange={(e) => setPwd(e.target.value)}
                                required
                            />
                            <input
                                type="password"
                                placeholder="Confirm your password"
                                className="auth-input-styled"
                                value={confirmPwd}
                                onChange={(e) => setConfirmPwd(e.target.value)}
                                required
                            />
                            <button type="submit" className="footer-action-btn primary" style={{ marginTop: '20px' }}>
                                Reset
                            </button>
                        </form>
                    </>
                )}
            </div>
        </div>
    );
}
