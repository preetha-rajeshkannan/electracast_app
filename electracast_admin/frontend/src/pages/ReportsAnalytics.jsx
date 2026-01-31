import React from "react";
import "./ReportsAnalytics.css";

const ReportsAnalytics = () => {
    const [overview, setOverview] = React.useState({
        totalActivity: 0,
        totalActivityChange: '+0%',
        engagementRate: '0%',
        engagementRateChange: '+0%'
    });
    const [topEpisodes, setTopEpisodes] = React.useState([]);

    const [timeRange, setTimeRange] = React.useState('7d');
    const [showFilters, setShowFilters] = React.useState(false);

    React.useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                const [overviewRes, episodesRes] = await Promise.all([
                    fetch(`http://localhost:5001/api/analytics/overview?range=${timeRange}`),
                    fetch('http://localhost:5001/api/analytics/episodes')
                ]);

                if (overviewRes.ok && episodesRes.ok) {
                    const overviewData = await overviewRes.json();
                    const episodesData = await episodesRes.json();
                    setOverview(overviewData);
                    setTopEpisodes(episodesData);
                }
            } catch (error) {
                console.error("Error fetching analytics:", error);
            }
        };
        fetchAnalytics();
    }, [timeRange]);

    const handleRangeChange = (range) => {
        setTimeRange(range);
        setShowFilters(false);
    };

    return (
        <div className="reports-container fade-in">
            {/* Header */}
            <div className="reports-header">
                <button className="back-button" onClick={() => window.history.back()}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M15 18l-6-6 6-6" />
                    </svg>
                </button>
                <h1>Reports & Analytics</h1>
            </div>

            {/* Stats Section */}
            <div className="stats-row">
                <div className="analytics-card">
                    <div className="card-icon-wrapper">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                            <line x1="16" y1="13" x2="8" y2="13" />
                            <line x1="16" y1="17" x2="8" y2="17" />
                            <polyline points="10 9 9 9 8 9" />
                        </svg>
                    </div>
                    <div className="card-info">
                        <span className="card-label">Total Activity</span>
                        <div className="card-value-row">
                            <span className="card-value">{overview.totalActivity}</span>
                            <span className="card-change">{overview.totalActivityChange}</span>
                        </div>
                    </div>
                </div>

                <div className="analytics-card">
                    <div className="card-icon-wrapper">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                            <polyline points="17 6 23 6 23 12" />
                        </svg>
                    </div>
                    <div className="card-info">
                        <span className="card-label">Engagement Rate</span>
                        <div className="card-value-row">
                            <span className="card-value">{overview.engagementRate}</span>
                            <span className="card-change">{overview.engagementRateChange}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Top Performing Episodes */}
            <div className="episodes-section">
                <h2 className="section-title">Top Performing Episodes</h2>
                <p className="section-subtitle">Most Played Episodes This Month</p>

                <div className="episodes-list">
                    {topEpisodes.map((episode) => (
                        <div key={episode.id} className="episode-item">
                            <div className="episode-details">
                                <h3 className="episode-title">{episode.title}</h3>
                                <div className="episode-meta">
                                    <span>{episode.plays}</span>
                                    <span className="dot">•</span>
                                    <span>{episode.completion}</span>
                                </div>
                            </div>
                            <span className="episode-rank">{episode.rank}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Overview Section */}
            <div className="overview-section">
                <h2 className="overview-title">Overview</h2>

                <div className="chart-container">
                    <div className="chart-header">
                        <div className="chart-stats">
                            <span className="chart-value-main">{overview.totalActivity}</span>
                            <span className="chart-trend">{overview.totalActivityChange} ↗</span>
                        </div>
                        <div className="chart-filters" onClick={() => setShowFilters(!showFilters)}>
                            <span>{timeRange === '7d' ? 'Last 7 Days' : timeRange === '30d' ? 'Last 30 Days' : 'Last 90 Days'}</span>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="4" y1="21" x2="4" y2="14" />
                                <line x1="4" y1="10" x2="4" y2="3" />
                                <line x1="12" y1="21" x2="12" y2="12" />
                                <line x1="12" y1="8" x2="12" y2="3" />
                                <line x1="20" y1="21" x2="20" y2="16" />
                                <line x1="20" y1="12" x2="20" y2="3" />
                                <line x1="2" y1="14" x2="6" y2="14" />
                                <line x1="10" y1="8" x2="14" y2="8" />
                                <line x1="18" y1="16" x2="22" y2="16" />
                            </svg>
                            {showFilters && (
                                <div className="filter-dropdown">
                                    <div className={`filter-option ${timeRange === '7d' ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); handleRangeChange('7d'); }}>Last 7 Days</div>
                                    <div className={`filter-option ${timeRange === '30d' ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); handleRangeChange('30d'); }}>Last 30 Days</div>
                                    <div className={`filter-option ${timeRange === '90d' ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); handleRangeChange('90d'); }}>Last 90 Days</div>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="chart-visual">
                        {overview.chartData && overview.chartData.length > 0 ? (
                            <svg viewBox="0 0 500 200" className="main-chart">
                                <defs>
                                    <linearGradient id="chartGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                                        <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.8" />
                                        <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0" />
                                    </linearGradient>
                                </defs>
                                {/* Grid Lines */}
                                <line x1="0" y1="0" x2="500" y2="0" className="grid-line" />
                                <line x1="0" y1="50" x2="500" y2="50" className="grid-line" />
                                <line x1="0" y1="100" x2="500" y2="100" className="grid-line" />
                                <line x1="0" y1="150" x2="500" y2="150" className="grid-line" />

                                {(() => {
                                    const data = overview.chartData;
                                    const maxVal = Math.max(...data.map(d => d.value), 1);
                                    const width = 500;
                                    const height = 150;
                                    const stepX = width / (data.length - 1 || 1);

                                    // Generate Y-axis labels based on actual max
                                    const yLabels = [maxVal, Math.round(maxVal * 0.66), Math.round(maxVal * 0.33), 0];

                                    // Generate path coordinates
                                    const points = data.map((d, i) => {
                                        const x = i * stepX;
                                        const y = height - (d.value / maxVal) * height;
                                        return `${x} ${y}`;
                                    });

                                    const linePath = `M ${points.join(' L ')}`;
                                    const areaPath = `M ${points.join(' L ')} V ${height} H 0 Z`;

                                    return (
                                        <>
                                            {/* Y-axis labels */}
                                            <text x="-10" y="5" className="chart-axis-label">{yLabels[0]}</text>
                                            <text x="-10" y="55" className="chart-axis-label">{yLabels[1]}</text>
                                            <text x="-10" y="105" className="chart-axis-label">{yLabels[2]}</text>
                                            <text x="-10" y="155" className="chart-axis-label">{yLabels[3]}</text>

                                            {/* Data Path Area */}
                                            <path d={areaPath} fill="url(#chartGradient)" className="chart-area" />

                                            {/* Data Path Line */}
                                            <path d={linePath} fill="none" stroke="var(--accent-primary)" strokeWidth="3" className="chart-path" />

                                            {/* Data points */}
                                            {data.map((d, i) => {
                                                const x = i * stepX;
                                                const y = height - (d.value / maxVal) * height;
                                                return (
                                                    <circle key={i} cx={x} cy={y} r="4" fill="var(--accent-primary)" stroke="var(--bg-primary)" strokeWidth="2" />
                                                );
                                            })}

                                            {/* Vertical grid lines */}
                                            {data.map((_, i) => {
                                                const x = i * stepX;
                                                return <line key={i} x1={x} y1="0" x2={x} y2="150" className="vertical-grid" strokeDasharray="4" />;
                                            })}
                                        </>
                                    );
                                })()}
                            </svg>
                        ) : (
                            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                                No chart data available
                            </div>
                        )}

                        <div className="chart-x-axis">
                            {overview.chartData && overview.chartData.map((d, i) => (
                                <span key={i}>{d.label}</span>
                            ))}
                        </div>
                    </div>

                    <div className="chart-footer">
                        <span className="badge-default">• Activity Trend</span>
                        <span className="visitor-count">{overview.totalActivity} total actions</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReportsAnalytics;

