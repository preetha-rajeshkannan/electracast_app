import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./Content.css";

// Import logos
import likesLogo from "../assets/images/likes.png";
import bookmarksLogo from "../assets/images/bookmark.png";
import postsLogo from "../assets/images/total_posts.png";
import engagementLogo from "../assets/images/engagement.png";

export default function Content() {
    const navigate = useNavigate();
    const [activeView, setActiveView] = useState("recent"); // "recent" or "engagement"
    const [stats, setStats] = useState({
        likes: 0,
        bookmarks: 0,
        posts: 0,
        engagement: '0%',
        likesChange: '+0%',
        bookmarksChange: '+0%',
        postsChange: '+0%',
        engagementChange: '+0%'
    });
    const [activity, setActivity] = useState([]);
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState(null);

    const fetchData = async (showLoading = true) => {
        if (showLoading) setLoading(true);
        try {
            const [statsRes, activityRes] = await Promise.all([
                fetch('http://localhost:5001/api/content/stats'),
                fetch('http://localhost:5001/api/content/activity')
            ]);

            if (statsRes.ok && activityRes.ok) {
                const statsData = await statsRes.json();
                const activityData = await activityRes.json();
                setStats(statsData);
                setActivity(activityData);
                setLastUpdated(new Date());
            }
        } catch (error) {
            console.error("Error fetching content data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();

        // Auto-refresh every 5 seconds for real-time updates
        const interval = setInterval(() => {
            fetchData(false); // Don't show loading spinner on auto-refresh
        }, 5000);

        return () => clearInterval(interval);
    }, []);

    if (loading) return <div className="content-container">Loading Content Data...</div>;

    return (
        <div className="content-container fade-in">
            {/* Header */}
            <header className="content-header">
                <div>
                    <h1>Content & Feed Oversight</h1>
                    <p className="content-subtitle">Monitor Global Feed Activity And Engagement Patterns</p>
                </div>
                <div className="live-indicator">
                    <span className="live-dot"></span>
                    <span>Live</span>
                    <button className="refresh-btn" onClick={() => fetchData(false)} title="Refresh now">
                        ⟳
                    </button>
                    {lastUpdated && (
                        <span className="last-updated">
                            Updated {lastUpdated.toLocaleTimeString()}
                        </span>
                    )}
                </div>
            </header>

            {/* Stats Grid */}
            <div className="content-stats-grid">
                <div className="content-stat-card">
                    <img src={likesLogo} alt="Likes" className="content-stat-icon" />
                    <div className="content-stat-info">
                        <div className="content-stat-label">Total Likes</div>
                        <div className="content-stat-value">{stats.likes}</div>
                        <div className="content-stat-change positive">{stats.likesChange}</div>
                    </div>
                </div>

                <div className="content-stat-card">
                    <img src={bookmarksLogo} alt="Bookmarks" className="content-stat-icon" />
                    <div className="content-stat-info">
                        <div className="content-stat-label">Bookmarks</div>
                        <div className="content-stat-value">{stats.bookmarks}</div>
                        <div className="content-stat-change positive">{stats.bookmarksChange}</div>
                    </div>
                </div>

                <div className="content-stat-card">
                    <img src={postsLogo} alt="Posts" className="content-stat-icon" />
                    <div className="content-stat-info">
                        <div className="content-stat-label">Total Posts</div>
                        <div className="content-stat-value">{stats.posts}</div>
                        <div className="content-stat-change positive">{stats.postsChange}</div>
                    </div>
                </div>

                <div className="content-stat-card">
                    <img src={engagementLogo} alt="Engagement" className="content-stat-icon" />
                    <div className="content-stat-info">
                        <div className="content-stat-label">Engagement</div>
                        <div className="content-stat-value">{stats.engagement}</div>
                        <div className="content-stat-change positive">{stats.engagementChange}</div>
                    </div>
                </div>
            </div>

            {/* Toggle Tabs */}
            <div className="content-toggle-tabs">
                <button
                    className={`content-tab ${activeView === "recent" ? "active" : ""}`}
                    onClick={() => setActiveView("recent")}
                >
                    Recent Activity
                </button>
                <button
                    className={`content-tab ${activeView === "engagement" ? "active" : ""}`}
                    onClick={() => setActiveView("engagement")}
                >
                    Engagement
                </button>
            </div>

            {/* Content Views */}
            {activeView === "recent" ? (
                <div className="recent-activity-section">
                    {activity.map(item => (
                        <div className="activity-item" key={item.id}>
                            <div className="activity-icon">
                                {item.type === 'like' && (
                                    <svg viewBox="0 0 24 24" fill="currentColor" color="var(--accent-red)">
                                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                                    </svg>
                                )}
                                {item.type === 'follow' && (
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" color="var(--accent-blue)">
                                        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                                        <circle cx="8.5" cy="7" r="4"></circle>
                                        <line x1="20" y1="8" x2="20" y2="14"></line>
                                        <line x1="23" y1="11" x2="17" y2="11"></line>
                                    </svg>
                                )}
                                {item.type === 'bookmark' && (
                                    <svg viewBox="0 0 24 24" fill="currentColor" color="var(--accent-yellow)">
                                        <path d="M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z"></path>
                                    </svg>
                                )}
                                {item.type === 'share' && (
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" color="var(--accent-success)">
                                        <circle cx="18" cy="5" r="3"></circle>
                                        <circle cx="6" cy="12" r="3"></circle>
                                        <circle cx="18" cy="19" r="3"></circle>
                                        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                                        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                                    </svg>
                                )}
                            </div>
                            <div className="activity-details">
                                <div className="activity-text">
                                    <strong>{item.user}</strong> {item.action} {item.target}
                                </div>
                                <div className="activity-time">{item.time}</div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="engagement-section">
                    <div className="engagement-metric">
                        <div className="metric-label">Peak Activity Hours</div>
                        <div className="metric-value">{stats.peakActivityHours || "Loading..."}</div>
                        <div className="metric-bar">
                            <div className="metric-bar-fill" style={{ width: `${stats.peakActivityValue || 0}%` }}></div>
                        </div>
                    </div>

                    <div className="engagement-metric">
                        <div className="metric-label">Most Engaged Category</div>
                        <div className="metric-value">{stats.mostEngagedCategory || "Technology"}</div>
                        <div className="metric-bar">
                            <div className="metric-bar-fill" style={{ width: `${stats.mostEngagedCategoryValue || 0}%` }}></div>
                        </div>
                    </div>

                    <div className="engagement-metric">
                        <div className="metric-label">Average Session Duration</div>
                        <div className="metric-value">{stats.avgSessionDuration || "12 Min"}</div>
                        <div className="metric-bar">
                            <div className="metric-bar-fill" style={{ width: `${stats.avgSessionDurationValue || 0}%` }}></div>
                        </div>
                    </div>

                    <div className="spam-section">
                        <h3>Spam/Abuse Indicators</h3>
                        <div className="spam-item">
                            <span>Spam Reports Today</span>
                            <span className="spam-value low">0 (Low)</span>
                        </div>
                        <div className="spam-item">
                            <span>Flagged Content</span>
                            <span className="spam-value">0</span>
                        </div>
                        <div className="spam-item">
                            <span>Suspicious Activity</span>
                            <span className="spam-value success">None Detected</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

