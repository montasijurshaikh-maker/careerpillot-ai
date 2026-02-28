import { useState, useEffect } from 'react';
import axios from 'axios';
import { AlertTriangle, Clock, Target } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const DiagnosisPage = () => {
  const [analyses, setAnalyses] = useState([]);
  const [selectedAnalysis, setSelectedAnalysis] = useState('');
  const [targetRole, setTargetRole] = useState('Software Developer');
  const [generating, setGenerating] = useState(false);
  const [diagnosis, setDiagnosis] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchAnalyses();
  }, []);

  const fetchAnalyses = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/resume/list`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAnalyses(response.data);
      if (response.data.length > 0) {
        setSelectedAnalysis(response.data[0].id);
      }
    } catch (error) {
      toast.error('Failed to load resume analyses');
    }
  };

  const handleGenerate = async () => {
    if (!selectedAnalysis) {
      toast.error('Please select a resume analysis first');
      return;
    }

    setGenerating(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API}/diagnosis/generate`,
        null,
        {
          params: { analysis_id: selectedAnalysis, target_role: targetRole },
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setDiagnosis(response.data);
      toast.success('Diagnosis generated successfully!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to generate diagnosis');
    } finally {
      setGenerating(false);
    }
  };

  const getImpactColor = (impact) => {
    if (impact === 'high') return 'bg-destructive/10 text-destructive border-destructive/20';
    if (impact === 'medium') return 'bg-secondary/10 text-secondary border-secondary/20';
    return 'bg-muted text-muted-foreground border-muted';
  };

  return (
    <div className="space-y-8" data-testid="diagnosis-page">
      {/* Header */}
      <div>
        <h1 className="font-outfit font-bold text-3xl md:text-4xl text-primary mb-2">
          Career Diagnosis
        </h1>
        <p className="text-primary/70">Discover exactly why you're not getting hired and what to fix first.</p>
      </div>

      {/* Generation Form */}
      {analyses.length === 0 ? (
        <div className="bg-white border border-border/40 rounded-xl shadow-card p-8 text-center">
          <FileText className="mx-auto text-primary/40 mb-4" size={48} />
          <h3 className="font-outfit font-semibold text-xl text-primary mb-2">No Resume Analysis Found</h3>
          <p className="text-primary/70 mb-6">You need to analyze your resume first before generating a diagnosis.</p>
          <button
            onClick={() => navigate('/resume')}
            data-testid="go-to-resume-btn"
            className="bg-secondary text-white hover:bg-secondary/90 font-semibold px-8 py-3 rounded-full shadow-lg hover:shadow-xl transition-all active:scale-95"
          >
            Analyze Resume
          </button>
        </div>
      ) : (
        <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 md:p-8">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-primary mb-2">Select Resume Analysis</label>
              <select
                data-testid="select-analysis-dropdown"
                value={selectedAnalysis}
                onChange={(e) => setSelectedAnalysis(e.target.value)}
                className="w-full h-12 bg-white border-2 border-muted focus:border-secondary focus:outline-none rounded-lg px-4 transition-colors"
              >
                {analyses.map((analysis) => (
                  <option key={analysis.id} value={analysis.id}>
                    {analysis.filename} - Score: {analysis.ats_score}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-primary mb-2">Target Role</label>
              <input
                type="text"
                data-testid="diagnosis-target-role-input"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full h-12 bg-white border-2 border-muted focus:border-secondary focus:outline-none rounded-lg px-4 transition-colors"
                placeholder="e.g., Software Developer"
              />
            </div>

            <button
              onClick={handleGenerate}
              data-testid="generate-diagnosis-btn"
              disabled={generating}
              className="w-full bg-secondary text-white hover:bg-secondary/90 font-semibold px-8 py-3 rounded-full shadow-lg hover:shadow-xl transition-all active:scale-95 disabled:opacity-50"
            >
              {generating ? 'Generating Diagnosis...' : 'Generate Diagnosis'}
            </button>
          </div>
        </div>
      )}

      {/* Diagnosis Results */}
      {diagnosis && (
        <div className="space-y-6" data-testid="diagnosis-results">
          {/* Time Estimate */}
          <div className="bg-secondary/5 border border-secondary/20 rounded-xl p-6">
            <div className="flex items-center gap-3">
              <Clock className="text-secondary" size={24} />
              <div>
                <div className="font-medium text-primary">Estimated Time to Job-Ready</div>
                <div className="font-outfit font-bold text-2xl text-secondary">{diagnosis.time_estimate}</div>
              </div>
            </div>
          </div>

          {/* Top Reasons */}
          <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 md:p-8">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="text-destructive" size={24} />
              <h2 className="font-outfit font-semibold text-xl text-primary">Top Reasons You're Not Getting Hired</h2>
            </div>
            <ul className="space-y-3">
              {diagnosis.top_reasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-3 p-4 bg-background rounded-lg">
                  <div className="w-6 h-6 rounded-full bg-destructive/20 text-destructive flex items-center justify-center flex-shrink-0 font-semibold text-sm mt-0.5">
                    {idx + 1}
                  </div>
                  <span className="text-primary/80 leading-relaxed">{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Priority Fixes */}
          <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 md:p-8">
            <div className="flex items-center gap-2 mb-4">
              <Target className="text-accent" size={24} />
              <h2 className="font-outfit font-semibold text-xl text-primary">Priority Fixes</h2>
            </div>
            <div className="space-y-4">
              {diagnosis.priority_fixes.map((fix, idx) => (
                <div
                  key={idx}
                  className="border-2 rounded-lg p-5 transition-all hover:shadow-md"
                  style={{
                    borderColor: fix.impact === 'high' ? 'hsl(0, 84.2%, 60.2%)' : fix.impact === 'medium' ? 'hsl(32, 95%, 44%)' : 'hsl(220, 14%, 94%)'
                  }}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-outfit font-semibold text-lg text-primary">{fix.title}</h3>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getImpactColor(fix.impact)}`}>
                      {fix.impact.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-primary/70 leading-relaxed">{fix.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const FileText = ({ className, size }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
    <polyline points="14 2 14 8 20 8"></polyline>
    <line x1="16" y1="13" x2="8" y2="13"></line>
    <line x1="16" y1="17" x2="8" y2="17"></line>
    <polyline points="10 9 9 9 8 9"></polyline>
  </svg>
);

export default DiagnosisPage;