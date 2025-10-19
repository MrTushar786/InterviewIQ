import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import '../css/quize.css';

function Quize() {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [option, setOption] = useState(-1);
  const [optionClasses, setOptionClasses] = useState(["", "", "", ""]);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [showFocusWarning, setShowFocusWarning] = useState(false);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null); // placeholder for signaling

  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then((stream) => {
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      })
      .catch((err) => {
        console.error("Failed to access media devices", err);
      });
  }, []);

  useEffect(() => {
    const blockWindowSwitch = localStorage.getItem('blockWindowSwitch') === 'true';
    if (!blockWindowSwitch) return;
    let lostFocusCount = 0;
    const handleBlur = () => {
      lostFocusCount++;
      setShowFocusWarning(true);
      // Optionally: send notification to interviewer/admin here
      setTimeout(() => setShowFocusWarning(false), 3000);
    };
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  const data = [ /* your quiz data remains unchanged */ 
    {
      question: "What does CPU stand for?",
      option1: "Central Process Unit",
      option2: "Central Processing Unit",
      option3: "Computer Processing Unit",
      option4: "Control Process Unit",
      correct: "Central Processing Unit"
    },
    {
      question: "Which language is used to style web pages?",
      option1: "HTML",
      option2: "JQuery",
      option3: "CSS",
      option4: "XML",
      correct: "CSS"
    },
    {
      question: "Which one is a version control system?",
      option1: "Git",
      option2: "Node.js",
      option3: "Docker",
      option4: "Linux",
      correct: "Git"
    },
    {
      question: "What does RAM stand for?",
      option1: "Random Access Memory",
      option2: "Read Access Memory",
      option3: "Rapid Access Memory",
      option4: "Run Access Memory",
      correct: "Random Access Memory"
    },
    {
      question: "Which of the following is a NoSQL database?",
      option1: "MySQL",
      option2: "MongoDB",
      option3: "PostgreSQL",
      option4: "Oracle",
      correct: "MongoDB"
    },
    {
      question: "What does HTTP stand for?",
      option1: "HyperText Transfer Protocol",
      option2: "HyperText Transmission Protocol",
      option3: "HighText Transfer Protocol",
      option4: "Hyper Transmission Text Protocol",
      correct: "HyperText Transfer Protocol"
    },
    {
      question: "Which data structure uses FIFO (First In First Out)?",
      option1: "Stack",
      option2: "Queue",
      option3: "Linked List",
      option4: "Tree",
      correct: "Queue"
    },
    {
      question: "Which operator is used for assignment in most programming languages?",
      option1: "=",
      option2: "==",
      option3: "!=",
      option4: ":=",
      correct: "="
    },
    {
      question: "Which of these is a compiled language?",
      option1: "JavaScript",
      option2: "Python",
      option3: "Java",
      option4: "PHP",
      correct: "Java"
    },
    {
      question: "What is an example of an operating system?",
      option1: "Linux",
      option2: "HTML",
      option3: "GitHub",
      option4: "MySQL",
      correct: "Linux"
    }
  ];

  const arr = ["option1", "option2", "option3", "option4"];

  const prev = () => {
    if (index > 0) {
      setIndex(index - 1);
      setOption(-1);
      setOptionClasses(["", "", "", ""]);
      setSubmitted(false);
    }
  };

  const next = () => {
    if (option !== -1 && data[index][arr[option]] === data[index].correct) {
      setScore(prev => prev + 1);
    }

    const nextIndex = index + 1;
    if (nextIndex < data.length) {
      setIndex(nextIndex);
      setOption(-1);
      setOptionClasses(["", "", "", ""]);
      setSubmitted(false);
    } else {
      navigate("/result", { state: { score } });
    }
  };

  const sub = () => {
    navigate("/result", { state: { score } });
  };

  const clear = () => {
    setOption(-1);
    setOptionClasses(["", "", "", ""]);
    setSubmitted(false);
  };

  const check = (selectedIndex) => {
    if (submitted) return;
    setOption(selectedIndex);
    const isCorrect = data[index][arr[selectedIndex]] === data[index].correct;
    const newClasses = ["", "", "", ""];
    newClasses[selectedIndex] = isCorrect ? "green" : "red";
    setOptionClasses(newClasses);
    setSubmitted(true);
  };

  return (
    <div>
      {showFocusWarning && (
        <div style={{background: '#e74c3c', color: '#fff', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', textAlign: 'center', zIndex: 1000}}>
          Please do not switch windows or tabs during the interview!
        </div>
      )}
      <div className="video-call" style={{ marginBottom: "20px" }}>
        <video
          ref={localVideoRef}
          autoPlay
          muted
          playsInline
          style={{ width: "200px", marginRight: 10, transform: 'scaleX(-1)' }}
        />
        {/* <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          style={{ width: "200px" }}
        /> */}
      </div>

      <div className="quize-cont">
        <h1>Quiz Game</h1>
        <p>Q-{index + 1}: {data[index].question}</p>

        <div className="quize-cont-option">
          {arr.map((optKey, i) => (
            <button
              key={i}
              className={optionClasses[i]}
              onClick={() => check(i)}
              disabled={submitted}
            >
              {data[index][optKey]}
            </button>
          ))}
        </div>

        <div className="quize-cont-sub">
          <button className='prev' disabled={index === 0} onClick={prev}>Previous</button>
          <button className='sub' onClick={sub}>Submit</button>
          <button className='next' disabled={option === -1} onClick={next}>Next</button>
          <button className='clear' disabled={option === -1} onClick={clear}>Clear</button>
        </div>
      </div>
    </div>
  );
}

export default Quize;
