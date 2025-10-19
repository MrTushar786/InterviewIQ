const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const axios = require('axios');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(bodyParser.json());

app.post('/api/ollama', async (req, res) => {
  const { prompt, model = "mistral" } = req.body;
  try {
    const response = await axios.post('http://127.0.0.1:11434/api/generate', {
      model,
      prompt,
      stream: false,
    });

    res.json({ response: response.data.response });
  } catch (err) {
    console.error("Ollama error:", err.response?.data || err.message);
    res.status(500).send("Failed to generate response from Ollama");
  }
});

app.listen(PORT, () => {
  console.log(`✅ Proxy server running at http://localhost:${PORT}`);
});
