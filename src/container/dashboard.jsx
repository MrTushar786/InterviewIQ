import { useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import '../css/dashboard.css';
import axios from 'axios';
import { GoogleGenerativeAI } from "@google/generative-ai";
import Alert from '../component/alert';
import Boston from '../component/boston';
import autoTable from 'jspdf-autotable';
import { useRef } from 'react';

/**
 * Dashboard component displays interview summary, candidate info,
 * AI/manual scoring, and allows downloading reports.
 */
function Dashboard() {
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = location.state || {};
  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState({ message: "", type: "info", show: false });
  const [showAIScoring, setShowAIScoring] = useState(false);
  const [aiScores, setAIScores] = useState([]);
  const [aiScoringLoading, setAiScoringLoading] = useState(false);
  const GEMINI_API_KEY = "AIzaSyC28GOhtdqhCg5aPV7dOWo0ORJqtna7GgU";
  const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

  useEffect(() => {
    const isLoggedIn = localStorage.getItem('adminLoggedIn') === 'true';
    if (!isLoggedIn) {
      navigate('/login');
    }
  }, [navigate]);

  useEffect(() => {
    console.log('Dashboard interview id:', id);
    if (id && !isNaN(Number(id))) {
      setLoading(true);
      axios.get(`http://localhost:3000/interview/${id}`)
        .then(res => {
          console.log('Fetched interview data:', res.data);
          setInterview(res.data);
        })
        .catch(err => {
          console.error('Error fetching interview:', err);
          setAlert({ message: 'Failed to load interview details', type: 'error', show: true });
        })
        .finally(() => setLoading(false));
    } else {
      setAlert({ message: 'Invalid interview ID', type: 'error', show: true });
      setLoading(false);
      console.error('Invalid interview ID:', id);
    }
  }, [id]);

  const answers = interview?.questions || [];
  // Debug: log answers to check question text
  console.log('Answers:', answers);
  const [inputs, setInputs] = useState([]);

  /**
   * Handle manual score submission for a question.
   */
  const handleSetScore = async (index) => {
    const inputScore = inputs[index]?.toString().trim();
    const answer = answers[index];

    if (!inputScore) {
      setAlert({ message: "Please enter a score before submitting.", type: "error", show: true });
      setTimeout(() => setAlert(prev => ({ ...prev, show: false })), 3000);
      return;
    }

    const parsedScore = parseInt(inputScore);
    if (!isNaN(parsedScore) && parsedScore >= 0 && parsedScore <= 50) {
      if (!answer.id) {
        setAlert({ message: `Cannot update score for Q${index + 1}: missing ID`, type: "error", show: true });
        setTimeout(() => setAlert(prev => ({ ...prev, show: false })), 3000);
        return;
      }

      try {
        await axios.put(`http://localhost:3000/question/${answer.id}`, { score: parsedScore });
        const updatedAnswers = [...answers];
        updatedAnswers[index] = { ...answer, score: parsedScore };
        setInterview(prev => ({ ...prev, questions: updatedAnswers }));
        setAlert({ message: `Score updated successfully for Q${index + 1}!`, type: "success", show: true });
        setTimeout(() => setAlert(prev => ({ ...prev, show: false })), 3000);
      } catch (err) {
        console.error(`Error updating score for Q${index + 1}:`, err);
        setAlert({ message: `Failed to update score for Q${index + 1}`, type: "error", show: true });
        setTimeout(() => setAlert(prev => ({ ...prev, show: false })), 3000);
      }
    } else {
      setAlert({ message: `Invalid score (0–50) for Q${index + 1}`, type: "error", show: true });
      setTimeout(() => setAlert(prev => ({ ...prev, show: false })), 3000);
    }
  };

  /**
   * Download report as PDF or JSON.
   */
  const handleDownload = async (format = 'pdf') => {
    if (format === 'pdf') {
      // Generate PDF report
      const pdf = new jsPDF('p', 'mm', 'a4');
      pdf.setFillColor(0, 48, 87);
      pdf.rect(0, 0, 210, 20, 'F');
      pdf.setFontSize(16);
      pdf.setTextColor('#FFFFFF');
      pdf.text("Boston Scientific - Interview Report", 10, 13);

      pdf.setFontSize(12);
      pdf.setTextColor('#000000');
      // Add only selected candidate/interview details
      let detailsArr = [
        `Name: ${interview?.name || ''}`,
        `Language: ${interview?.p_language || ''}`,
        `Duration: ${interview?.duration || ''}`,
        `Company: ${interview?.company_name || ''}`,
        `Email: ${interview?.email || ''}`,
        `Date: ${interview?.created_at ? new Date(interview.created_at).toLocaleDateString() : ''}`
      ];
      let y = 30;
      detailsArr.forEach(line => {
        pdf.text(line, 10, y);
        y += 8; // More vertical space between lines
      });
      y += 4; // Extra space before table
      pdf.autoTable({
        startY: y,
        head: [['Question', 'Answer', 'Manual Score']],
        body: answers.map((item, i) => [
          `Q${i + 1}: ${item.question_text || item.question || '[No question text provided]'} `,
          item.answer_text || item.answer || '[No answer provided]',
          item.score !== null && item.score !== undefined ? item.score : 'Not set'
        ]),
        theme: 'grid',
        styles: { cellPadding: 2, fontSize: 11, overflow: 'linebreak', font: 'helvetica' },
        columnStyles: { 1: { cellWidth: 'auto' } }
      });
      y = pdf.lastAutoTable.finalY + 10;
      const currentDate = new Date().toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      pdf.setFontSize(10);
      pdf.text(`Report generated on: ${currentDate}`, 10, y);

      pdf.save('InterviewReport.pdf');
    } else if (format === 'json') {
      // Download as JSON
      const data = {
        name: interview?.name,
        branch: interview?.branch,
        duration: interview?.duration,
        email: interview?.email,
        answers: answers.map((a, i) => ({
          question: `Q${i + 1}: ${a.question_text || a.question || '[No question text provided]'}`,
          answer: a.answer_text || a.answer || '[No answer provided]',
          aiScore: a.aiScore,
          manualScore: a.score
        }))
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'InterviewReport.json';
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  // Gemini AI scoring logic
  const handleAIScoring = async () => {
    if (!answers.length) return;
    setShowAIScoring(true);
    setAiScoringLoading(true);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const aiScoresArr = await Promise.all(
      answers.map(async (ans, idx) => {
        try {
          const prompt = `Score the following code answer (0-50):\nQuestion: ${ans.question_text || ans.question}\nAnswer: ${ans.answer_text || ans.answer}`;
          const result = await model.generateContent(prompt);
          const response = await result.response;
          const text = await response.text();
          const score = parseInt(text.match(/\d+/)?.[0] || '0');
          return { idx, score: isNaN(score) ? 'N/A' : score, text };
        } catch (err) {
          // Check for model overload or 503 error
          const isOverload = err?.message?.includes('503') || err?.message?.toLowerCase().includes('overload') || err?.message?.toLowerCase().includes('busy');
          return {
            idx,
            score: isOverload ? 'Service Busy' : 'N/A',
            text: isOverload ? 'AI service is busy, please try again later.' : 'AI error',
          };
        }
      })
    );
    setAIScores(aiScoresArr);
    setAiScoringLoading(false);
  };

  return (
    <>
      {/* Header */}
      <div className="home-header">
        <Boston />
      </div>
      <div className="dashboard-container">
        <div className="dashboard-content">
          {/* Responses Section */}
          <div className="responses-card">
            <h2 className="section-title">Test Responses</h2>
            {loading ? (
              <div>Loading interview details...</div>
            ) : alert.show ? (
              <div style={{ color: 'red' }}>{alert.message}</div>
            ) : interview ? (
              answers.length > 0 ? (
                <ul>
                  {answers.map((qa, idx) => (
                    <li key={idx}>
                      <span className="question-label">Q{idx + 1}: {qa.question_text || qa.question || '[No question text provided]'}</span>
                      <pre className="answer-label" style={{
                        margin: 0,
                        fontFamily: 'inherit',
                        background: '#f5f7fa',
                        borderRadius: '8px',
                        padding: '0.7rem 1rem',
                        fontSize: '1rem',
                        color: '#555',
                        whiteSpace: 'pre-wrap',
                        maxHeight: '120px',
                        overflow: 'auto',
                        border: '1px solid #e1e8ed',
                        boxShadow: '0 1px 3px rgba(44,62,80,0.04)',
                      }}>{qa.answer_text || qa.answer || '[No answer provided]'}</pre>
                      {showAIScoring && aiScores[idx] && (
                        <div style={{marginTop:'0.5rem', background:'#f0f4fa', borderRadius:'6px', padding:'0.5rem 1rem', color:'#2c3e50', fontWeight:500}}>
                          {/* Show busy error as alert, not in raw output */}
                          {aiScores[idx].text === 'AI service is busy, please try again later.' ? (
                            <div style={{
                              background: '#ffe0e0',
                              color: '#c0392b',
                              border: '1px solid #e74c3c',
                              borderRadius: '5px',
                              padding: '0.5rem 1rem',
                              marginBottom: '0.5rem',
                              fontWeight: 600,
                            }}>
                              AI service is busy, please try again later.
                            </div>
                          ) : null}
                          <span style={{color:'#6c47ff', fontWeight:700}}>AI Score:</span> {aiScores[idx].score}
                          {/* Only show raw output if not the busy error */}
                          {aiScores[idx].text !== 'AI service is busy, please try again later.' && (
                            <pre
                              className="ai-raw-pre"
                              style={{
                                fontSize: '0.95em',
                                color: '#888',
                                marginTop: '0.2rem',
                                background: '#f5f7fa',
                                border: '1px solid #e1e8ed',
                                borderRadius: '6px',
                                boxShadow: '0 1px 3px rgba(44,62,80,0.04)',
                                padding: '0.5rem 0.8rem',
                                margin: 0,
                                whiteSpace: 'pre-wrap',
                                fontFamily: 'inherit',
                                maxHeight: '220px',
                                minHeight: '100px',
                                overflow: 'auto',
                              }}
                            >Raw: {aiScores[idx].text.replace(/\*\*/g, '')}</pre>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="no-responses">No responses available.</p>
              )
            ) : (
              <p className="no-responses">No interview data found.</p>
            )}
          </div>
          {/* Candidate Info and Manual Scoring */}
          <div className="info-card">
            <div className="candidate-info">
              <h2 className="section-title">Candidate Info</h2>
              {loading ? (
                <div>Loading interview details...</div>
              ) : alert.show ? (
                <div style={{ color: 'red' }}>{alert.message}</div>
              ) : interview ? (
                <>
                  <p className="info-item"><strong>Name:</strong> {interview.name || '[Not provided]'}</p>
                  <p className="info-item"><strong>Language:</strong> {interview.p_language || '[Not provided]'}</p>
                  <p className="info-item"><strong>Duration:</strong> {interview.duration ? `${interview.duration} min` : '[Not provided]'}</p>
                  <p className="info-item"><strong>Company:</strong> {interview.company_name || '[Not provided]'}</p>
                  <p className="info-item"><strong>Email:</strong> {interview.email || '[Not provided]'}</p>
                  <p className="info-item"><strong>Date:</strong> {interview.created_at ? new Date(interview.created_at).toLocaleDateString() : '[Not provided]'}</p>
                </>
              ) : (
                <div>No interview data found.</div>
              )}
            </div>
            <div className="scores-section">
              <h2 className="section-title">Performance Scores</h2>
              {answers.map((item, index) => (
                <div key={index} className="score-item">
                  <h3 className="score-header">Q{index + 1} Score</h3>
                  <div className="score-input-group">
                    <input
                      type="number"
                      value={inputs[index]}
                      onChange={(e) => {
                        const newInputs = [...inputs];
                        newInputs[index] = e.target.value;
                        setInputs(newInputs);
                      }}
                      placeholder="Enter score"
                      min="0"
                      max="50"
                      className="score-input"
                    />
                    <button onClick={() => handleSetScore(index)} className="score-button">Give</button>
                  </div>
                  <p className="manual-score">
                    Manual Score: {item.score ?? 'Not set'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
        {/* Download Buttons */}
        <div className="download-buttons">
          <button onClick={() => handleDownload('pdf')} className="download-pdf">Download PDF</button>
          <button onClick={() => handleDownload('json')} className="download-json">Download JSON</button>
          <button onClick={handleAIScoring} className="download-pdf" style={{background:'#6c47ff'}} disabled={aiScoringLoading}>
            {aiScoringLoading ? (
              <span style={{display:'inline-flex',alignItems:'center',gap:'0.5rem'}}>
                <svg width="18" height="18" viewBox="0 0 50 50" style={{verticalAlign:'middle'}}><circle cx="25" cy="25" r="20" fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="31.4 31.4" strokeLinecap="round"><animateTransform attributeName="transform" type="rotate" repeatCount="indefinite" dur="0.8s" from="0 25 25" to="360 25 25"/></circle></svg>
                Loading AI Scoring...
              </span>
            ) : 'Show AI Scoring'}
          </button>
        </div>
      </div>
      {/* Alert Message */}
      {alert.show && (
        <Alert
          message={alert.message}
          type={alert.type}
          onClose={() => setAlert(prev => ({ ...prev, show: false }))}
        />
      )}
    </>
  );
}

export default Dashboard;
