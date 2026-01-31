import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./Publishing.css";

// Import social media logos
import instagramLogo from "../assets/images/instagram.png";
import linkedinLogo from "../assets/images/linkedin.png";
import tiktokLogo from "../assets/images/tiktok.png";
import youtubeLogo from "../assets/images/youtube.png";
import blueskyLogo from "../assets/images/bluesky.png";
import facebookLogo from "../assets/images/facebook.png";
import twitterLogo from "../assets/images/twitter.png";

export default function Publishing() {
    const navigate = useNavigate();
    const [selectedPost, setSelectedPost] = useState(null);
    const [posts, setPosts] = useState([]);
    const [stats, setStats] = useState({
        instagram: 0,
        linkedin: 0,
        youtube: 0,
        bluesky: 0,
        facebook: 0,
        twitter: 0
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [postsRes, statsRes] = await Promise.all([
                    fetch('http://localhost:5001/api/publishing/posts'),
                    fetch('http://localhost:5001/api/publishing/stats')
                ]);

                if (postsRes.ok && statsRes.ok) {
                    const postsData = await postsRes.json();
                    const statsData = await statsRes.json();
                    setPosts(postsData);
                    setStats(statsData);
                }
            } catch (error) {
                console.error("Error fetching publishing data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    const handlePostClick = (post) => {
        setSelectedPost(selectedPost?.id === post.id ? null : post);
    };

    if (loading) return <div className="publishing-container">Loading Publishing Data...</div>;

    return (
        <div className="publishing-container fade-in">
            {/* Header */}
            <header className="publishing-header">
                <h1>Publishing & Social API</h1>
                <p className="publishing-subtitle">Monitor Social Media Posts And Publishing Queue</p>
            </header>

            {/* Stats Grid */}
            <div className="publishing-stats-grid">
                <div className="publishing-stat-card">
                    <div className="publishing-stat-icon instagram">
                        <img src={instagramLogo} alt="Instagram" />
                    </div>
                    <div className="publishing-stat-info">
                        <div className="publishing-stat-value">{stats.instagram}</div>
                        <div className="publishing-stat-label">Instagram</div>
                    </div>
                </div>

                <div className="publishing-stat-card">
                    <div className="publishing-stat-icon linkedin">
                        <img src={linkedinLogo} alt="LinkedIn" />
                    </div>
                    <div className="publishing-stat-info">
                        <div className="publishing-stat-value">{stats.linkedin}</div>
                        <div className="publishing-stat-label">LinkedIn</div>
                    </div>
                </div>

                <div className="publishing-stat-card">
                    <div className="publishing-stat-icon youtube">
                        <img src={youtubeLogo} alt="YouTube" />
                    </div>
                    <div className="publishing-stat-info">
                        <div className="publishing-stat-value">{stats.youtube}</div>
                        <div className="publishing-stat-label">YouTube</div>
                    </div>
                </div>

                <div className="publishing-stat-card">
                    <div className="publishing-stat-icon bluesky">
                        <img src={blueskyLogo} alt="Bluesky" />
                    </div>
                    <div className="publishing-stat-info">
                        <div className="publishing-stat-value">{stats.bluesky}</div>
                        <div className="publishing-stat-label">Bluesky</div>
                    </div>
                </div>

                <div className="publishing-stat-card">
                    <div className="publishing-stat-icon facebook">
                        <img src={facebookLogo} alt="Facebook" />
                    </div>
                    <div className="publishing-stat-info">
                        <div className="publishing-stat-value">{stats.facebook}</div>
                        <div className="publishing-stat-label">Facebook</div>
                    </div>
                </div>

                <div className="publishing-stat-card">
                    <div className="publishing-stat-icon twitter">
                        <img src={twitterLogo} alt="Twitter" />
                    </div>
                    <div className="publishing-stat-info">
                        <div className="publishing-stat-value">{stats.twitter}</div>
                        <div className="publishing-stat-label">X (Twitter)</div>
                    </div>
                </div>
            </div>

            {/* Posts List */}
            <div className="posts-section">
                <div className="posts-header-row">
                    <h2>Content</h2>
                    <h2>Channel</h2>
                    <h2>Status</h2>
                </div>

                <div className="posts-list">
                    {posts.map((post) => (
                        <div key={post.id} className="post-item-wrapper">
                            <div
                                className={`post-item ${selectedPost?.id === post.id ? 'active' : ''}`}
                                onClick={() => handlePostClick(post)}
                            >
                                <div className="post-content">
                                    {post.content}
                                </div>
                                <div className="post-channel">
                                    {post.channel}
                                </div>
                                <div className="post-status-section">
                                    <span className={`post-status-badge ${post.status.toLowerCase()}`}>
                                        {post.status}
                                    </span>
                                    <button className="post-menu-btn">
                                        <svg viewBox="0 0 24 24" fill="currentColor">
                                            <circle cx="12" cy="5" r="2"></circle>
                                            <circle cx="12" cy="12" r="2"></circle>
                                            <circle cx="12" cy="19" r="2"></circle>
                                        </svg>
                                    </button>
                                </div>
                            </div>

                            {selectedPost?.id === post.id && (
                                <div className="post-details-panel fade-in">
                                    <div className="post-detail-item">
                                        <span className="post-detail-label">User:</span>
                                        <span className="post-detail-value">{post.user}</span>
                                    </div>
                                    <div className="post-detail-item">
                                        <span className="post-detail-label">Scheduled:</span>
                                        <span className="post-detail-value">{post.scheduledDate}</span>
                                    </div>
                                    <div className="post-detail-item">
                                        <span className="post-detail-label">Channel:</span>
                                        <span className="post-detail-value">{post.channel}</span>
                                    </div>
                                    <div className="post-detail-item">
                                        <span className="post-detail-label">Status:</span>
                                        <span className={`post-detail-status ${post.status.toLowerCase()}`}>
                                            {post.status}
                                            {post.statusDetails && (
                                                <span className="status-details">{post.statusDetails}</span>
                                            )}
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

