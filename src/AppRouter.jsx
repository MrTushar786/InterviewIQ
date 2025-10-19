import { BrowserRouter, Route, Routes, Navigate, useLocation } from 'react-router-dom';
import Home from './container/home';
import Quize from './container/quize';
import Result from './container/result';
import Dashboard from './container/dashboard';
import Question1 from './container/question1';
import Question2 from './container/question2';
import AddMasterQuestion from './container/addMasterQuestion';
import Login from '../admin/auth/login';
import Admin from '../admin/pages/admin';
import InterviewerView from './component/InterviewerView';
import Submission from './container/submission';
import OngoingInterviews from '../admin/pages/ongoingInterviews';
import Analytics from '../admin/pages/analytics.jsx';
import QuestionsPage from '../admin/pages/AddMasterQuestion.jsx';
import { lazy } from 'react';
import ScheduleInterview from './container/scheduleInterview';
import InviteCandidate from './container/inviteCandidate';
import ConfirmStartInterview from './container/confirmStartInterview';
import { useEffect } from 'react';

function ProtectedAdminRoute({ children }) {
  const isLoggedIn = localStorage.getItem('adminLoggedIn') === 'true';
  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function ProtectedCandidateHome({ children }) {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const interviewId = params.get('interviewId');
  if (!interviewId) {
    return <Navigate to="/admin" replace />;
  }
  return children;
}

function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ProtectedCandidateHome><Home /></ProtectedCandidateHome>} />
        <Route path="/quize" element={<Quize />} />
        <Route path="/result" element={<Result />} />
        <Route path="/question1" element={<Question1 defaultDuration={10} />} />
        <Route path="/question2" element={<Question2 />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/AddMasterQuestion" element={<QuestionsPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<ProtectedAdminRoute><Admin /></ProtectedAdminRoute>} />
        <Route path="/interviewer" element={<InterviewerView />} />
        <Route path="/submission" element={<Submission />} />
        <Route path="/ongoing-interviews" element={<OngoingInterviews />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/schedule-interview" element={<ScheduleInterview />} />
        <Route path="/confirm-start-interview/:interviewId" element={<ConfirmStartInterview />} />
        <Route path="/invite-candidate" element={<InviteCandidate />} />
      </Routes>
    </BrowserRouter>
  );
}

export default AppRouter;
