// InterviewerView.jsx
import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import AceEditor from "react-ace";
import "ace-builds/src-noconflict/theme-monokai";
import "ace-builds/src-noconflict/ext-language_tools";
import "../css/InterviewerView.css"; // Import the new CSS file
import { useNavigate, useLocation } from 'react-router-dom';
import PersistentVideo from "./PersistentVideo";
import axios from 'axios';
import Alert from "./alert";

const languageModes = {
  java: () => import("ace-builds/src-noconflict/mode-java"),
  python: () => import("ace-builds/src-noconflict/mode-python"),
  "c++": () => import("ace-builds/src-noconflict/mode-c_cpp"),
  c: () => import("ace-builds/src-noconflict/mode-c_cpp"),
  javascript: () => import("ace-builds/src-noconflict/mode-javascript"),
  "c#": () => import("ace-builds/src-noconflict/mode-csharp"),
  html: () => import("ace-builds/src-noconflict/mode-html"),
};

const InterviewerView = () => {
  const [activity, setActivity] = useState(null);
  const [newQuestion, setNewQuestion] = useState("");
  const [interviewId, setInterviewId] = useState(null);
  const [editorMode, setEditorMode] = useState("python");
  const [statusMessage, setStatusMessage] = useState("Connecting to interview...");
  const [sentQuestions, setSentQuestions] = useState([]);
  const [currentQuestionNumber, setCurrentQuestionNumber] = useState(2);
  const socketRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [endStatus, setEndStatus] = useState(null);
  const [transcriptionOn, setTranscriptionOn] = useState(false);
  const [candidateEvent, setCandidateEvent] = useState(null);

  useEffect(() => {
    const isLoggedIn = localStorage.getItem('adminLoggedIn') === 'true';
    if (!isLoggedIn) {
      navigate('/login');
    }
  }, [navigate]);

  useEffect(() => {
    socketRef.current = io("http://localhost:5000");
    // If interviewId is provided via navigation state, use it
    const navInterviewId = location.state?.interviewId;
    if (navInterviewId) {
      setInterviewId(navInterviewId);
      setStatusMessage(`Connected to Interview ID: ${navInterviewId}`);
    } else {
      socketRef.current.emit('request-active-interview');
    }

    socketRef.current.on('active-interview-response', (data) => {
      if (data.interviewId) {
        setInterviewId(data.interviewId);
        setStatusMessage(`Connected to Interview ID: ${data.interviewId}`);
      } else {
        setStatusMessage(data.message || "No active interviews found. Waiting for an interviewee to start...");
      }
    });

    socketRef.current.on("activity-update", (data) => {
      if (interviewId === null || data.interviewId === interviewId) {
        setInterviewId(data.interviewId);
        setActivity(data);
        setStatusMessage(`Connected to Interview ID: ${data.interviewId}`);
        const lang = data?.selectoption?.toLowerCase() || "python";
        if (languageModes[lang]) languageModes[lang]().then(() => setEditorMode(lang));
        if (data.status === 'Completed') {
          setTimeout(() => {
            setActivity(null);
            setInterviewId(null);
            setSentQuestions([]);
            setStatusMessage('Connecting to interview...');
            if (socketRef.current) {
              socketRef.current.disconnect();
              socketRef.current = io("http://localhost:5000");
            }
          }, 1000);
        }
      }
    });

    socketRef.current.on('transcription-toggled', (data) => {
      if (data.interviewId === interviewId) {
        setTranscriptionOn(data.enabled);
      }
    });

    socketRef.current.on('candidate-event-update', (data) => {
      setCandidateEvent({
        type: data.type,
        question: data.question,
        answer: data.answer,
        user: data.user,
        timestamp: data.timestamp,
      });
      setTimeout(() => setCandidateEvent(null), 5000);
    });

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [interviewId, location.state]);

  const handleSendQuestion = (isNextQuestion = false) => {
    if (newQuestion.trim() && interviewId) {
      const questionData = {
        interviewId,
        question: newQuestion,
        timestamp: Date.now(),
        isNextQuestion,
        questionNumber: currentQuestionNumber,
      };
      socketRef.current.emit("send-question", questionData);
      setSentQuestions(prev => [...prev, questionData]);
      setNewQuestion("");
      if (isNextQuestion) {
        setCurrentQuestionNumber(prev => prev + 1);
      }
    }
  };

  const handleEndInterview = async () => {
    if (!interviewId) return;
    try {
      // Emit socket event for real-time end
      if (socketRef.current) {
        socketRef.current.emit('end-interview', { interviewId });
      }
      // Also call the API for backend status
      const res = await axios.post(`http://localhost:5000/interview/${interviewId}/end`);
      if (res.data.success) {
        setEndStatus('Interview ended successfully.');
      } else {
        setEndStatus('Failed to end interview.');
      }
    } catch (err) {
      setEndStatus('Error ending interview.');
    }
  };

  const handleToggleTranscription = () => {
    if (!interviewId) return;
    socketRef.current.emit('toggle-transcription', { interviewId, enabled: !transcriptionOn });
  };

  return (
    <div className="interviewer-view-container">
      {/* Candidate event notification */}
      {candidateEvent && (
        <Alert
          message={`Candidate ${candidateEvent.user?.name || ''} (${candidateEvent.user?.email || ''}) ${
            candidateEvent.type === 'question-saved' ? 'saved a question' :
            candidateEvent.type === 'question-next' ? 'moved to the next question' :
            candidateEvent.type === 'question-submitted' ? 'submitted the test' : candidateEvent.type
          }${candidateEvent.question ? `: "${candidateEvent.question}"` : ''}`}
          type="info"
        />
      )}
      <h2>Interviewer Real-Time View</h2>
      <div className="interviewer-content-wrapper">
        <div className="left-column">
          <div className={`status-section ${interviewId ? 'connected' : 'not-connected'}`}>
            <b className="status-text">Status:</b> <span className={`status-message-${interviewId ? 'connected' : 'not-connected'}`}>{statusMessage}</span>
          </div>
          <div className="question-input-section">
            <textarea
              rows={3}
              className="question-textarea"
              value={newQuestion}
              onChange={e => setNewQuestion(e.target.value)}
              placeholder={interviewId ? `Type a new question for Question ${currentQuestionNumber}...` : "Waiting for an active interview to send questions."}
              disabled={!interviewId}
            />
            <div className="question-buttons">
              <button 
                onClick={() => handleSendQuestion(false)} 
                disabled={!interviewId || !newQuestion.trim()}
                className="question-button update-button"
                onMouseEnter={e => e.currentTarget.style.backgroundColor = '#0f345c'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = '#14487e'}
              >
                Update Current Question
              </button>
              <button 
                onClick={() => handleSendQuestion(true)} 
                disabled={!interviewId || !newQuestion.trim()}
                className="question-button next-question-button"
                onMouseEnter={e => e.currentTarget.style.backgroundColor = '#218838'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = '#28a745'}
              >
                Send as Next Question
              </button>
              <button
                onClick={handleEndInterview}
                disabled={!interviewId}
                className="question-button end-interview-button"
                style={{ backgroundColor: '#dc3545', color: 'white', marginLeft: '10px' }}
              >
                End Interview
              </button>
            </div>
            {endStatus && (
              <div style={{ color: endStatus.includes('success') ? 'green' : 'red', marginTop: '10px' }}>{endStatus}</div>
            )}
          </div>
          {sentQuestions.length > 0 && (
            <div className="questions-sent-section">
              <h3 className="questions-sent-section h3">Questions Sent:</h3>
              <ul className="questions-sent-list">
                {sentQuestions.map((q, idx) => (
                  <li key={idx} className="questions-sent-item">
                    <p>
                      <b className="questions-sent-item b">{new Date(q.timestamp).toLocaleTimeString()}:</b> {q.question} {q.isNextQuestion ? '(Next Q)' : ''}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="right-column">
          {interviewId && (!activity || activity.status !== 'Completed') && (
            <div style={{marginBottom: '1.5rem'}}>
              <PersistentVideo />
            </div>
          )}
          {/* Transcription Toggle Switch */}
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1rem' }}>
            <label style={{ marginRight: '0.75rem', fontWeight: 500 }}>Transcription:</label>
            <div
              onClick={handleToggleTranscription}
              style={{
                width: '48px', height: '28px', borderRadius: '14px', background: transcriptionOn ? '#2aaaff' : '#ccc', cursor: 'pointer', position: 'relative', transition: 'background 0.2s',
                display: 'flex', alignItems: 'center',
              }}
            >
              <div
                style={{
                  width: '24px', height: '24px', borderRadius: '50%', background: '#fff', position: 'absolute', top: '2px', left: transcriptionOn ? '22px' : '2px', transition: 'left 0.2s', boxShadow: '0 1px 4px rgba(0,0,0,0.15)'
                }}
              />
            </div>
            <span style={{ marginLeft: '0.75rem', color: transcriptionOn ? '#2aaaff' : '#888', fontWeight: 500 }}>
              {transcriptionOn ? 'On' : 'Off'}
            </span>
          </div>
          <div className="compiler-view-section">
            <h3 className="compiler-view-section h3">Live Interviewee Compiler View</h3>
            {activity ? (
              <>
                <div className="activity-info">
                  <b>Type:</b> {activity.type} | <b>Interviewee:</b> {activity.user?.name} ({activity.user?.email})
                </div>
                <div className="activity-info">
                  <b>Question:</b> {activity.question}
                </div>
                <div className="activity-info">
                  <b>Tab Switches:</b> {activity.lostFocusCount !== undefined ? activity.lostFocusCount : 0}
                </div>
                <AceEditor
                  mode={editorMode}
                  theme="monokai"
                  value={activity.answer || ""}
                  name="interviewee-compiler-view"
                  readOnly={true}
                  width="100%"
                  height="100%"
                  setOptions={{
                    enableBasicAutocompletion: true,
                    enableLiveAutocompletion: true,
                    enableSnippets: true,
                    showLineNumbers: true,
                    tabSize: 2,
                    fontSize: 14,
                  }}
                  className="ace-editor-container"
                />
                {activity.stdin && (
                  <div className="stdin-output-section">
                    <b>Input (stdin):</b>
                    <pre>{activity.stdin}</pre>
                  </div>
                )}
                {activity.runResult && (
                  <div className="run-result-section">
                    <b>Run Result:</b>
                    <pre>{activity.runResult}</pre>
                  </div>
                )}
                <div className="timestamp">
                  <b>Timestamp:</b> {new Date(activity.timestamp).toLocaleString()}
                </div>
              </>
            ) : (
              <div className="no-activity-message">{statusMessage}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InterviewerView; 