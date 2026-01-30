import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Profile.css";

export default function VerifyOTP() {
    const navigate = useNavigate();
    const [otp, setOtp] = useState(new Array(6).fill(""));

    const handleChange = (element, index) => {
        if (isNaN(element.value)) return false;
        setOtp([...otp.map((d, idx) => (idx === index ? element.value : d))]);
        if (element.nextSibling) {
            element.nextSibling.focus();
        }
    };

    const handleVerify = (e) => {
        e.preventDefault();
        navigate("/admin/reset-password");
    };

    return (
        <div className="profile-container fade-in">
            <div className="reset-content" style={{ textAlign: 'center', marginTop: '80px' }}>
                <div className="reset-icon-wrapper" style={{
                    width: '70px', height: '70px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)',
                    margin: '0 auto 30px', display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '32px', color: '#e8d21d' }}>
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                        <polyline points="22,6 12,13 2,6"></polyline>
                    </svg>
                </div>
                <h2 style={{ marginBottom: '10px' }}>Check Your Email</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '40px', fontSize: '0.9rem' }}>
                    We sent a verification code to<br /><strong>john.doe@example.com</strong>
                </p>

                <form onSubmit={handleVerify}>
                    <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginBottom: '40px' }}>
                        {otp.map((data, index) => (
                            <input
                                key={index}
                                type="text"
                                maxLength="1"
                                className="otp-input"
                                value={data}
                                onChange={e => handleChange(e.target, index)}
                                onFocus={e => e.target.select()}
                            />
                        ))}
                    </div>
                    <button type="submit" className="footer-action-btn primary">
                        Verify Code
                    </button>
                </form>
                <p style={{ marginTop: '30px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                    Didn't receive code? <span style={{ color: 'var(--accent-primary)', cursor: 'pointer', fontWeight: '600' }}>Resend Code</span>
                </p>
            </div>
        </div>
    );
}
