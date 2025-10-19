import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import '../css/home.css';
import axios from 'axios';
import Boston from '../component/boston';
import { useSearchParams } from 'react-router-dom';

function Home() {
  const [searchParams] = useSearchParams();
  const interviewIdFromLink = searchParams.get('interviewId');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [email, setEmail] = useState('');
  const [selectoption, setSelectoption] = useState('');
  const [duration, setDuration] = useState('');
  const [error, setError] = useState('');
  const [languages, setLanguages] = useState([]);
  const durations = ['30min', '60min', '90min', '120min'];
  const navigate = useNavigate();
  const [companyFromLink, setCompanyFromLink] = useState('');

  const [validity, setValidity] = useState({
    name: null,
    contact: null,
    email: null,
    language: null,
    duration: null,
  });

  useEffect(() => {
    const fetchLanguages = async () => {
      try {
        console.log('Fetching languages from http://localhost:3000/master-question/languages...');
        const response = await axios.get('http://localhost:3000/master-question/languages', { timeout: 5000 });
        console.log('Languages response:', response.data);
        const fetchedLanguages = Array.isArray(response.data) ? response.data : response.data.languages;
        if (!Array.isArray(fetchedLanguages)) {
          throw new Error('Expected an array of languages');
        }
        // Explicitly handle empty response
        if (fetchedLanguages.length === 0) {
          console.warn('No languages returned from backend. Using fallback.');
          const storedLangs = JSON.parse(localStorage.getItem('languages') || '[]');
          const defaultLanguages = storedLangs.length > 0 ? storedLangs : ['java', 'python', 'c++'];
          setLanguages(defaultLanguages);
          localStorage.setItem('languages', JSON.stringify(defaultLanguages));
          setError('❌ No languages found in database. Using default languages.');
          setTimeout(() => setError(''), 3000);
        } else {
          setLanguages(fetchedLanguages);
          localStorage.setItem('languages', JSON.stringify(fetchedLanguages));
        }
      } catch (err) {
        console.error('Error fetching languages:', {
          message: err.message,
          status: err.response?.status,
          data: err.response?.data,
        });
        const errorMsg = err.response?.status === 404
          ? 'Languages endpoint not found. Check backend configuration.'
          : err.response?.data?.message || err.message || 'Network error';
        setError(`❌ Failed to load languages: ${errorMsg}`);
        setTimeout(() => setError(''), 3000);
        const storedLangs = JSON.parse(localStorage.getItem('languages') || '[]');
        const defaultLanguages = storedLangs.length > 0 ? storedLangs : ['java', 'python', 'c++'];
        setLanguages(defaultLanguages);
        if (storedLangs.length === 0) {
          localStorage.setItem('languages', JSON.stringify(defaultLanguages));
        }
      }
    };

    fetchLanguages();
    // If interviewId is present in the URL, fetch interview details and pre-fill company name and duration
    if (interviewIdFromLink) {
      axios.get(`http://localhost:3000/interview/${interviewIdFromLink}`)
        .then(res => {
          setCompanyFromLink(res.data.company_name || '');
          if (res.data.duration) setDuration(String(res.data.duration));
        });
    }
  }, []);

  useEffect(() => {
    const nameValid = name.trim().length >= 6;
    const contactValid = /^[0-9]{10}$/.test(contact.trim());
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    const languageValid = selectoption !== '';
    const durationValid = duration !== '';
    setValidity({
      name: name ? nameValid : null,
      contact: contact ? contactValid : null,
      email: email ? emailValid : null,
      language: selectoption ? languageValid : null,
      duration: duration ? durationValid : null,
    });
  }, [name, contact, email, selectoption, duration]);

  const startQuiz = async () => {
    if (!name.trim()) return setError('❌ Name is required.');
    if (name.trim().length < 6) return setError('❌ Name must be at least 6 characters long.');
    if (!contact.trim()) return setError('❌ Contact number is required.');
    if (!/^[0-9]{10}$/.test(contact)) return setError('❌ Contact must be a valid 10-digit number.');
    if (!email.trim()) return setError('❌ Email is required.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('❌ Please enter a valid email address.');
    if (!selectoption) return setError('❌ Please select a programming language.');
    if (!duration) return setError('❌ Please select a duration.');

    setError('');

    try {
      const userRes = await axios.post('http://localhost:3000/user', {
        username: name.trim(),
        email: email.trim(),
        contact: contact.trim(),
      }, { timeout: 5000 });
      const userId = userRes.data.id;

      let interviewId = interviewIdFromLink;
      if (!interviewIdFromLink) {
        // Only create a new interview if not coming from a link
        const interviewRes = await axios.post('http://localhost:3000/interview', {
          company_name: 'Boston Scientific',
          duration,
          p_language: selectoption,
          user_id: userId,
        }, { timeout: 5000 });
        interviewId = interviewRes.data.id;
      } else {
        // If coming from a link, update the interview to set the user_id, p_language, and duration
        await axios.put(`http://localhost:3000/interview/${interviewId}`, {
          user_id: userId,
          p_language: selectoption,
          duration: parseInt(duration, 10)
        });
      }

      navigate('/question1', {
        state: {
          name,
          email,
          contact,
          selectoption,
          duration,
          interviewId,
          userId,
        },
      });
      setError('✅ Interview started successfully!');
      setTimeout(() => setError(''), 3000);
    } catch (err) {
      console.error('Error starting interview:', err.response?.data || err.message);
      const errorMsg = err.response?.status === 404
        ? 'User or interview endpoint not found. Check backend configuration.'
        : err.response?.data?.message || err.message || 'Network error';
      setError(`❌ Server error: ${errorMsg}`);
      setTimeout(() => setError(''), 3000);
    }
  };

  const inputClass = (field) =>
    validity[field] === null
      ? 'name'
      : validity[field]
      ? 'name input-valid'
      : 'name input-error';

  const selectClass = (field) =>
    validity[field] === null
      ? 'select'
      : validity[field]
      ? 'select input-valid'
      : 'select input-error';

  return (
    <>
      <div className="home-header">
        <Boston />
      </div>
      <div className="container">
        <h1>Smart Interview System</h1>
        {interviewIdFromLink && (
          <div style={{background:'#e0f2fe',padding:'1em',borderRadius:8,marginBottom:16,textAlign:'center',color:'#0369a1',fontWeight:500}}>
            You have been invited to join an interview for <b>{companyFromLink || 'this company'}</b>. Please fill in your details to begin.
          </div>
        )}
        <div className="component">
          <div className="entry">
            <div className="entry-name">
              <p>Enter Name:</p>
              <input
                type="text"
                className={inputClass('name')}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
              />
            </div>
            <div className="entry-name">
              <p>Enter Contact:</p>
              <input
                type="text"
                className={inputClass('contact')}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="Enter your Contact"
              />
            </div>
            <div className="entry-name">
              <p>Enter Email:</p>
              <input
                type="email"
                className={inputClass('email')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your Email"
              />
            </div>
            <div className="entry-medium">
              <p>Select Medium:</p>
              <select
                id="options"
                value={selectoption}
                className={selectClass('language')}
                onChange={(e) => setSelectoption(e.target.value)}
              >
                <option value="">--Select Option--</option>
                {languages.length > 0 ? (
                  languages.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang.charAt(0).toUpperCase() + lang.slice(1)}
                    </option>
                  ))
                ) : (
                  <option disabled value="">No languages available</option>
                )}
              </select>
            </div>
          </div>

          {/* Duration selection removed. Duration is set automatically from admin if interviewId is present. */}
        </div>

        <button onClick={startQuiz} className="btn-int">
          Start Interview
        </button>

        <div className="error-wrapper">
          {error && (
            <p className={`error-para ${error.includes('❌') ? 'error' : 'success'}`}>
              {error}
            </p>
          )}
        </div>
      </div>
    </>
  );
}

export default Home;