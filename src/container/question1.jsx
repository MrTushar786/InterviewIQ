import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import AceEditor from "react-ace";
import ace from "ace-builds/src-noconflict/ace"; // for basePath
import "../css/question1.css";
import Alert from "../component/alert";
import Boston from "../component/boston";
import PersistentVideo from "../component/PersistentVideo";
import { io } from "socket.io-client";
import '../css/timerAlert.css';
import { stopMediaStream } from "../utils/mediaStream";

// Ace Editor configuration
ace.config.set("basePath", "https://cdnjs.cloudflare.com/ajax/libs/ace/1.32.0/");
import "ace-builds/src-noconflict/theme-monokai";
import "ace-builds/src-noconflict/ext-language_tools";

// Dynamically load Ace Editor modes for supported languages
const languageModes = {
  java: () => import("ace-builds/src-noconflict/mode-java"),
  python: () => import("ace-builds/src-noconflict/mode-python"),
  "c++": () => import("ace-builds/src-noconflict/mode-c_cpp"),
  c: () => import("ace-builds/src-noconflict/mode-c_cpp"),
  javascript: () => import("ace-builds/src-noconflict/mode-javascript"),
  "c#": () => import("ace-builds/src-noconflict/mode-csharp"),
  html: () => import("ace-builds/src-noconflict/mode-html"),
};

function Question1() {
  // React Router navigation and location hooks
  const navigate = useNavigate();
  const location = useLocation();

  // Refs for editor and input
  const editorRef = useRef(null);
  const inputRef = useRef(null);

  // State variables
  const [question1, setQuestion1] = useState("Loading question...");
  const [questionId, setQuestionId] = useState(null);
  const [answer, setAnswer] = useState("");
  const [stdin, setStdin] = useState("");
  const [runResult, setRunResult] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [remainingTime, setRemainingTime] = useState(300);
  const [edit, setEdit] = useState(true);
  const [languages, setLanguages] = useState(["java", "python", "c++"]);
  const [pistonRuntimes, setPistonRuntimes] = useState({});
  const [alert, setAlert] = useState({ message: "", type: "info", show: false });
  const [showFocusWarning, setShowFocusWarning] = useState(false);
  const [lostFocusCount, setLostFocusCount] = useState(0);

  // Destructure state from location
  const { name, email, selectoption, interviewId, duration } = location.state || {};

  // Add socket ref
  const socketRef = useRef(null);

  // Effect: fetch languages, runtimes, question, and set timer
  useEffect(() => {
    // Load languages from localStorage if available
    const storedLangs = JSON.parse(localStorage.getItem("languages"));
    if (storedLangs) setLanguages(storedLangs);

    // Fetch supported runtimes from Piston API
    const fetchRuntimes = async () => {
      try {
        const res = await axios.get("https://emkc.org/api/v2/piston/runtimes");
        const runtimes = res.data.reduce((acc, r) => {
          acc[r.language.toLowerCase()] = { language: r.language, version: r.version };
          return acc;
        }, {});
        setPistonRuntimes(runtimes);
      } catch (err) {
        console.error("Error fetching runtimes:", err);
      }
    };

    // Fetch a random question for the selected language
    const fetchQuestion = async () => {
      try {
        const lang = selectoption?.toLowerCase() || "python";
        const res = await axios.get(`http://localhost:3000/master-question/by-language/${lang}`);
        const questions = res.data;
        if (questions.length > 0) {
          const randomIndex = Math.floor(Math.random() * questions.length);
          setQuestion1(questions[randomIndex].question_text);
          setQuestionId(questions[randomIndex].id);
        } else {
          setQuestion1("No questions found for this language.");
        }
      } catch (err) {
        setQuestion1("Failed to load question.");
        console.error(err);
      }
    };

    fetchRuntimes();
    if (selectoption) fetchQuestion();

    // Set timer based on duration (in minutes)
    const parsedDuration = parseInt(duration) || 5;
    setRemainingTime(parsedDuration * 60);

    // Preload Ace Editor mode for selected language
    const mode = getEditorMode();
    if (languageModes[mode]) languageModes[mode]();

    // Countdown timer
    const timer = setInterval(() => {
      setRemainingTime(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Connect to socket.io server
    socketRef.current = io("http://localhost:5000");

    // Check interview status on mount
    const checkInterviewStatus = async () => {
      if (!interviewId) return;
      try {
        const res = await axios.get(`http://localhost:5000/interview/${interviewId}/status`);
        if (res.data.ended) {
          await handleSubmit(true);
        }
      } catch (err) {
        // Optionally handle error
      }
    };
    checkInterviewStatus();

    // Cleanup on unmount
    return () => {
      if (socketRef.current) socketRef.current.disconnect();
      clearInterval(timer);
    };
  }, [selectoption, duration]);

  // Emit activity update when answer/code changes
  useEffect(() => {
    if (socketRef.current && answer !== undefined) {
      socketRef.current.emit("interviewee-activity", {
        type: "question1",
        interviewId,
        answer,
        question: question1,
        user: { name, email },
        timestamp: Date.now(),
        lostFocusCount,
      });
    }
  }, [answer, lostFocusCount]);

  // Format seconds as MM:SS
  const formatTime = (seconds) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  // Get Ace Editor mode for selected language
  const getEditorMode = () => {
    const lang = selectoption?.toLowerCase();
    return languageModes[lang] ? lang : "python";
  };

  // Get Piston API language/version for selected language
  const getPistonLanguage = () => {
    const lang = selectoption?.toLowerCase();
    return pistonRuntimes[lang] || { language: "python", version: "3.10.0" };
  };

  // Check if selected language is executable via Piston
  const isExecutableLanguage = () => {
    const lang = selectoption?.toLowerCase();
    return !!pistonRuntimes[lang];
  };

  // Handle timer timeout: auto-submit and redirect
  const handleTimeout = async () => {
    setAlert({ message: "Time's up! Submitting your answer and redirecting...", type: "info", show: true });
    setTimeout(() => setAlert(prev => ({ ...prev, show: false })), 3000);
    stopMediaStream();
    await handleSubmit(true);
  };

  // Handle answer submission (manual or auto)
  const handleSubmit = async (auto = false) => {
    setEdit(false);
    if (!answer.trim() && !auto) {
      setAlert({ message: "Please enter an answer before saving.", type: "error", show: true });
      setTimeout(() => setAlert(prev => ({ ...prev, show: false })), 3000);
      return;
    }

    const payload = {
      interview_id: interviewId,
      question_text: question1,
      answer_text: answer,
      master_question_id: questionId,
      score: 0,
    };

    try {
      await axios.post("http://localhost:3000/question", payload);
      stopMediaStream();
      // Notify admin panel
      if (socketRef.current) {
        socketRef.current.emit("candidate-event", {
          type: auto ? "question-submitted" : "question-saved",
          interviewId,
          question: question1,
          answer,
          user: { name, email },
          timestamp: Date.now(),
        });
      }
      if (!auto) {
        setAlert({ message: "Saved successfully!", type: "success", show: true });
        setTimeout(() => setAlert(prev => ({ ...prev, show: false })), 3000);
      } else {
        navigate("/submission");
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err.message;
      setAlert({ message: `Failed to save answer: ${msg}`, type: "error", show: true });
      setTimeout(() => setAlert(prev => ({ ...prev, show: false })), 3000);
    }
  };

  // Clear answer code
  const handleClear = () => {
    setAnswer("");
  };

  // Run code using Piston API
  const runCode = async () => {
    if (!answer.trim()) {
      setAlert({ message: "Please write some code to run.", type: "error", show: true });
      setTimeout(() => setAlert(prev => ({ ...prev, show: false })), 3000);
      return;
    }

    if (!isExecutableLanguage()) {
      setRunResult("⚠️ Language not supported. Supported: " + Object.keys(pistonRuntimes).join(", "));
      return;
    }

    setIsRunning(true);
    setRunResult("");

    const { language, version } = getPistonLanguage();
    const payload = {
      language,
      version,
      files: [{ content: answer }],
      stdin: stdin.trim(),
      args: [],
      compile_timeout: 10000,
      run_timeout: 5000,
    };

    try {
      const res = await axios.post("https://emkc.org/api/v2/piston/execute", payload);
      const result = res.data;
      const output = [result.run?.stdout, result.run?.stderr, result.compile?.message].filter(Boolean).join("\n").trim();
      setRunResult(output || "No output.");
    } catch (err) {
      setRunResult("Error: " + (err?.response?.data?.message || err.message));
    } finally {
      setIsRunning(false);
    }
  };

  // Go to next question
  const handleNextQuestion = () => {
    if (socketRef.current) {
      socketRef.current.emit("candidate-event", {
        type: "question-next",
        interviewId,
        question: question1,
        answer,
        user: { name, email },
        timestamp: Date.now(),
      });
    }
    navigate("/question2", {
      state: { name, email, selectoption, duration, question1, answer, interviewId, remainingTime, answers: [{ question: question1, answer }], currentQuestionNumber: 2 },
    });
  };

  useEffect(() => {
    const blockWindowSwitch = localStorage.getItem('blockWindowSwitch') === 'true';
    if (!blockWindowSwitch) return;
    const handleBlur = () => {
      setLostFocusCount(prev => {
        const newCount = prev + 1;
        // Emit lostFocusCount to interviewer
        if (socketRef.current) {
          socketRef.current.emit("interviewee-activity", {
            type: "question1",
            interviewId,
            answer,
            question: question1,
            user: { name, email },
            timestamp: Date.now(),
            lostFocusCount: newCount,
          });
        }
        setShowFocusWarning(true);
        setTimeout(() => setShowFocusWarning(false), 3000);
        return newCount;
      });
    };
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('blur', handleBlur);
    };
  }, [answer, question1, interviewId, name, email]);

  useEffect(() => {
    if (socketRef.current) {
      socketRef.current.on('interview-ended', async (data) => {
        if (data.interviewId !== interviewId) return;
        let countdown = 5;
        setAlert({ message: `Test is ending in ${countdown} seconds...`, type: 'timer-end', show: true });
        const interval = setInterval(() => {
          countdown--;
          if (countdown > 0) {
            setAlert({ message: `Test is ending in ${countdown} seconds...`, type: 'timer-end', show: true });
          } else {
            clearInterval(interval);
            setAlert((prev) => ({ ...prev, show: false }));
            handleSubmit(true);
        }
        }, 1000);
      });
    }
  }, [selectoption, duration, interviewId]);

  // Enable Ace Editor auto-completion and custom suggestions
  useEffect(() => {
    // Dynamically load Ace mode when language changes
    const mode = getEditorMode();
    if (languageModes[mode]) languageModes[mode]();
    if (editorRef.current) {
      const langTools = window.ace.require("ace/ext/language_tools");
      langTools.addCompleter({
        getCompletions: (editor, session, pos, prefix, callback) => {
          const wordList = ["if", "else", "for", "while", "function", "return"];
          const completions = wordList.map((word) => ({
            caption: word,
            value: word,
            meta: "keyword",
          }));
          callback(null, completions);
        },
      });
    }
  }, [selectoption]);

  // Render component
  return (
    <div className="layout-wrapper">
      {showFocusWarning && (
        <div className="focus-warning-modal">
          <div className="focus-warning-content">
            <span role="img" aria-label="warning" style={{fontSize: '2rem', marginBottom: '0.5rem'}}>⚠️</span>
            <h3>Attention!</h3>
            <p>Please do not switch windows or tabs during the interview!</p>
          </div>
        </div>
      )}
      {/* Persistent video component */}
      <div className="video"><PersistentVideo /></div>

      {/* Sidebar with branding and question number */}
      <div className="sidebar">
        <div className="home-header"><Boston /></div>
        <h1 style={{ color: "#2aaaff" }} className="text-4xl font-bold">Q-1</h1>
      </div>

      {/* Main content area */}
      <div className="content-area">
        <div className="content-area-div">
          <div className="form-block-upper">
            <div className="form-block-head3">
              <h3 style={{ color: "#2aaaff" }} className="text-xl">{selectoption} Interview</h3>
            </div>
          </div>
          {/* Timer */}
          <div className="formblock-timer">
            <p className="bg-blue-900 text-white p-2.5 rounded-lg text-sm font-medium">
              ⏱️ Time Remaining: {formatTime(remainingTime)}
            </p>
          </div>
        </div>

        {/* Question display */}
        <div className="form-block">
          <label htmlFor="question-box" className="text-lg font-semibold text-blue-900 mb-2">
            Q-1: {question1}
          </label>
        </div>

        {/* Code editor and runner */}
        <div className="form-block compiler">
          <div className="form-block2">
            <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              <p style={{ color: "black" }}>
                <strong>Your Answer:</strong>
              </p>
              <button
                className="btn-square bg-blue-600 text-white px-7 py-3 rounded-lg hover:bg-blue-700"
                onClick={() => setEdit(true)}
                disabled={edit}
              >
                Edit
              </button>
            </div>
          </div>
          <AceEditor
            ref={editorRef}
            mode={getEditorMode()}
            theme="monokai"
            onChange={setAnswer}
            value={answer}
            name="answer-box"
            setOptions={{
              enableBasicAutocompletion: true,
              enableLiveAutocompletion: true,
              enableSnippets: true,
              showLineNumbers: true,
              tabSize: 2,
              fontSize: 14,
              highlightActiveLine: true,
              highlightSelectedWord: true,
              behavioursEnabled: true,
              useWorker: false,
            }}
            style={{ width: "100%", height: "400px", backgroundColor: "black" }}
            readOnly={!edit}
          />
          <div className="submit-div">
            <div className="submit-div1">
              <textarea
                ref={inputRef}
                style={{ width: "600px", marginTop: "10px" }}
                className="compiler-input w-[300px] border border-green-600 rounded-lg p-2.5 bg-white text-blue-900"
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
                placeholder="Enter your input here..."
              />
            </div>
            <div className="submit-div1">
              <button
                onClick={runCode}
                disabled={isRunning || !answer.trim() || !isExecutableLanguage()}
                className="btn-square"
              >
                {isRunning ? "Running..." : "Run Code"}
              </button>
            </div>
          </div>
          {runResult && (
            <div className="run-result mt-2.5 p-2.5 bg-gray-200 border border-gray-300 rounded-lg">
              <h4 className="text-green-600 font-semibold mb-1.25">Run Result:</h4>
              <pre className="text-blue-900 whitespace-pre-wrap">{runResult}</pre>
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="button-wrap flex gap-4 mt-auto pt-5">
          <button
            className="btn-square bg-green-600 text-white px-7 py-3 rounded-lg hover:bg-green-700"
            onClick={() => handleSubmit(false)}
            disabled={!edit || !answer.trim()}
          >
            Save
          </button>
          <button
            className="btn-square bg-green-600 text-white px-7 py-3 rounded-lg hover:bg-green-700"
            onClick={handleClear}
            disabled={!edit || !answer.trim()}
          >
            Clear
          </button>
          <button
            className="btn-square bg-green-600 text-white px-7 py-3 rounded-lg hover:bg-green-700"
            onClick={handleNextQuestion}
            disabled={!answer.trim()}
          >
            Next
          </button>
        </div>
      </div>

      {/* Alert message */}
      {alert.show && alert.type !== 'timer-end' && (
        <Alert
          message={alert.message}
          type={alert.type}
          onClose={() => setAlert(prev => ({ ...prev, show: false }))}
        />
      )}
      {alert.show && alert.type === 'timer-end' && (
        <div className="timer-alert-overlay">
          <div className="big-red-alert-box">
            <span role="img" aria-label="warning" className="big-red-alert-emoji">⚠️</span>
            <div className="big-red-alert-title">ATTENTION!</div>
            <div className="big-red-alert-message">{alert.message}</div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Question1;
