// server/api/score.js
import express from 'express';
import axios from 'axios';

const router = express.Router();

const OPENROUTER_API_KEY = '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'; // Use valid key

router.post('/', async (req, res) => {
  const { question, answer } = req.body;

  const prompt = `Score the following code answer:
Question: ${question}
Answer: ${answer}`;

  try {
    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: 'mistralai/mistral-7b-instruct',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 100,
        temperature: 0,
      },
      {
        headers: {
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'HTTP-Referer': 'http://localhost:5173',
          'Content-Type': 'application/json',
        },
      }
    );

    const reply = response.data.choices[0].message.content;
    res.json({ score: reply });
  } catch (err) {
    console.error('AI API error:', err.response?.data || err.message);
    res.status(500).json({ error: 'Scoring failed' });
  }
});

// GET /stats
router.get('/stats', (req, res) => {
  res.json({
    totalInterviews: 42,
    activeInterviews: 3,
    totalCandidates: 25,
    averageScore: 78.5
  });
});

// GET /recent
router.get('/recent', (req, res) => {
  res.json([
    {
      id: 1,
      user: { username: 'alice' },
      company_name: 'Acme Corp',
      p_language: 'JavaScript',
      created_at: new Date().toISOString(),
      duration: 30
    },
    {
      id: 2,
      user: { username: 'bob' },
      company_name: 'Beta Inc',
      p_language: 'Python',
      created_at: new Date(Date.now() - 86400000).toISOString(),
      duration: null
    }
  ]);
});

export default router;
