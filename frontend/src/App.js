import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useState, useEffect } from 'react';
import '@/App.css';

import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import ResumeAnalyzer from './pages/ResumeAnalyzer';
import DiagnosisPage from './pages/DiagnosisPage';
import RoadmapPage from './pages/RoadmapPage';
import InterviewPage from './pages/InterviewPage';
import PricingPage from './pages/PricingPage';
import UpgradePage from './pages/UpgradePage';
import Layout from './components/Layout';
import { FeedbackButton } from './components/FeedbackModal';

function AppContent() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const token = localStorage.getItem('token');
    setIsAuthenticated(!!token);
  }, []);

  const showFeedback = isAuthenticated && location.pathname !== '/' && location.pathname !== '/auth';

  return (
    <div className="App">
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={<AuthPage setIsAuthenticated={setIsAuthenticated} />} />
        <Route
          path="/dashboard"
          element={isAuthenticated ? <Layout><Dashboard /></Layout> : <Navigate to="/auth" />}
        />
        <Route
          path="/resume"
          element={isAuthenticated ? <Layout><ResumeAnalyzer /></Layout> : <Navigate to="/auth" />}
        />
        <Route
          path="/diagnosis"
          element={isAuthenticated ? <Layout><DiagnosisPage /></Layout> : <Navigate to="/auth" />}
        />
        <Route
          path="/roadmap"
          element={isAuthenticated ? <Layout><RoadmapPage /></Layout> : <Navigate to="/auth" />}
        />
        <Route
          path="/interview"
          element={isAuthenticated ? <Layout><InterviewPage /></Layout> : <Navigate to="/auth" />}
        />
        <Route
          path="/upgrade"
          element={isAuthenticated ? <Layout><UpgradePage /></Layout> : <Navigate to="/auth" />}
        />
        <Route path="/pricing" element={<PricingPage />} />
      </Routes>
      {showFeedback && <FeedbackButton />}
      <Toaster position="top-center" richColors />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
