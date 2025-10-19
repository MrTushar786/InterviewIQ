import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import "../css/admin.css";
import AdminNavbar from "../component/navbar";
import axios from 'axios';
import _ from 'lodash';
import { io } from 'socket.io-client';
import '../css/goUpButton.css';
import Sidebar from '../component/Sidebar';
import { FaRegCalendarAlt } from 'react-icons/fa';

function Admin() {
  const [stats, setStats] = useState({
    totalInterviews: 0,
    activeInterviews: 0,
    totalCandidates: 0,
    averageScore: 0,
  });
  const [recentInterviews, setRecentInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  const [currentPage, setCurrentPage] = useState(1);
  const interviewsPerPage = 10;
  const [sortOrder, setSortOrder] = useState('recent'); // 'recent', 'asc', 'desc'
  const [showConfig, setShowConfig] = useState(false);
  const [blockWindowSwitch, setBlockWindowSwitch] = useState(() => localStorage.getItem('blockWindowSwitch') === 'true');
  const [multiInterview, setMultiInterview] = useState(() => localStorage.getItem('multiInterview') === 'true');
  const [activeInterviewCount, setActiveInterviewCount] = useState(0);
  const [showGoUp, setShowGoUp] = useState(false);
  // Sorting state
  const [sortConfig, setSortConfig] = useState({ key: 'id', direction: 'desc' });
  const [questionBankCount, setQuestionBankCount] = useState(0);
  const [sortMode, setSortMode] = useState('recent'); // 'recent', 'oldest'
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [showRange, setShowRange] = useState(false);
  const [activeInterviewIds, setActiveInterviewIds] = useState([]);
  const [showQuickSchedule, setShowQuickSchedule] = useState(false);
  const [quickCompany, setQuickCompany] = useState('');
  const [quickDuration, setQuickDuration] = useState('');
  const durationOptions = [30, 60, 90, 120];
  const [quickLoading, setQuickLoading] = useState(false);
  const [quickError, setQuickError] = useState('');

  const location = useLocation();

  useEffect(() => {
    fetchDashboardData();
    const socket = io('http://localhost:5000');
    socket.emit('request-all-active-interviews');
    socket.on('all-active-interviews-response', (data) => {
      setActiveInterviewCount((data.interviewIds || []).length);
      setActiveInterviewIds(data.interviewIds || []);
    });
    return () => socket.disconnect();
  }, []);

  useEffect(() => {
    // Open config modal if ?showConfig=1 is in the URL
    const params = new URLSearchParams(location.search);
    if (params.get('showConfig') === '1') {
      setShowConfig(true);
    }
  }, [location.search]);

  useEffect(() => {
    const handleScroll = () => {
      // Find the height of one card
      const card = document.querySelector('.interview-card');
      let cardHeight = card ? card.offsetHeight : 0;
      // Show after half of 10 cards (5 cards) are scrolled
      const triggerOffset = cardHeight * 5;
      setShowGoUp(window.scrollY > triggerOffset);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleGoUp = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const fetchDashboardData = useCallback(
    _.debounce(async () => {
      setLoading(true);
      setError(null);
      try {
        const [statsRes, interviewsRes, questionsRes] = await Promise.all([
          axios.get(`${API_URL}/interview/stats`),
          axios.get(`${API_URL}/interview/all`),
          axios.get(`${API_URL}/master-question`),
        ]);
        setStats(statsRes.data);
        setRecentInterviews(interviewsRes.data);
        setQuestionBankCount(Array.isArray(questionsRes.data) ? questionsRes.data.length : 0);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        setError('Failed to load dashboard data. Please try again later.');
      } finally {
        setLoading(false);
      }
    }, 500),
    []
  );

  // Filtering by date range
  let filteredInterviews = [...recentInterviews];
  if (dateRange.start && dateRange.end) {
    const start = new Date(dateRange.start);
    const end = new Date(dateRange.end);
    filteredInterviews = filteredInterviews.filter(iv => {
      if (!iv.created_at) return false;
      const ivDate = new Date(iv.created_at);
      return ivDate >= start && ivDate <= end;
    });
  }
  // Sorting for table view (apply to all interviews before pagination)
  let sortedInterviews = [...filteredInterviews].sort((a, b) => {
    let aValue, bValue;
    switch (sortConfig.key) {
      case 'id':
        aValue = a.id;
        bValue = b.id;
        break;
      case 'date':
        aValue = new Date(a.created_at);
        bValue = new Date(b.created_at);
        break;
      default:
        aValue = a.id;
        bValue = b.id;
    }
    if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });
  // Pagination logic: show 5 interviews per page
  const indexOfLast = currentPage * interviewsPerPage;
  const indexOfFirst = indexOfLast - interviewsPerPage;
  const currentInterviews = sortedInterviews.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.ceil(sortedInterviews.length / interviewsPerPage);

  const handleSaveConfig = () => {
    localStorage.setItem('blockWindowSwitch', blockWindowSwitch);
    localStorage.setItem('multiInterview', multiInterview);
    setShowConfig(false);
  };

  const handleSort = (key) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: 'asc' };
    });
  };

  return (
    <div className="admin-layout">
      <Sidebar />
      <div className="main-content">
        <AdminNavbar />
        <div className="dashboard-container">
          <div className="dashboard-header">
            <h1>Welcome back, <span className="username">!</span></h1>
            <p>Here's what's happening with your interviews today.</p>
          </div>
          <div className="summary-cards">
            <div className="summary-card">
              <h4>Active Interviews</h4>
              <div className="summary-value">{activeInterviewCount}</div>
              <div className="summary-desc">Currently ongoing</div>
            </div>
            <div className="summary-card">
              <h4>Active Questions</h4>
              <div className="summary-value">{questionBankCount}</div>
              <div className="summary-desc">In question bank</div>
            </div>
            <div className="summary-card">
              <h4>Total Candidates</h4>
              <div className="summary-value">{stats.totalInterviews}</div>
              <div className="summary-desc">This month</div>
            </div>
            <div className="summary-card">
              <h4>Average Score</h4>
              <div className="summary-value">{typeof stats.averageScore === 'number' ? stats.averageScore.toFixed(2) : 'N/A'}</div>
              <div className="summary-desc">Across all interviews</div>
            </div>
          </div>
          <div className="dashboard-main-row">
            <div className="recent-interviews-card">
              <h2>Recent Interviews</h2>
              <div style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center', marginBottom: 12 }}>
                <button
                  className="date-range-btn"
                  onClick={() => setShowRange(v => !v)}
                  style={{ display: 'flex', alignItems: 'center', background: '#a259f7', color: '#fff', border: 'none', borderRadius: 8, padding: '0.5em 1.2em', fontWeight: 500, fontSize: '1em', cursor: 'pointer', gap: 8 }}
                >
                  <FaRegCalendarAlt style={{ marginRight: 6 }} />
                  {dateRange.start && dateRange.end
                    ? `${new Date(dateRange.start).toLocaleString('en-US', { month: 'short', day: 'numeric' })} → ${new Date(dateRange.end).toLocaleString('en-US', { day: 'numeric' })}`
                    : 'Pick Date Range'}
                </button>
                {showRange && (
                  <div style={{ position: 'absolute', zIndex: 10, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, boxShadow: '0 2px 8px #e5e7eb', padding: 16, marginTop: 8 }}>
                    <label style={{ display: 'block', marginBottom: 8 }}>
                      Start:
                      <input type="date" value={dateRange.start} onChange={e => setDateRange(r => ({ ...r, start: e.target.value }))} style={{ marginLeft: 8, padding: '0.3em 0.7em', borderRadius: 6, border: '1px solid #e5e7eb' }} />
                    </label>
                    <label style={{ display: 'block', marginBottom: 8 }}>
                      End:
                      <input type="date" value={dateRange.end} onChange={e => setDateRange(r => ({ ...r, end: e.target.value }))} style={{ marginLeft: 8, padding: '0.3em 0.7em', borderRadius: 6, border: '1px solid #e5e7eb' }} />
                    </label>
                    <button onClick={() => setShowRange(false)} style={{ background: '#a259f7', color: '#fff', border: 'none', borderRadius: 6, padding: '0.4em 1em', fontWeight: 500, marginTop: 4 }}>Apply</button>
                  </div>
                )}
              </div>
              <div className="interview-table-wrapper">
                <table className="interview-table">
                  <thead>
                    <tr>
                      <th onClick={() => handleSort('id')} className="sortable">ID {sortConfig.key === 'id' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}</th>
                      <th>Candidate</th>
                      <th>Company</th>
                      <th>Language</th>
                      <th onClick={() => handleSort('date')} className="sortable">Date {sortConfig.key === 'date' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentInterviews.length === 0 ? (
                      <tr><td colSpan="7" style={{ textAlign: 'center' }}>No recent interviews found.</td></tr>
                    ) : (
                      currentInterviews.map((interview) => (
                        <tr key={interview.id}>
                          <td>{interview.id}</td>
                          <td>{interview.user?.username || 'Unknown'}</td>
                          <td>{interview.company_name}</td>
                          <td>{interview.p_language}</td>
                          <td>{new Date(interview.created_at).toLocaleDateString()}</td>
                          <td><span className={`status-badge ${(interview.questions && interview.questions.length > 0) ? 'completed' : 'pending'}`}>{(interview.questions && interview.questions.length > 0) ? 'Completed' : 'Pending'}</span></td>
                          <td><button className="view-btn" onClick={() => navigate('/dashboard', { state: { id: interview.id } })}>View</button></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="pagination-controls">
                    <button onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))} disabled={currentPage === 1}>
                      Previous
                    </button>
                    <span>Page {currentPage} of {totalPages}</span>
                    <button onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))} disabled={currentPage === totalPages}>
                      Next
                    </button>
                  </div>
                )}
              </div>
            </div>
            <div className="quick-actions-card">
              <h2>Quick Actions</h2>
              <ul className="quick-actions-list">
                <li><button onClick={() => setShowQuickSchedule(true)}>+ Schedule New Interview</button></li>
                <li><button onClick={() => navigate('/AddMasterQuestion')}>Add Question to Bank</button></li>
                <li><button onClick={() => navigate('/invite-candidate')}>Invite Candidate</button></li>
                <li><button onClick={() => navigate('/analytics')}>View Analytics</button></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
      {showConfig && (
        <div className="config-modal-overlay">
          <div className="config-modal-card">
            <h2 style={{marginTop: 0}}>Configuration</h2>
            <div className="config-modal-options">
              <label>
                <input type="checkbox" checked={blockWindowSwitch} onChange={e => setBlockWindowSwitch(e.target.checked)} />
                Block Interviewee Window Switching
              </label>
            </div>
            <div className="config-modal-actions">
              <button onClick={() => { handleSaveConfig(); navigate('/admin', { replace: true }); }} className="admin-btn">Save</button>
              <button onClick={() => { setShowConfig(false); navigate('/admin', { replace: true }); }} className="admin-btn">Cancel</button>
            </div>
          </div>
        </div>
      )}
      {showQuickSchedule && (
        <div className="config-modal-overlay">
          <div className="config-modal-card">
            <h2 style={{marginTop:0}}>Quick Schedule Interview</h2>
            <div style={{marginBottom:12, width:'100%'}}>
              <label>Company Name<br/>
                <input type="text" value={quickCompany} onChange={e => setQuickCompany(e.target.value)} style={{width:'100%',padding:8,marginTop:4}} />
              </label>
            </div>
            {/* Duration selection */}
            <div style={{marginBottom:18, width:'100%'}}>
              <label style={{fontWeight:600, color:'#15597c', fontSize:'1.08rem', marginBottom:8, display:'block'}}>Select Duration:</label>
              <div style={{display:'flex', gap:'2.2rem', alignItems:'center', marginTop:6}}>
                {durationOptions.map(opt => (
                  <label key={opt} style={{display:'flex', alignItems:'center', fontWeight:500, fontSize:'1.08rem', color:'#15597c', cursor:'pointer'}}>
                    <input
                      type="radio"
                      name="quickDuration"
                      value={opt}
                      checked={String(quickDuration) === String(opt)}
                      onChange={() => setQuickDuration(String(opt))}
                      style={{marginRight:6, accentColor:'#2563eb', width:18, height:18}}
                      className="white-radio"
                    />
                    {opt}min
                  </label>
                ))}
              </div>
            </div>
            {quickError && <div style={{color:'red',marginBottom:8}}>{quickError}</div>}
            <div style={{display:'flex',gap:12}}>
              <button
                onClick={async () => {
                  setQuickLoading(true);
                  setQuickError('');
                  try {
                    // Create interview with company name and duration
                    const res = await axios.post(`${API_URL}/interview`, {
                      user_id: 1, // or a default/test user
                      company_name: quickCompany,
                      duration: quickDuration
                    });
                    const interviewId = res.data?.id;
                    if (interviewId) {
                      setShowQuickSchedule(false);
                      setQuickCompany('');
                      setQuickDuration('');
                      navigate(`/confirm-start-interview/${interviewId}`);
                    } else {
                      setQuickError('Failed to create interview.');
                    }
                  } catch (err) {
                    setQuickError(err.response?.data?.message || err.message);
                  } finally {
                    setQuickLoading(false);
                  }
                }}
                disabled={quickLoading || !quickCompany || !quickDuration}
                className="admin-btn"
              >{quickLoading ? 'Scheduling...' : 'Confirm & Continue'}</button>
              <button onClick={() => { setShowQuickSchedule(false); setQuickCompany(''); setQuickDuration(''); }} className="admin-btn">Cancel</button>
            </div>
          </div>
        </div>
      )}
      {showGoUp && (
        <button
          onClick={handleGoUp}
          className="go-up-btn"
          title="Go to top"
        >
          ↑
        </button>
      )}
    </div>
  );
}

export default Admin;