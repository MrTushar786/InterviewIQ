import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import '../css/addMasterQuestion.css';
import Boston from '../component/boston';

// Main component for managing master questions
const AddMasterQuestion = () => {
    const navigate = useNavigate();
    useEffect(() => {
        const isLoggedIn = localStorage.getItem('adminLoggedIn') === 'true';
        if (!isLoggedIn) {
            navigate('/login');
        }
    }, [navigate]);
    // State variables
    const [questions, setQuestions] = useState([]); // All questions
    const [filtered, setFiltered] = useState([]); // Filtered questions by language
    const [formData, setFormData] = useState({ language: '', question_text: '' }); // Form input
    const [status, setStatus] = useState(''); // Status message
    const [editId, setEditId] = useState(null); // ID of question being edited
    const [languages, setLanguages] = useState([]); // List of unique languages
    const [newLanguage, setNewLanguage] = useState(''); // New language input
    const [lastEditedId, setLastEditedId] = useState(null);
    const formRef = useRef(null);
    const listRef = useRef(null);
    // Add a ref map for question items
    const questionRefs = useRef({});

    // Fetch questions and languages from backend
    const fetchData = async () => {
        try {
            console.log('Fetching data from http://localhost:3000/master-question...');
            const questionsRes = await axios.get('http://localhost:3000/master-question', { timeout: 5000 });
            console.log('Questions response:', questionsRes.data);
            const data = Array.isArray(questionsRes.data) ? questionsRes.data : [];
            setQuestions(data);

            // Derive unique languages from questiona
            const uniqueLanguages = [...new Set(data.map(q => q.language))];
            setLanguages(uniqueLanguages);

            // Filter questions if a language is selected
            if (formData.language) {
                setFiltered(data.filter(q => q.language === formData.language));
            } else {
                setFiltered(data);
            }
        } catch (err) {
            console.error('Error fetching data from database:', err.message, err.response?.data);
            setStatus(`❌ Failed to fetch data: ${err.message || 'Network error'}`);
            setTimeout(() => setStatus(''), 3000);
        }
    };

    // Fetch data on component mount
    useEffect(() => {
        fetchData();
        // eslint-disable-next-line
    }, []);

    // Handle form input changes
    const handleChange = (e) => {
        const { name, value } = e.target;
        const updated = { ...formData, [name]: value };
        setFormData(updated);

        // Filter questions when language changes
        if (name === 'language') {
            const filteredQs = value
                ? questions.filter(q => q.language === value)
                : questions;
            setFiltered(filteredQs);
        }
    };

    // Handle add/update question form submit
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.language.trim() || !formData.question_text.trim()) {
            setStatus('❌ Language and question text are required.');
            setTimeout(() => setStatus(''), 3000);
            return;
        }

        try {
            let response;
            if (editId) {
                // Update existing question
                response = await axios.put(
                    `http://localhost:3000/master-question/${editId}`,
                    {
                        language: formData.language.trim(),
                        question_text: formData.question_text.trim()
                    },
                    { timeout: 5000 }
                );
                if (response.status === 200) {
                    setStatus('✅ Question updated in database!');
                    setEditId(null);
                    setLastEditedId(null); // Clear last edited ID after update
                    setTimeout(() => {
                        if (lastEditedId && questionRefs.current && questionRefs.current[lastEditedId]) {
                            questionRefs.current[lastEditedId].scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                    }, 100);
                } else {
                    throw new Error(`Unexpected status: ${response.status}`);
                }
            } else {
                // Add new question
                response = await axios.post(
                    'http://localhost:3000/master-question',
                    {
                        language: formData.language.trim(),
                        question_text: formData.question_text.trim()
                    },
                    { timeout: 5000 }
                );
                if (response.status === 201) {
                    setStatus('✅ Question added to database!');
                } else {
                    throw new Error(`Unexpected status: ${response.status}`);
                }
            }
            setFormData(prev => ({ ...prev, question_text: '' }));
            await fetchData();
        } catch (err) {
            console.error('Save failed:', err.message, err.response?.data);
            const errorMsg = err.response?.status === 404
                ? 'Resource not found. Check the question ID or endpoint.'
                : err.response?.data?.message || err.message || 'Unknown error';
            setStatus(`❌ Save failed: ${errorMsg}`);
            setTimeout(() => setStatus(''), 3000);
        }
    };

    // Handle delete question
    const handleDelete = async (id) => {
        try {
            await axios.delete(`http://localhost:3000/master-question/${id}`, { timeout: 5000 });
            await fetchData();
            setStatus('✅ Question deleted from database!');
            setTimeout(() => setStatus(''), 3000);
        } catch (err) {
            console.error('Delete failed:', err.message);
            setStatus(`❌ Delete failed: ${err.message || 'Network error'}`);
            setTimeout(() => setStatus(''), 3000);
        }
    };

    // Handle edit question (populate form)
    const handleEdit = (q) => {
        setFormData({ language: q.language, question_text: q.question_text });
        setEditId(q.id);
        setLastEditedId(q.id);
        setTimeout(() => {
            if (formRef.current) {
                formRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 100);
    };

    // Handle add new language
    const handleAddLanguage = async (e) => {
        e.preventDefault();
        if (!newLanguage.trim() || languages.includes(newLanguage.toLowerCase().trim())) {
            setStatus('❌ Language already exists or field is empty');
            setTimeout(() => setStatus(''), 3000);
            return;
        }
        // Add a sample question to create new language
        try {
            await axios.post(
                'http://localhost:3000/master-question',
                {
                    language: newLanguage.toLowerCase().trim(),
                    question_text: `Sample question for ${newLanguage}`
                },
                { timeout: 5000 }
            );
            await fetchData();
            setNewLanguage('');
            setStatus('✅ Language added via sample question!');
            setTimeout(() => setStatus(''), 3000);
        } catch (err) {
            console.error('Failed to add language:', err.message);
            setStatus(`❌ Failed to add language: ${err.message || 'Network error'}`);
            setTimeout(() => setStatus(''), 3000);
        }
    };

    // Handle delete language (delete all questions with this language)
    const handleDeleteLanguage = async (language) => {
        try {
            const res = await axios.delete(
                `http://localhost:3000/master-question/by-language/${encodeURIComponent(language)}`,
                { timeout: 5000 }
            );
            await fetchData();
            if (res.data.success) {
                setStatus(`✅ Deleted ${res.data.deletedCount} questions for language '${language}'.`);
            } else {
                setStatus(`❌ Failed to delete language: ${res.data.error || 'Unknown error'}`);
            }
            setTimeout(() => setStatus(''), 3000);
            if (formData.language === language) {
                setFormData({ ...formData, language: '' });
                setFiltered(questions);
            }
        } catch (err) {
            console.error('Failed to delete language:', err.message);
            setStatus(`❌ Failed to delete language: ${err.message || 'Network error'}`);
            setTimeout(() => setStatus(''), 3000);
        }
    };

    return (
        <div className="mmq-page">
            <div className="mmq-container">
                {/* Header */}
                <div className="home-header">
                    <Boston />
                </div>
                <h2>📘 Manage Master Questions</h2>

                {/* Language management section */}
                <div className="mmq-language-management">
                    <h3>🛠 Manage Languages</h3>
                    <form onSubmit={handleAddLanguage} className="mmq-form-group">
                        <input
                            type="text"
                            className="mmq-input"
                            placeholder="Enter new language"
                            value={newLanguage}
                            onChange={(e) => setNewLanguage(e.target.value)}
                        />
                        <button className="mmq-button" type="submit">
                            Add Language
                        </button>
                    </form>
                    <div className="mmq-language-list">
                        <h4>Available Languages: ({languages.length})</h4>
                        {languages.length === 0 ? (
                            <p>No languages found.</p>
                        ) : (
                            <ul>
                                {languages.map((lang) => (
                                    <li key={lang}>
                                        {lang}
                                        <button
                                            className="mmq-button"
                                            onClick={() => handleDeleteLanguage(lang)}
                                        >
                                            🗑 Delete
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <p>Total Questions: {questions.length}</p>
                    </div>
                </div>

                {/* Add/Edit question form */}
                <form ref={formRef} onSubmit={handleSubmit} className="mmq-form-group">
                    <select
                        className="mmq-select"
                        name="language"
                        value={formData.language}
                        onChange={handleChange}
                        required
                    >
                        <option value="">-- Select Language --</option>
                        {languages.map((lang) => (
                            <option key={lang} value={lang}>
                                {lang.charAt(0).toUpperCase() + lang.slice(1)}
                            </option>
                        ))}
                    </select>
                    <textarea
                        className="mmq-textarea"
                        name="question_text"
                        placeholder="Enter question"
                        value={formData.question_text}
                        onChange={handleChange}
                        required
                    />
                    <button className="mmq-button" type="submit">
                        {editId ? 'Update Question' : 'Add Question'}
                    </button>
                </form>

                {/* Status message */}
                {status && (
                    <p className={`mmq-status ${status.includes('❌') ? 'error' : 'success'}`}>
                        {status}
                    </p>
                )}

                {/* List of questions */}
                <div ref={listRef} className="mmq-question-list">
                    <h3>
                        📄 Questions for {formData.language || 'All Languages'}
                    </h3>
                    {filtered.length === 0 ? (
                        <p>No questions found.</p>
                    ) : (
                        <ul>
                            {filtered.map((q) => (
                                <li key={q.id} ref={el => questionRefs.current[q.id] = el}>
                                    <div className="mmq-btn-group">
                                        <strong>{q.language}:</strong> {q.question_text}
                                    </div>
                                    <div className="mmq-btn-group">
                                        <button
                                            className="mmq-button"
                                            onClick={() => handleEdit(q)}
                                        >
                                            ✏ Edit
                                        </button>
                                        <button
                                            className="mmq-button"
                                            onClick={() => handleDelete(q.id)}
                                        >
                                            🗑 Delete
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AddMasterQuestion;