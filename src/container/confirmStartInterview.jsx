import { useParams } from 'react-router-dom';
import { useState } from 'react';

function ConfirmStartInterview() {
  const { interviewId } = useParams();
  const [copied, setCopied] = useState('');
  // Candidate (interviewee) link
  const candidateLink = `${window.location.origin}/?interviewId=${interviewId}`;
  // Interviewer link
  const interviewerLink = `${window.location.origin}/interviewer?interviewId=${interviewId}`;

  const handleCopy = (type) => {
    const link = type === 'candidate' ? candidateLink : interviewerLink;
    navigator.clipboard.writeText(link);
    setCopied(type);
    setTimeout(() => setCopied(''), 2000);
  };

  return (
    <div style={{ maxWidth: 420, margin: '3rem auto', background: '#fff', padding: '2.5rem 2rem', borderRadius: 16, boxShadow: '0 2px 16px #e5e7eb', textAlign: 'center' }}>
      <h2 style={{marginBottom: 12}}>Interview Scheduled!</h2>
      <p style={{marginBottom: 18}}>Share the appropriate link below:</p>
      <div style={{ margin: '1.5rem 0', wordBreak: 'break-all', background: '#f3f4f6', padding: 12, borderRadius: 8, fontSize: 15, marginBottom: 8 }}>
        <b>Candidate Link:</b>
        <div style={{marginTop: 6, marginBottom: 10}}>{candidateLink}</div>
        <button onClick={() => handleCopy('candidate')} style={{ marginRight: 12, padding: '0.5em 1.2em', borderRadius: 6, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 500, cursor: 'pointer' }}>{copied === 'candidate' ? 'Copied!' : 'Copy for Candidate'}</button>
      </div>
      <div style={{ margin: '1.5rem 0', wordBreak: 'break-all', background: '#f3f4f6', padding: 12, borderRadius: 8, fontSize: 15 }}>
        <b>Interviewer Link:</b>
        <div style={{marginTop: 6, marginBottom: 10}}>{interviewerLink}</div>
        <button onClick={() => handleCopy('interviewer')} style={{ padding: '0.5em 1.2em', borderRadius: 6, border: 'none', background: '#10b981', color: '#fff', fontWeight: 500, cursor: 'pointer' }}>{copied === 'interviewer' ? 'Copied!' : 'Copy for Interviewer'}</button>
      </div>
    </div>
  );
}

export default ConfirmStartInterview; 