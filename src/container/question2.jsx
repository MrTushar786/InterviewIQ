import { useRef, useState, useEffect } from "react";
import "../css/question2.css";
import "../css/Alert.css";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import AceEditor from "react-ace";
import Alert from "../component/alert";
import PersistentVideo from "../component/PersistentVideo";
import { io } from "socket.io-client";

import "ace-builds/src-noconflict/theme-monokai";
import "ace-builds/src-noconflict/ext-language_tools";

const languageModes = {
  java: () => import("ace-builds/src-noconflict/mode-java"),
  python: () => import("ace-builds/src-noconflict/mode-python"),
  "c++": () => import("ace-builds/src-noconflict/mode-c_cpp"),
  javascript: () => import("ace-builds/src-noconflict/mode-javascript"),
  c: () => import("ace-builds/src-noconflict/mode-c_cpp"),
  "c#": () => import("ace-builds/src-noconflict/mode-csharp"),
  html: () => import("ace-builds/src-noconflict/mode-html"),
};

import Boston from "../component/boston";
import '../css/timerAlert.css';
import { stopMediaStream } from "../utils/mediaStream";

function QuestionDynamic() {
  const navigate = useNavigate();
  const editorRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);
  const socketRef = useRef(null);

  const [questionInputText, setQuestionInputText] = useState("");
  const [displayedQuestion, setDisplayedQuestion] = useState("");
  const [answerCode, setAnswerCode] = useState("");
  const [stdin, setStdin] = useState("");
  const [isQuestionLocked, setIsQuestionLocked] = useState(false);
  const [isAnswerPreviewMode, setIsAnswerPreviewMode] = useState(false);
  const [runResult, setRunResult] = useState("");
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [currentQuestionNumber, setCurrentQuestionNumber] = useState(2);
  const [languages, setLanguages] = useState(["java", "python", "c++"]);
  const [pistonRuntimes, setPistonRuntimes] = useState({});
  const [alert, setAlert] = useState({ message: "", type: "info", show: false });
  const [isCodingQuestion, setIsCodingQuestion] = useState(true);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [showFocusWarning, setShowFocusWarning] = useState(false);
  const [lostFocusCount, setLostFocusCount] = useState(0);
  const [transcriptionEnabled, setTranscriptionEnabled] = useState(false);

  const location = useLocation();
  const {
    name,
    email,
    selectoption,
    interviewId,
    duration,
    question1,
    answer: answer1,
    answers: initialAnswers = [],
    remainingTime: initialRemaining = 300,
    currentQuestionNumber: initialQuestionNumber = 2,
  } = location.state || {};

  const [remainingTime, setRemainingTime] = useState(initialRemaining);
  const [timeoutTriggered, setTimeoutTriggered] = useState(false);
  const [allAnswersSubmitted, setAllAnswersSubmitted] = useState(() => {
    let arr = [];
    if (question1 && answer1) arr.push({ question: question1, answer: answer1 });
    if (initialAnswers.length > 0) arr = arr.concat(initialAnswers);
    return arr.filter(
      (item, idx, arr) =>
        item.question &&
        item.answer &&
        arr.findIndex((x) => x.question === item.question && x.answer === item.answer) === idx
    );
  });

  const determineQuestionType = (questionText) => {
    const codingKeywords = [
      "code",
      "program",
      "function",
      "algorithm",
      "write a",
      "implement",
      "script",
      "class",
      "method",
      "variable",
      "loop",
      "array",
      "string",
      "return",
    ];
    const lowerCaseQuestion = questionText.toLowerCase();
    return codingKeywords.some((keyword) => lowerCaseQuestion.includes(keyword));
  };

  useEffect(() => {
    if (!name || !selectoption || !interviewId) {
      setAlert({ message: "Incomplete interview data. Redirecting to home.", type: "error", show: true });
      setTimeout(() => {
        setAlert((prev) => ({ ...prev, show: false }));
        navigate("/");
      }, 3000);
      return;
    }

    const storedLangs = JSON.parse(localStorage.getItem("languages"));
    if (storedLangs) setLanguages(storedLangs);
    else setLanguages(["java", "python", "c++"]);

    const fetchPistonRuntimes = async () => {
      try {
        const response = await axios.get("https://emkc.org/api/v2/piston/runtimes");
        const runtimes = response.data.reduce((acc, runtime) => {
          acc[runtime.language.toLowerCase()] = { language: runtime.language, version: runtime.version };
          return acc;
        }, {});
        setPistonRuntimes(runtimes);
      } catch (err) {
        console.error("Error fetching Piston runtimes:", err);
      }
    };
    fetchPistonRuntimes();

    const timer = setInterval(() => {
      setRemainingTime((prev) => {
        if (prev <= 1 && !timeoutTriggered) {
          clearInterval(timer);
          handleTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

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

    // Initialize SpeechRecognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = "en-US";

      recognitionRef.current.onresult = (event) => {
        let interimTranscript = "";
        let finalTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript + " ";
          } else {
            interimTranscript += transcript;
          }
        }
        setAnswerCode((prev) => (prev ? prev + " " : "") + finalTranscript);
      };

      recognitionRef.current.onerror = (event) => {
        console.error("Speech recognition error:", event.error);
        setAlert({ message: `Speech recognition error: ${event.error}`, type: "error", show: true });
        setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 3000);
        setIsTranscribing(false);
      };

      recognitionRef.current.onend = () => {
        setIsTranscribing(false);
      };
    } else {
      console.warn("SpeechRecognition API not supported in this browser.");
      setAlert({
        message: "Speech recognition not supported. Please type your answer.",
        type: "warning",
        show: true,
      });
      setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 3000);
    }

    // Connect to socket.io server
    socketRef.current = io("http://localhost:5000");

    // Listen for new questions from interviewer
    socketRef.current.on("new-question", (data) => {
      console.log('[Interviewee Q2] Received new-question event:', data);
      if (data && data.interviewId === interviewId) {
        console.log('[Interviewee Q2] Current displayedQuestion before update:', displayedQuestion);
        setDisplayedQuestion(data.question);
        setIsCodingQuestion(determineQuestionType(data.question));
        setIsAnswerSubmitted(false);

        if (data.isNextQuestion) {
          if (typeof data.questionNumber === 'number') {
            setCurrentQuestionNumber(data.questionNumber);
            setAlert({ message: `New Question ${data.questionNumber} received!`, type: "info", show: true });
          } else {
            setCurrentQuestionNumber(allAnswersSubmitted.length + 2);
            setAlert({ message: `New Question ${allAnswersSubmitted.length + 2} received!`, type: "info", show: true });
          }
          setAnswerCode("");
          setStdin("");
          setRunResult("");
        } else {
          console.log('[Interviewee Q2] isNextQuestion is false. Only updating question text.');
          setAlert({ message: "Question updated!", type: "info", show: true });
        }
        console.log('[Interviewee Q2] New displayedQuestion after update:', data.question);
        setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 3000);
      }
    });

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
            handleSubmitAll();
          }
        }, 1000);
      });
      socketRef.current.on('transcription-toggled', (data) => {
        if (data.interviewId === interviewId) {
          setTranscriptionEnabled(data.enabled);
        }
      });
    }

    const blockWindowSwitch = localStorage.getItem('blockWindowSwitch') === 'true';
    if (!blockWindowSwitch) return;
    const handleBlur = () => {
      setLostFocusCount(prev => {
        const newCount = prev + 1;
        // Emit lostFocusCount to interviewer
        if (socketRef.current) {
          socketRef.current.emit("interviewee-activity", {
            type: "question2",
            interviewId,
            answer: answerCode,
            question: displayedQuestion,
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

    // Check interview status on mount
    const checkInterviewStatus = async () => {
      if (!interviewId) return;
      try {
        const res = await axios.get(`http://localhost:5000/interview/${interviewId}/status`);
        if (res.data.ended) {
          await handleSubmitAll();
        }
      } catch (err) {
        // Optionally handle error
      }
    };
    checkInterviewStatus();

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
      clearInterval(timer);
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      window.removeEventListener('blur', handleBlur);
    };
  }, [name, selectoption, interviewId, timeoutTriggered, navigate, allAnswersSubmitted]);

  // Emit activity update when answer/code changes
  useEffect(() => {
    if (socketRef.current && answerCode !== undefined) {
      socketRef.current.emit("interviewee-activity", {
        type: "question2",
        interviewId,
        answer: answerCode,
        question: displayedQuestion,
        user: { name, email },
        timestamp: Date.now(),
        lostFocusCount,
      });
    }
  }, [answerCode, displayedQuestion, interviewId, name, email, lostFocusCount]);

  const startTranscribing = async () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.start();
        setIsTranscribing(true);
        setAlert({ message: "Transcription started!", type: "info", show: true });
        setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 3000);
      } catch (err) {
        console.error("Error starting transcription:", err);
        setAlert({ message: "Failed to start transcription.", type: "error", show: true });
        setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 3000);
      }
    } else {
      setAlert({
        message: "Speech recognition not supported in this browser.",
        type: "error",
        show: true,
      });
      setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 3000);
    }
  };

  const stopTranscribing = () => {
    if (recognitionRef.current && isTranscribing) {
      recognitionRef.current.stop();
      setAlert({ message: "Transcription stopped!", type: "info", show: true });
      setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 3000);
    }
  };

  const handleTimeout = async () => {
    if (timeoutTriggered) return;
    setTimeoutTriggered(true);
    setAlert({ message: "Test is ending in 4 seconds...", type: "warning", show: true });
    setTimeout(async () => {
      setAlert((prev) => ({ ...prev, show: false }));
      stopMediaStream();
      await handleSubmitAll();
    }, 4000);
  };

  const formatTime = (seconds) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  function getEditorMode() {
    const opt = selectoption?.toLowerCase()?.trim();
    return languageModes[opt] ? opt : "python";
  }

  function getPistonLanguage() {
    const opt = selectoption?.toLowerCase()?.trim();
    return pistonRuntimes[opt] || { language: "python", version: "3.10.0" };
  }

  function isExecutableLanguage() {
    const opt = selectoption?.toLowerCase()?.trim();
    return !!pistonRuntimes[opt];
  }

  const saveCurrentQuestionToDB = async () => {
    if (!displayedQuestion.trim() || !answerCode.trim()) {
      setAlert({ message: "Question and answer cannot be empty.", type: "error", show: true });
      setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 3000);
      return false;
    }
    try {
      await axios.post("http://localhost:3000/question", {
        interview_id: interviewId,
        question_text: displayedQuestion,
        answer_text: answerCode,
        score: 0,
      });
      console.log("Save successful");
      return true;
    } catch (err) {
      console.error("Save error:", err);
      setAlert({ message: "Failed to save the question.", type: "error", show: true });
      setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 3000);
      return false;
    }
  };

  const handleSave = async () => {
    if (!displayedQuestion) {
      setAlert({ message: "No question to save.", type: "warning", show: true });
      setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 3000);
      return;
    }
    if (isAnswerSubmitted) {
      setAlert({ message: "Answer already submitted for this question.", type: "warning", show: true });
      setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 3000);
      return;
    }
    console.log("handleSave called");
    const saved = await saveCurrentQuestionToDB();
    console.log("Save result:", saved);
    if (saved) {
      setIsAnswerSubmitted(true);
      setIsAnswerPreviewMode(true);
      const newAnswer = { question: displayedQuestion, answer: answerCode };
      setAllAnswersSubmitted((prev) =>
        prev.some((a) => a.question === newAnswer.question) ? prev : [...prev, newAnswer]
      );
      // Notify admin panel
      if (socketRef.current) {
        socketRef.current.emit("candidate-event", {
          type: "question-saved",
          interviewId,
          question: displayedQuestion,
          answer: answerCode,
          user: { name, email },
          timestamp: Date.now(),
        });
      }
      setAlert({ message: "Question saved successfully!", type: "success", show: true });
      setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 3000);
    }
  };

  const handleClear = async()=>{
    setAnswerCode("");
    isComplete(true);
  }

  const handleSubmitAll = async () => {
    let finalAnswers = [...allAnswersSubmitted];
    if (!isAnswerPreviewMode && displayedQuestion.trim() && answerCode.trim()) {
      const saved = await saveCurrentQuestionToDB();
      if (saved) finalAnswers.push({ question: displayedQuestion, answer: answerCode });
    }
    // Notify admin panel
    if (socketRef.current) {
      socketRef.current.emit("candidate-event", {
        type: "question-submitted",
        interviewId,
        question: displayedQuestion,
        answer: answerCode,
        user: { name, email },
        timestamp: Date.now(),
      });
    }
    stopMediaStream();
    navigate("/submission");
  };

  const runCode = async () => {
    if (!answerCode.trim()) {
      setAlert({ message: "Please write some code to run.", type: "error", show: true });
      setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 3000);
      return;
    }
    if (!isExecutableLanguage()) {
      setRunResult("⚠️ Language not supported. Supported: " + Object.keys(pistonRuntimes).join(", "));
      return;
    }
    setIsRunningCode(true);
    setRunResult("");
    const { language, version } = getPistonLanguage();
    const payload = {
      language,
      version,
      files: [{ content: answerCode }],
      stdin: stdin.trim(),
      args: [],
      compile_timeout: 10000,
      run_timeout: 5000,
    };
    try {
      const res = await axios.post("https://emkc.org/api/v2/piston/execute", payload);
      const result = res.data;
      console.log('Piston API result:', result); // Debug log
      let output = '';
      if (result.run?.stdout) output += result.run.stdout;
      if (result.run?.stderr) output += (output ? '\n' : '') + result.run.stderr;
      if (result.compile?.message) output += (output ? '\n' : '') + result.compile.message;
      output = output.trim();
      setRunResult(output || "No output or error.");
    } catch (err) {
      setRunResult("Error: " + (err?.response?.data?.message || err.message));
    } finally {
      setIsRunningCode(false);
    }
  };

  const isComplete = displayedQuestion.trim() && answerCode.trim();

  return (
    <div className="layout-wrapper">
      <div className="video" style={{ zIndex: 1, pointerEvents: "none" }}>
        <PersistentVideo />
      </div>
      <div className="sidebar">
        <div className="home-header">
          <Boston />
        </div>
        <div className="sidebar-header">
          <h1 style={{ color: "#2aaaff" }}>Q-{currentQuestionNumber}</h1>
        </div>
      </div>
      <div className="content-area">
        <div className="form-block-upper">
          <h3 style={{ color: "#2aaaff" }}>{selectoption} Interview</h3>
          <p>⏱️ Time Remaining: {formatTime(remainingTime)}</p>
        </div>
        <div className="form-block">
          <label>Q-{currentQuestionNumber}: {displayedQuestion || "Waiting for interviewer to send a question..."}</label>
        </div>
        <div className="form-block compiler">
          <div className="form-block2">
            <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              <p style={{ color: "black" }}>
                <strong>Your Answer:</strong>
              </p>
              <button
                className="btn-square bg-blue-600 text-white px-7 py-3 rounded-lg hover:bg-blue-700"
                onClick={() => setIsAnswerSubmitted(false)}
                disabled={!isAnswerSubmitted}
              >
                Edit
              </button>
            </div>
          </div>
          {isCodingQuestion ? (
            <>
              <AceEditor
                ref={editorRef}
                mode={getEditorMode()}
                theme="monokai"
                onChange={setAnswerCode}
                value={answerCode}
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
                readOnly={!displayedQuestion || isAnswerSubmitted}
              />
              <div className="submit-div">
                <div className="submit-div1">
                  <textarea
                    style={{ width: "600px", marginTop: "10px" }}
                    ref={inputRef}
                    className="compiler-input w-[300px] border border-green-600 rounded-lg p-2.5 bg-white text-blue-900"
                    value={stdin}
                    onChange={(e) => setStdin(e.target.value)}
                    placeholder="Enter your input here..."
                  />
                </div>
                <div className="submit-div1">
                  <button
                    onClick={runCode}
                    disabled={isRunningCode || !answerCode.trim() || !isExecutableLanguage()}
                    className="btn-square"
                  >
                    {isRunningCode ? "Running..." : "Run Code"}
                  </button>
                </div>
              </div>
              {runResult && (
                <div className="run-result mt-2.5 p-2.5 bg-gray-200 border border-gray-300 rounded-lg">
                  <h4 className="text-green-600 font-semibold mb-1.25">Run Result:</h4>
                  <pre className="text-blue-900 whitespace-pre-wrap">{runResult}</pre>
                </div>
              )}
            </>
          ) : (
            <>
              {transcriptionEnabled ? (
                <div className="transcription-controls mt-2.5 flex gap-2.5">
                  <button
                    onClick={startTranscribing}
                    disabled={isTranscribing}
                    className="btn-square bg-red-500 hover:bg-red-600 text-white"
                  >
                    {isTranscribing ? "Transcribing..." : "Start Transcription"}
                  </button>
                  <button
                    onClick={stopTranscribing}
                    disabled={!isTranscribing}
                    className="btn-square bg-gray-500 hover:bg-gray-600 text-white"
                  >
                    Stop Transcription
                  </button>
                </div>
              ) : (
                <div className="transcription-disabled-message" style={{color: 'red', margin: '10px 0'}}>
                  Transcription is disabled by the interviewer.
                </div>
              )}
              <textarea
                className="toggled w-full h-[400px] border border-gray-300 rounded-lg p-2.5 bg-white text-blue-900 mt-2.5"
                value={answerCode}
                onChange={(e) => setAnswerCode(e.target.value)}
                placeholder="Enter your answer here or use transcription..."
              />
            </>
          )}
        </div>
        <div className="button-wrap">
          <button onClick={handleSave} className="btn-square" disabled={!isComplete}>
            Save
          </button>
          <button onClick={handleClear} className="red btn-square" disabled={!isComplete}>
            Clear
          </button>
          <button
            onClick={handleSubmitAll}
            className="btn-square"
            disabled={!isComplete && allAnswersSubmitted.length === 0}
          >
            Submit
          </button>
        </div>
      </div>
      {/* Alerts: Use Alert for normal, custom overlay for end timer */}
      {alert.show && alert.type !== 'timer-end' && (
        <Alert
          message={alert.message}
          type={alert.type}
          onClose={() => setAlert((prev) => ({ ...prev, show: false }))}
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
      {showFocusWarning && (
        <div className="focus-warning-modal">
          <div className="focus-warning-content">
            <span role="img" aria-label="warning" style={{fontSize: '2rem', marginBottom: '0.5rem'}}>⚠️</span>
            <h3>Attention!</h3>
            <p>Please do not switch windows or tabs during the interview!</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default QuestionDynamic;