import { useState, useEffect } from 'react';
import axios from 'axios';
import { TrendingUp, FileText, Mic, Map, ArrowRight, Crown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/user/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setDashboard(response.data);
    } catch (error) {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-pulse text-primary/60">Loading your dashboard...</div>
      </div>
    );
  }

  const readiness = dashboard?.readiness || {
    overall_score: 0,
    resume_strength: 0,
    skills_match: 0,
    interview_performance: 0,
    experience_level: 0,
  };

  const getScoreColor = (score) => {
    if (score >= 75) return 'text-accent';
    if (score >= 50) return 'text-secondary';
    return 'text-destructive';
  };

  const quickActions = [
    {
      title: 'Analyze Resume',
      description: 'Upload your resume and get instant ATS score',
      icon: FileText,
      link: '/resume',
      color: 'bg-secondary/10 text-secondary',
    },
    {
      title: 'Get Diagnosis',
      description: 'Find out why you\'re not getting hired',
      icon: TrendingUp,
      link: '/diagnosis',
      color: 'bg-accent/10 text-accent',
    },
    {
      title: 'Create Roadmap',
      description: 'Generate your personalized career plan',
      icon: Map,
      link: '/roadmap',
      color: 'bg-primary/10 text-primary',
    },
    {
      title: 'Practice Interview',
      description: 'Take a mock interview with AI',
      icon: Mic,
      link: '/interview',
      color: 'bg-secondary/10 text-secondary',
    },
  ];

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      {/* Header */}
      <div>
        <h1 className="font-outfit font-bold text-3xl md:text-4xl text-primary mb-2">
          Your Career Dashboard
        </h1>
        <p className="text-primary/70">Track your progress and continue your journey to getting hired.</p>
      </div>

      {/* Pro Upgrade Banner (if not pro) */}
      {dashboard && !dashboard.readiness.is_pro && (
        <Link
          to="/upgrade"
          data-testid="upgrade-banner"
          className="block bg-gradient-to-r from-secondary/10 to-accent/10 border-2 border-secondary/30 rounded-xl p-6 hover:shadow-lg transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center">
                <Crown className="text-white" size={24} />
              </div>
              <div>
                <h3 className="font-outfit font-semibold text-xl text-primary mb-1">
                  Upgrade to Pro
                </h3>
                <p className="text-primary/70">
                  Unlock unlimited access to all features. Starting at just ₹399/month
                </p>
              </div>
            </div>
            <ArrowRight className="text-secondary" size={24} />
          </div>
        </Link>
      )}

      {/* Job Readiness Score */}
      <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 md:p-8" data-testid="job-readiness-card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-outfit font-semibold text-2xl text-primary">Job Readiness Score</h2>
          <div className={`font-outfit font-bold text-4xl ${getScoreColor(readiness.overall_score)}`}>
            {readiness.overall_score}%
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Resume', score: readiness.resume_strength },
            { label: 'Skills', score: readiness.skills_match },
            { label: 'Interview', score: readiness.interview_performance },
            { label: 'Experience', score: readiness.experience_level },
          ].map((item, idx) => (
            <div key={idx} className="bg-background rounded-lg p-4">
              <div className="text-sm text-primary/60 mb-1">{item.label}</div>
              <div className={`font-outfit font-bold text-2xl ${getScoreColor(item.score)}`}>
                {item.score}%
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="font-outfit font-semibold text-xl text-primary mb-4">Quick Actions</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {quickActions.map((action, idx) => {
            const Icon = action.icon;
            return (
              <Link
                key={idx}
                to={action.link}
                data-testid={`quick-action-${action.title.toLowerCase().replace(/\s+/g, '-')}`}
                className="group bg-white border border-border/40 rounded-xl p-6 hover:shadow-floating hover:border-secondary/50 transition-all duration-300"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-full ${action.color} flex items-center justify-center flex-shrink-0`}>
                      <Icon size={24} strokeWidth={2} />
                    </div>
                    <div>
                      <h3 className="font-outfit font-medium text-lg text-primary mb-1">{action.title}</h3>
                      <p className="text-sm text-primary/70">{action.description}</p>
                    </div>
                  </div>
                  <ArrowRight
                    className="text-primary/40 group-hover:text-secondary group-hover:translate-x-1 transition-all"
                    size={20}
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Recent Activity */}
      {dashboard?.recent_analyses?.length > 0 && (
        <div>
          <h2 className="font-outfit font-semibold text-xl text-primary mb-4">Recent Resume Analyses</h2>
          <div className="space-y-3">
            {dashboard.recent_analyses.slice(0, 3).map((analysis, idx) => (
              <div key={idx} className="bg-white border border-border/40 rounded-lg p-4 flex items-center justify-between">
                <div>
                  <div className="font-medium text-primary">{analysis.filename}</div>
                  <div className="text-sm text-primary/60">
                    {new Date(analysis.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div className={`font-outfit font-bold text-2xl ${getScoreColor(analysis.ats_score)}`}>
                  {analysis.ats_score}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;