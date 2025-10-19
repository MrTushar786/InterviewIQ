import { useNavigate } from 'react-router-dom';
import '../css/submission.css';

function Submission() {
  const navigate = useNavigate();
  return (
    <div className="submission-bg">
      <div className="submission-card">
        <div className="submission-icon">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#2ecc71" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
        </div>
        <h1 className="submission-title">Thank You for Submitting!</h1>
        <p className="submission-message">
          Your submission has been received successfully.<br />We appreciate your effort.
        </p>
      </div>
    </div>
  );
}

export default Submission;