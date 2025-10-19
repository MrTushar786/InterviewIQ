// server/index.js
import express from 'express';
import cors from 'cors';
import scoreRouter from './api/score.js'; // ✅ Make sure path is correct

const app = express();
const http = await import('http');
const server = http.createServer(app);

// Socket.io setup
import { Server } from 'socket.io';
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const activeInterviews = new Map(); // interviewId -> intervieweeSocketId
const interviewStatus = new Map(); // interviewId -> { ended: boolean }

app.use(cors());
app.use(express.json());

// REST API endpoint to end an interview
app.post('/interview/:id/end', (req, res) => {
  const interviewId = req.params.id;
  interviewStatus.set(interviewId, { ended: true });
  const socketId = activeInterviews.get(interviewId);
  if (socketId) {
    io.to(socketId).emit('interview-ended', { interviewId });
  }
  res.json({ success: true, interviewId });
});

// REST API endpoint to get interview status
app.get('/interview/:id/status', (req, res) => {
  const interviewId = req.params.id;
  const status = interviewStatus.get(interviewId) || { ended: false };
  res.json(status);
});

// Add REST API endpoint for active interview count
app.get('/api/active-interviews', (req, res) => {
  const count = activeInterviews.size;
  res.json({ count });
});

// ✅ Mount route correctly
app.use('/api/score', scoreRouter);
// Add interview endpoints for admin dashboard
app.use('/interview', scoreRouter);

// Socket.io events
io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  // Interviewee activity update (question 1 & 2)
  socket.on('interviewee-activity', (data) => {
    console.log('Received interviewee-activity:', data.interviewId);
    activeInterviews.set(data.interviewId, socket.id); // Register interviewee's socket for their interviewId
    // Broadcast to interviewer(s)
    socket.broadcast.emit('activity-update', data);
  });

  // Listen for candidate events (save, next, submit)
  socket.on('candidate-event', (data) => {
    console.log('Received candidate-event:', data.type, data.interviewId);
    io.emit('candidate-event-update', data); // Broadcast to all interviewer/admin clients
  });

  // Interviewer requests active interview ID
  socket.on('request-active-interview', () => {
    if (activeInterviews.size > 0) {
      const firstActiveId = activeInterviews.keys().next().value;
      socket.emit('active-interview-response', { interviewId: firstActiveId });
    } else {
      socket.emit('active-interview-response', { interviewId: null, message: 'No active interviews found.' });
    }
  });

  // Interviewer sends new question (question 2)
  socket.on('send-question', (data) => {
    console.log('Received send-question:', data.interviewId, data.question);
    io.emit('new-question', data); // Emit to all, client-side will filter by interviewId
  });

  // New: Admin requests all active interview IDs
  socket.on('request-all-active-interviews', () => {
    const allActive = Array.from(activeInterviews.keys());
    socket.emit('all-active-interviews-response', { interviewIds: allActive });
  });

  // End interview event from interviewer
  socket.on('end-interview', (data) => {
    const { interviewId } = data;
    if (activeInterviews.has(interviewId)) {
      const socketId = activeInterviews.get(interviewId);
      activeInterviews.delete(interviewId);
      if (socketId) {
        io.to(socketId).emit('interview-ended', { interviewId });
      }
      console.log(`Interview ${interviewId} ended by interviewer.`);
    }
  });

  // Transcription toggle event from interviewer
  socket.on('toggle-transcription', (data) => {
    const { interviewId, enabled } = data;
    io.emit('transcription-toggled', { interviewId, enabled });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    // Remove disconnected interviewee from active interviews
    for (let [interviewId, sockId] of activeInterviews.entries()) {
      if (sockId === socket.id) {
        activeInterviews.delete(interviewId);
        console.log(`Interview ${interviewId} ended due to interviewee disconnect.`);
        break;
      }
    }
  });
});

const PORT = 5000;
server.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});