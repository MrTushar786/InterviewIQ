import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const languages = ['Python', 'JavaScript', 'Java', 'C++', 'Go', 'Other'];

function ScheduleInterview() {
  const [form, setForm] = useState({
    email: '',
    company: '',
    language: '',
    date: '',
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      // Find user by email (simulate or require backend support)
      const userRes = await axios.get(`${API_URL}/user/by-email/${form.email}`);
      const user = userRes.data;
      if (!user?.id) throw new Error('User not found');
      const interviewRes = await axios.post(`${API_URL}/interview`, {
        user_id: user.id,
        company_name: form.company,
        p_language: form.language,
        date: form.date,
      });
      const interviewId = interviewRes.data?.id;
      if (interviewId) {
        navigate(`/confirm-start-interview/${interviewId}`);
      } else {
        setMessage({ type: 'success', text: 'Interview scheduled, but could not get interview ID.' });
        setForm({ email: '', company: '', language: '', date: '' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 480, margin: '2rem auto', background: '#fff', padding: '2rem', borderRadius: 12, boxShadow: '0 2px 8px #e5e7eb' }}>
      <h2>Schedule New Interview</h2>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <label>Email of Candidate
          <input type="email" name="email" value={form.email} onChange={handleChange} required />
        </label>
        <label>Company Name
          <input type="text" name="company" value={form.company} onChange={handleChange} required />
        </label>
        <label>Programming Language
          <select name="language" value={form.language} onChange={handleChange} required>
            <option value="">Select Language</option>
            {languages.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
        </label>
        <label>Interview Date
          <input type="date" name="date" value={form.date} onChange={handleChange} required />
        </label>
        <button type="submit" disabled={loading}>{loading ? 'Scheduling...' : 'Schedule Interview'}</button>
      </form>
      {message && <div style={{ marginTop: 16, color: message.type === 'success' ? 'green' : 'red' }}>{message.text}</div>}
    </div>
  );
}

export default ScheduleInterview; 