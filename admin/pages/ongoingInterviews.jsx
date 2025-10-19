import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import AdminNavbar from '../component/navbar';
import Sidebar from '../component/Sidebar';
import '../css/admin.css';

function OngoingInterviews() {
  const [interviewIds, setInterviewIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const socket = io('http://localhost:5000');
    socket.emit('request-all-active-interviews');
    socket.on('all-active-interviews-response', (data) => {
      setInterviewIds(data.interviewIds || []);
      setLoading(false);
    });
    return () => socket.disconnect();
  }, []);

  return (
    <div className="admin-layout">
      <Sidebar />
      <div className="main-content">
        <AdminNavbar />
        <div className="dashboard-container">
          <h1>Ongoing Interviews</h1>
          {loading ? (
            <div className="loading">Loading ongoing interviews...</div>
          ) : interviewIds.length === 0 ? (
            <div className="loading">No ongoing interviews at the moment.</div>
          ) : (
            <ul className="ongoing-interview-list">
              {interviewIds.map((id) => (
                <li key={id} className="ongoing-interview-item">
                  <button className="admin-btn" onClick={() => navigate('/interviewer', { state: { interviewId: id } })}>
                    Interview ID: {id}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default OngoingInterviews; 