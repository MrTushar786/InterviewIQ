# InterviewIQ Frontend

This is the frontend for the InterviewIQ system. It is a modern React application that provides both candidate and interviewer/admin interfaces for conducting and managing online coding interviews, including real-time video streaming, live code collaboration, and analytics.

---

## Project Overview
InterviewIQ aims to streamline the technical interview process for both interviewers and candidates. The frontend offers:
- A secure, user-friendly interface for candidates to take coding interviews.
- A powerful admin panel for interviewers to manage questions, monitor live interviews, and review analytics.
- Real-time video and code sharing for a seamless remote interview experience.

---

## Key Features
- **Live Coding Environment:** Candidates can write, run, and submit code in a built-in code editor (Ace Editor) with syntax highlighting and autocompletion.
- **Real-Time Video Streaming:** Interviewers can view the candidate's webcam in real time using WebRTC and Socket.io signaling.
- **Admin Dashboard:** Interviewers can manage questions, schedule interviews, monitor ongoing sessions, and view analytics.
- **Focus/Tab Switch Detection:** Alerts are triggered if a candidate switches tabs/windows during the interview.
- **Live Question Management:** Interviewers can send or update questions in real time.
- **Submission & Scoring:** Candidate answers are submitted and can be scored manually or with AI assistance.
- **PDF Reports:** Downloadable interview reports for record-keeping.

---

## Folder Structure
```
Frontend/
├── admin/           # Admin (interviewer) pages and components
│   ├── auth/        # Admin login
│   ├── component/   # Admin UI components (navbar, sidebar, etc)
│   ├── css/         # Admin-specific styles
│   ├── database/    # Admin data views
│   └── pages/       # Admin dashboard, analytics, ongoing interviews, etc
├── public/          # Static assets (favicon, images)
├── server/          # Socket.io backend server (index.js)
├── src/             # Main React app source
│   ├── assets/      # Images and static assets
│   ├── component/   # Reusable UI components (Button, Card, InterviewerView, etc)
│   ├── container/   # Main page containers (dashboard, home, question pages, etc)
│   ├── css/         # CSS Modules for scoped styling
│   ├── utils/       # Utility functions (mediaStream, WebRTC helpers)
│   └── AppRouter.jsx# Main router
├── package.json     # Project dependencies and scripts
└── README.md        # This file
```

---

## Main Flows
### Admin/Interviewer Flow
- **Login** → **Dashboard** → **Schedule/Monitor Interviews** → **Send Questions** → **View Candidate Code/Video** → **End Interview** → **Analytics/Reports**

### Candidate Flow
- **Join via Link** → **Enter Details** → **Timed Coding Questions** (with live code editor and webcam) → **Submit Answers** → **Result/Feedback**

---

## Technologies Used
- **React** (Vite) – UI framework
- **Socket.io** – Real-time communication (video signaling, live updates)
- **WebRTC** – Peer-to-peer video streaming
- **Ace Editor** – Live code editor with syntax highlighting
- **Axios** – API requests
- **jsPDF** – PDF report generation
- **Chart.js** – Analytics and charts (admin)
- **CSS Modules** – Scoped, maintainable styling

---

## How Real-Time Video & Signaling Works
- **WebRTC** is used for direct peer-to-peer video streaming between candidate and interviewer.
- **Socket.io** acts as the signaling server, relaying connection offers, answers, and ICE candidates between the two peers.
- The candidate's webcam stream is captured and sent to the interviewer in real time.
- The interviewer sees the candidate's video in their dashboard, with no need for page reloads.
- All signaling events are managed in `Frontend/server/index.js` and the React components use utility functions in `src/utils/mediaStream.jsx`.

---

## Contribution Guidelines
1. Fork this repo and create a feature branch.
2. Make your changes and add tests if needed.
3. Submit a pull request with a clear description.
4. For major changes, open an issue first to discuss what you’d like to change.

---

## Setup & Install
1. Open a terminal and navigate to the `Frontend` directory:
   ```sh
   cd Frontend
   ```
2. Install dependencies:
   ```sh
   npm install
   ```

## Running the React App
Start the development server:
```sh
npm run dev
```
- The app will be available at [http://localhost:5173](http://localhost:5173) by default.

## Running the Socket.io Backend Server
The frontend relies on a Socket.io backend for real-time features (video, signaling, etc). The backend server is located in `Frontend/server/index.js`.

### Prerequisites
- Node.js (v16 or higher recommended)
- npm

### Install & Run
1. Open a new terminal and navigate to the `Frontend/server` directory:
   ```sh
   cd Frontend/server
   ```
2. Install dependencies (if any):
   ```sh
   npm install
   ```
   *(If there is no package.json, you can skip this step)*
3. Start the backend server:
   ```sh
   node index.js
   ```
   or, if using ES modules:
   ```sh
   node --experimental-modules index.js
   ```

- The backend will run on [http://localhost:5000](http://localhost:5000) by default.
- You should see a log: `=== InterviewIQ Socket.io Server STARTED ===`

## Notes
- Make sure both the frontend and backend are running for full functionality.
- The backend must be started before using real-time features (video, signaling, etc).
- If you change backend code, restart the backend server.

## Troubleshooting
- If video is not working, check both browser and backend console logs for errors.
- Ensure both candidate and interviewer are using the same interview link (with the same `interviewId`).
- If ports are in use, you may need to stop other services or change the port in the code.
