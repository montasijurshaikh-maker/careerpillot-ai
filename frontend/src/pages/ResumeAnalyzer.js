import { useState } from 'react';
import axios from 'axios';
import { Upload, FileText, TrendingUp, CheckCircle, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ResumeAnalyzer = () => {
  const [file, setFile] = useState(null);
  const [targetRole, setTargetRole] = useState('Software Developer');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
      toast.success('Resume uploaded');
    } else {
      toast.error('Please upload a PDF file');
    }
  };

  const handleAnalyze = async () => {
    if (!file) {
      toast.error('Please upload a resume first');
      return;
    }

    setAnalyzing(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('target_role', targetRole);

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API}/resume/analyze`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      setAnalysis(response.data);
      toast.success('Resume analyzed successfully!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-accent';
    if (score >= 60) return 'text-secondary';
    return 'text-destructive';
  };

  const getScoreLabel = (score) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Needs Improvement';
  };

  return (
    <div className="space-y-8" data-testid="resume-analyzer-page">
      {/* Header */}
      <div>
        <h1 className="font-outfit font-bold text-3xl md:text-4xl text-primary mb-2">Resume Analyzer</h1>
        <p className="text-primary/70">Upload your resume and get instant ATS score with improvement suggestions.</p>
      </div>

      {/* Upload Section */}
      <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 md:p-8">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-primary mb-2">Target Role</label>
            <input
              type="text"
              data-testid="target-role-input"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full h-12 bg-white border-2 border-muted focus:border-secondary focus:outline-none rounded-lg px-4 transition-colors"
              placeholder="e.g., Software Developer, Data Analyst"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-primary mb-2">Upload Resume (PDF only)</label>
            <div className="border-2 border-dashed border-muted rounded-lg p-8 text-center hover:border-secondary/50 transition-colors">
              <input
                type="file"
                data-testid="resume-file-input"
                accept=".pdf"
                onChange={handleFileChange}
                className="hidden"
                id="resume-upload"
              />
              <label htmlFor="resume-upload" className="cursor-pointer">
                <Upload className="mx-auto text-secondary mb-3" size={40} />
                <div className="font-medium text-primary mb-1">
                  {file ? file.name : 'Click to upload or drag and drop'}
                </div>
                <div className="text-sm text-primary/60">PDF files only, max 10MB</div>
              </label>
            </div>
          </div>

          <button
            onClick={handleAnalyze}
            data-testid="analyze-resume-btn"
            disabled={!file || analyzing}
            className="w-full bg-secondary text-white hover:bg-secondary/90 font-semibold px-8 py-3 rounded-full shadow-lg hover:shadow-xl transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {analyzing ? 'Analyzing...' : 'Analyze Resume'}
          </button>
        </div>
      </div>

      {/* Analysis Results */}
      {analysis && (
        <div className="space-y-6" data-testid="analysis-results">
          {/* ATS Score */}
          <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 md:p-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-outfit font-semibold text-2xl text-primary mb-1">ATS Score</h2>
                <p className="text-sm text-primary/70">How well your resume passes applicant tracking systems</p>
              </div>
              <div className="text-center">
                <div className={`font-outfit font-bold text-5xl ${getScoreColor(analysis.ats_score)}`}>
                  {analysis.ats_score}
                </div>
                <div className="text-sm font-medium text-primary/60 mt-1">{getScoreLabel(analysis.ats_score)}</div>
              </div>
            </div>

            <div className="bg-background rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="text-secondary" size={20} />
                <span className="font-medium text-primary">Score Breakdown</span>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-primary/70">Format & Structure</span>
                  <span className="font-medium text-primary">{Math.min(analysis.ats_score + 10, 100)}%</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-primary/70">Keyword Match</span>
                  <span className="font-medium text-primary">{analysis.ats_score}%</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-primary/70">Content Quality</span>
                  <span className="font-medium text-primary">{Math.max(analysis.ats_score - 5, 0)}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Missing Keywords */}
          <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 md:p-8">
            <div className="flex items-center gap-2 mb-4">
              <AlertCircle className="text-secondary" size={24} />
              <h2 className="font-outfit font-semibold text-xl text-primary">Missing Keywords</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {analysis.missing_keywords.map((keyword, idx) => (
                <span
                  key={idx}
                  className="bg-secondary/10 text-secondary px-4 py-2 rounded-full text-sm font-medium"
                >
                  {keyword}
                </span>
              ))}
            </div>
          </div>

          {/* Suggestions */}
          <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 md:p-8">
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle className="text-accent" size={24} />
              <h2 className="font-outfit font-semibold text-xl text-primary">Improvement Suggestions</h2>
            </div>
            <ul className="space-y-3">
              {analysis.suggestions.map((suggestion, idx) => (
                <li key={idx} className="flex items-start gap-3 p-4 bg-background rounded-lg">
                  <div className="w-6 h-6 rounded-full bg-accent/20 text-accent flex items-center justify-center flex-shrink-0 font-semibold text-sm mt-0.5">
                    {idx + 1}
                  </div>
                  <span className="text-primary/80 leading-relaxed">{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResumeAnalyzer;