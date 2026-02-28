import { useState } from 'react';
import axios from 'axios';
import { Map, BookOpen, Calendar, DollarSign, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const RoadmapPage = () => {
  const [targetRole, setTargetRole] = useState('');
  const [currentSkills, setCurrentSkills] = useState('');
  const [generating, setGenerating] = useState(false);
  const [roadmap, setRoadmap] = useState(null);

  const handleGenerate = async () => {
    if (!targetRole) {
      toast.error('Please enter a target role');
      return;
    }

    setGenerating(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API}/roadmap/generate`,
        null,
        {
          params: { target_role: targetRole, current_skills: currentSkills },
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setRoadmap(response.data);
      toast.success('Roadmap generated successfully!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to generate roadmap');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-8" data-testid="roadmap-page">
      {/* Header */}
      <div>
        <h1 className="font-outfit font-bold text-3xl md:text-4xl text-primary mb-2">AI Career Roadmap</h1>
        <p className="text-primary/70">
          Get a personalized step-by-step plan with skills, resources, and timeline to reach your career goals.
        </p>
      </div>

      {/* Generation Form */}
      <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 md:p-8">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-primary mb-2">Target Role *</label>
            <input
              type="text"
              data-testid="roadmap-target-role-input"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full h-12 bg-white border-2 border-muted focus:border-secondary focus:outline-none rounded-lg px-4 transition-colors"
              placeholder="e.g., Full Stack Developer, Data Scientist, Product Manager"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-primary mb-2">Current Skills (Optional)</label>
            <textarea
              data-testid="roadmap-current-skills-input"
              value={currentSkills}
              onChange={(e) => setCurrentSkills(e.target.value)}
              rows={4}
              className="w-full bg-white border-2 border-muted focus:border-secondary focus:outline-none rounded-lg px-4 py-3 transition-colors resize-none"
              placeholder="List your current skills, e.g., HTML, CSS, JavaScript, React basics..."
            />
          </div>

          <button
            onClick={handleGenerate}
            data-testid="generate-roadmap-btn"
            disabled={generating}
            className="w-full bg-secondary text-white hover:bg-secondary/90 font-semibold px-8 py-3 rounded-full shadow-lg hover:shadow-xl transition-all active:scale-95 disabled:opacity-50"
          >
            {generating ? 'Generating Roadmap...' : 'Generate Roadmap'}
          </button>
        </div>
      </div>

      {/* Roadmap Results */}
      {roadmap && (
        <div className="space-y-6" data-testid="roadmap-results">
          {/* Overview Cards */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-secondary/5 border border-secondary/20 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-2">
                <Calendar className="text-secondary" size={24} />
                <span className="font-medium text-primary">Timeline</span>
              </div>
              <div className="font-outfit font-bold text-2xl text-secondary">{roadmap.timeline}</div>
            </div>

            <div className="bg-accent/5 border border-accent/20 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-2">
                <DollarSign className="text-accent" size={24} />
                <span className="font-medium text-primary">Expected Salary</span>
              </div>
              <div className="font-outfit font-bold text-2xl text-accent">{roadmap.salary_range}</div>
            </div>
          </div>

          {/* Required Skills */}
          <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 md:p-8">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="text-secondary" size={24} />
              <h2 className="font-outfit font-semibold text-xl text-primary">Required Skills</h2>
            </div>
            <div className="flex flex-wrap gap-3">
              {roadmap.required_skills.map((skill, idx) => (
                <span
                  key={idx}
                  className="bg-secondary/10 text-secondary px-4 py-2 rounded-full font-medium border border-secondary/20"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Learning Resources */}
          <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 md:p-8">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen className="text-accent" size={24} />
              <h2 className="font-outfit font-semibold text-xl text-primary">Learning Resources</h2>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {roadmap.learning_resources.map((resource, idx) => (
                <a
                  key={idx}
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group bg-background rounded-lg p-4 hover:bg-accent/5 hover:border-accent/20 border border-transparent transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-medium text-primary group-hover:text-accent transition-colors">
                        {resource.name}
                      </div>
                      <div className="text-sm text-primary/60 capitalize mt-1">{resource.type}</div>
                    </div>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-primary/40 group-hover:text-accent transition-colors"
                    >
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                      <polyline points="15 3 21 3 21 9"></polyline>
                      <line x1="10" y1="14" x2="21" y2="3"></line>
                    </svg>
                  </div>
                </a>
              ))}
            </div>
          </div>

          {/* Weekly Plan */}
          <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 md:p-8">
            <div className="flex items-center gap-2 mb-4">
              <Map className="text-primary" size={24} />
              <h2 className="font-outfit font-semibold text-xl text-primary">Weekly Action Plan</h2>
            </div>
            <div className="space-y-4">
              {roadmap.weekly_plan.map((week, idx) => (
                <div key={idx} className="border-l-4 border-secondary pl-6 py-2">
                  <div className="font-outfit font-semibold text-lg text-primary mb-2">Week {week.week}</div>
                  <ul className="space-y-2">
                    {week.tasks.map((task, taskIdx) => (
                      <li key={taskIdx} className="flex items-start gap-2 text-primary/80">
                        <span className="text-secondary mt-1.5">•</span>
                        <span>{task}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoadmapPage;