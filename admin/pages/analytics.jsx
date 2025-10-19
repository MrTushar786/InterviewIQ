import { useEffect, useState } from 'react';
import Sidebar from '../component/Sidebar';
import AdminNavbar from '../component/navbar';
import axios from 'axios';
import '../css/admin.css';
import { Bar, Line, Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  PointElement,
  LineElement,
  ArcElement
} from 'chart.js';
import { io } from 'socket.io-client';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  PointElement,
  LineElement,
  ArcElement
);

function Analytics() {
  const [stats, setStats] = useState({
    totalInterviews: 0,
    activeInterviews: 0,
    totalCandidates: 0,
    averageScore: 0,
    successRate: null,
    activeQuestions: 0,
  });
  const [activeInterviewCount, setActiveInterviewCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [interviews, setInterviews] = useState([]);
  const [questions, setQuestions] = useState([]);
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

  // Compute chart data from real interviews and questions
  const getInterviewsPerMonth = () => {
    // Group interviews by month (e.g., '2024-06')
    const counts = {};
    interviews.forEach((iv) => {
      if (!iv.created_at) return;
      const date = new Date(iv.created_at);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      counts[key] = (counts[key] || 0) + 1;
    });
    const sortedKeys = Object.keys(counts).sort();
    return {
      labels: sortedKeys,
      datasets: [
        {
          label: 'Interviews',
          data: sortedKeys.map((k) => counts[k]),
          backgroundColor: '#2563eb',
        },
      ],
    };
  };

  const getSuccessRateTrend = () => {
    // Group by month, compute % completed
    const monthStats = {};
    interviews.forEach((iv) => {
      if (!iv.created_at) return;
      const date = new Date(iv.created_at);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (!monthStats[key]) monthStats[key] = { total: 0, completed: 0 };
      monthStats[key].total++;
      if (iv.questions && iv.questions.length > 0) monthStats[key].completed++;
    });
    const sortedKeys = Object.keys(monthStats).sort();
    return {
      labels: sortedKeys,
      datasets: [
        {
          label: 'Success Rate (%)',
          data: sortedKeys.map((k) =>
            monthStats[k].total > 0 ? Math.round((monthStats[k].completed / monthStats[k].total) * 100) : 0
          ),
          borderColor: '#10b981',
          backgroundColor: 'rgba(16,185,129,0.1)',
          fill: true,
          tension: 0.4,
        },
      ],
    };
  };

  // New: Daily success rate calculation
  const getSuccessRatePerDay = () => {
    const dayStats = {};
    interviews.forEach((iv) => {
      if (!iv.created_at) return;
      const date = new Date(iv.created_at);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      if (!dayStats[key]) dayStats[key] = { total: 0, completed: 0 };
      dayStats[key].total++;
      if (iv.questions && iv.questions.length > 0) dayStats[key].completed++;
    });
    const sortedKeys = Object.keys(dayStats).sort();
    return {
      labels: sortedKeys,
      datasets: [
        {
          label: 'Success Rate (%)',
          data: sortedKeys.map((k) =>
            dayStats[k].total > 0 ? Math.round((dayStats[k].completed / dayStats[k].total) * 100) : 0
          ),
          borderColor: '#f59e42',
          backgroundColor: 'rgba(245,158,66,0.1)',
          fill: true,
          tension: 0.4,
        },
      ],
    };
  };

  const getQuestionsByLanguage = () => {
    const counts = {};
    questions.forEach((q) => {
      const lang = q.language || 'Unknown';
      counts[lang] = (counts[lang] || 0) + 1;
    });
    const sortedLangs = Object.keys(counts).sort();
    const colors = [
      '#2563eb', '#f59e42', '#10b981', '#f43f5e', '#a78bfa', '#fbbf24', '#6366f1', '#14b8a6', '#eab308', '#f472b6'
    ];
    return {
      labels: sortedLangs,
      datasets: [
        {
          label: 'Questions',
          data: sortedLangs.map((l) => counts[l]),
          backgroundColor: colors.slice(0, sortedLangs.length),
        },
      ],
    };
  };

  useEffect(() => {
    const fetchStatsAndData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [statsRes, interviewsRes, questionsRes] = await Promise.all([
          axios.get(`${API_URL}/interview/stats`),
          axios.get(`${API_URL}/interview/all`),
          axios.get(`${API_URL}/master-question`),
        ]);
        setStats(statsRes.data);
        setInterviews(interviewsRes.data);
        setQuestions(questionsRes.data);
      } catch (err) {
        setError('Failed to load analytics data.');
      } finally {
        setLoading(false);
      }
    };
    fetchStatsAndData();
    // Socket.IO logic for active interviews
    const socket = io('http://localhost:5000');
    socket.emit('request-all-active-interviews');
    socket.on('all-active-interviews-response', (data) => {
      setActiveInterviewCount((data.interviewIds || []).length);
    });
    return () => socket.disconnect();
  }, [API_URL]);

  return (
    <div className="admin-layout">
      <Sidebar />
      <div className="main-content">
        <AdminNavbar />
        <div className="dashboard-container">
          <div className="dashboard-header">
            <h1>Analytics</h1>
            <p>Overview of interview and candidate statistics.</p>
          </div>
          {loading ? (
            <div className="loading">Loading analytics...</div>
          ) : error ? (
            <div className="error">{error}</div>
          ) : (
            <>
              <div className="summary-cards">
                <div className="summary-card">
                  <h4>Total Interviews</h4>
                  <div className="summary-value">{stats.totalInterviews}</div>
                  <div className="summary-desc">All time</div>
                </div>
                <div className="summary-card">
                  <h4>Active Interviews</h4>
                  <div className="summary-value">{activeInterviewCount}</div>
                  <div className="summary-desc">Currently ongoing</div>
                </div>
                <div className="summary-card">
                  <h4>Total Candidates</h4>
                  <div className="summary-value">{stats.totalCandidates}</div>
                  <div className="summary-desc">All time</div>
                </div>
                <div className="summary-card">
                  <h4>Average Score</h4>
                  <div className="summary-value">{stats.averageScore ? stats.averageScore.toFixed(2) : 'N/A'}</div>
                  <div className="summary-desc">Across all interviews</div>
                </div>
              </div>
              <div style={{marginTop:'2.5rem', display:'grid', gridTemplateColumns:'1fr 1fr', gap:'2.5rem 2.5rem', justifyContent:'center'}}>
                <div style={{background:'#fff', borderRadius:'12px', boxShadow:'0 2px 8px rgba(0,0,0,0.04)', padding:'2rem', maxWidth:'600px', height:'400px', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center'}}>
                  <h2 style={{marginBottom:'1rem', fontSize:'1.25rem'}}>Interviews per Month</h2>
                  <div style={{width:'100%', height:'300px'}}>
                    <Bar data={getInterviewsPerMonth()} options={{responsive:true, plugins:{legend:{display:false}}}} />
                  </div>
                </div>
                <div style={{background:'#fff', borderRadius:'12px', boxShadow:'0 2px 8px rgba(0,0,0,0.04)', padding:'2rem', maxWidth:'600px', height:'400px', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center'}}>
                  <h2 style={{marginBottom:'1rem', fontSize:'1.25rem'}}>Success Rate Trend (Monthly)</h2>
                  <div style={{width:'100%', height:'300px'}}>
                    <Line data={getSuccessRateTrend()} options={{responsive:true, plugins:{legend:{display:false}}}} />
                  </div>
                </div>
                <div style={{background:'#fff', borderRadius:'12px', boxShadow:'0 2px 8px rgba(0,0,0,0.04)', padding:'2rem', maxWidth:'600px', height:'400px', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center'}}>
                  <h2 style={{marginBottom:'1rem', fontSize:'1.25rem'}}>Success Rate Trend (Daily)</h2>
                  <div style={{width:'100%', height:'300px'}}>
                    <Line data={getSuccessRatePerDay()} options={{responsive:true, plugins:{legend:{display:false}}}} />
                  </div>
                </div>
                <div style={{background:'#fff', borderRadius:'12px', boxShadow:'0 2px 8px rgba(0,0,0,0.04)', padding:'2rem', maxWidth:'600px', height:'400px', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center'}}>
                  <h2 style={{marginBottom:'1rem', fontSize:'1.25rem'}}>Questions by Language</h2>
                  <div style={{width:'320px', height:'320px'}}>
                    <Pie data={getQuestionsByLanguage()} options={{responsive:true, plugins:{legend:{position:'right'}}}} />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Analytics; 