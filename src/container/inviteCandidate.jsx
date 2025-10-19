import { useState } from 'react';
import axios from 'axios';

function InviteCandidate() {
  const [form, setForm] = useState({
    name: '',
    email: '',
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      await axios.post(`${API_URL}/user`, {
        username: form.name,
        email: form.email,
      });
      setMessage({ type: 'success', text: 'Invitation sent successfully!' });
      setForm({ name: '', email: '' });
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 420, margin: '4rem auto', background: '#fff', padding: '3rem 2rem', borderRadius: 16, boxShadow: '0 4px 24px #e5e7eb', textAlign: 'center' }}>
      <div style={{ fontSize: '3rem', marginBottom: '1.2rem' }}>🚧</div>
      <h2 style={{ fontWeight: 700, color: '#2563eb', marginBottom: '1rem' }}>Invite Candidate</h2>
      <p style={{ fontSize: '1.18rem', color: '#374151', marginBottom: '0.5rem' }}>
        This feature is <b>coming soon</b>!<br />Stay tuned for updates.
      </p>
    </div>
  );
}

export default InviteCandidate; 