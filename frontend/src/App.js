import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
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
import Layout from './components/Layout';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    setIsAuthenticated(!!token);
  }, []);

  return (
    <div className="App">
      <BrowserRouter>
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
          <Route path="/pricing" element={<PricingPage />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" richColors />
    </div>
  );
}

export default App;