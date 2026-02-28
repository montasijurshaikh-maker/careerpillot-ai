import { useState, useRef } from 'react';
import axios from 'axios';
import { Mic, Square, Play, Send } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const InterviewPage = () => {
  const [role, setRole] = useState('Software Developer');
  const [session, setSession] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [completed, setCompleted] = useState(false);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const startInterview = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API}/interview/start`,
        null,
        {
          params: { role },
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setSession(response.data.session_id);
      setCurrentQuestion(response.data.first_question);
      toast.success('Interview started!');
    } catch (error) {
      toast.error('Failed to start interview');
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(audioBlob);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      toast.success('Recording started');
    } catch (error) {
      toast.error('Failed to access microphone');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      toast.success('Recording stopped');
    }
  };

  const submitAnswer = async () => {
    if (!audioBlob) {
      toast.error('Please record your answer first');
      return;
    }

    setSubmitting(true);
    const formData = new FormData();
    formData.append('audio', audioBlob, 'answer.webm');
    formData.append('session_id', session);

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API}/interview/submit-answer`, formData, {
        params: { session_id: session },
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });

      setFeedback(response.data.answer_feedback);

      if (response.data.completed) {
        setCompleted(true);
        toast.success('Interview completed!');
      } else {
        setCurrentQuestion(response.data.next_question);
        setAudioBlob(null);
        setFeedback(null);
        toast.success('Answer submitted!');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit answer');
    } finally {
      setSubmitting(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 75) return 'text-accent';
    if (score >= 50) return 'text-secondary';
    return 'text-destructive';
  };

  return (
    <div className="space-y-8" data-testid="interview-page">
      {/* Header */}
      <div>
        <h1 className="font-outfit font-bold text-3xl md:text-4xl text-primary mb-2">Mock Interview</h1>
        <p className="text-primary/70">
          Practice with AI-powered voice interviews and get instant feedback on your performance.
        </p>
      </div>

      {!session ? (
        /* Start Interview */
        <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 md:p-8">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-primary mb-2">Role</label>
              <input
                type="text"
                data-testid="interview-role-input"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full h-12 bg-white border-2 border-muted focus:border-secondary focus:outline-none rounded-lg px-4 transition-colors"
                placeholder="e.g., Software Developer, Marketing Manager"
              />
            </div>

            <div className="bg-background rounded-lg p-6 space-y-2">
              <h3 className="font-outfit font-semibold text-lg text-primary">What to Expect:</h3>
              <ul className="space-y-2 text-primary/70">
                <li className="flex items-start gap-2">
                  <span className="text-secondary mt-1">•</span>
                  <span>5 role-specific interview questions</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-secondary mt-1">•</span>
                  <span>Record your voice answers</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-secondary mt-1">•</span>
                  <span>Get instant AI feedback on clarity, confidence, and content</span>
                </li>
              </ul>
            </div>

            <button
              onClick={startInterview}
              data-testid="start-interview-btn"
              className="w-full bg-secondary text-white hover:bg-secondary/90 font-semibold px-8 py-3 rounded-full shadow-lg hover:shadow-xl transition-all active:scale-95"
            >
              Start Interview
            </button>
          </div>
        </div>
      ) : completed ? (
        /* Interview Completed */
        <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 md:p-8 text-center" data-testid="interview-completed">
          <div className="w-20 h-20 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-4">
            <Play className="text-accent" size={40} />
          </div>
          <h2 className="font-outfit font-bold text-2xl text-primary mb-2">Interview Completed!</h2>
          <p className="text-primary/70 mb-6">Great job! Your interview performance has been recorded.</p>
          {feedback && (
            <div className="bg-background rounded-lg p-6 mb-6 text-left">
              <div className="flex items-center justify-between mb-4">
                <span className="font-medium text-primary">Final Answer Score</span>
                <span className={`font-outfit font-bold text-3xl ${getScoreColor(feedback.score)}`}>
                  {feedback.score}
                </span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-primary/70">Clarity:</span>
                  <span className="font-medium text-primary capitalize">{feedback.clarity}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-primary/70">Confidence:</span>
                  <span className="font-medium text-primary capitalize">{feedback.confidence}</span>
                </div>
              </div>
            </div>
          )}
          <button
            onClick={() => {
              setSession(null);
              setCurrentQuestion('');
              setCompleted(false);
              setFeedback(null);
            }}
            data-testid="start-new-interview-btn"
            className="bg-secondary text-white hover:bg-secondary/90 font-semibold px-8 py-3 rounded-full shadow-lg hover:shadow-xl transition-all active:scale-95"
          >
            Start New Interview
          </button>
        </div>
      ) : (
        /* Active Interview */
        <div className="space-y-6">
          {/* Question */}
          <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 md:p-8">
            <div className="bg-primary/5 rounded-lg p-6">
              <div className="text-sm font-medium text-primary/60 mb-2">Interview Question:</div>
              <p className="text-lg text-primary leading-relaxed" data-testid="current-question">{currentQuestion}</p>
            </div>
          </div>

          {/* Recording Controls */}
          <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 md:p-8">
            <div className="text-center space-y-6">
              {!audioBlob ? (
                <>
                  <button
                    onClick={isRecording ? stopRecording : startRecording}
                    data-testid={isRecording ? 'stop-recording-btn' : 'start-recording-btn'}
                    className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto shadow-lg transition-all active:scale-95 ${
                      isRecording
                        ? 'bg-destructive text-white animate-pulse'
                        : 'bg-secondary text-white hover:bg-secondary/90'
                    }`}
                  >
                    {isRecording ? <Square size={32} /> : <Mic size={32} />}
                  </button>
                  <div className="font-medium text-primary">
                    {isRecording ? 'Recording... Click to stop' : 'Click to start recording'}
                  </div>
                </>
              ) : (
                <>
                  <div className="w-20 h-20 rounded-full bg-accent/10 flex items-center justify-center mx-auto">
                    <Play className="text-accent" size={32} />
                  </div>
                  <div className="font-medium text-primary">Answer recorded! Submit when ready.</div>
                  <div className="flex gap-4 justify-center">
                    <button
                      onClick={() => setAudioBlob(null)}
                      data-testid="re-record-btn"
                      className="bg-white border-2 border-muted text-primary hover:border-secondary/50 hover:bg-muted/30 font-medium px-6 py-2 rounded-full transition-all active:scale-95"
                    >
                      Re-record
                    </button>
                    <button
                      onClick={submitAnswer}
                      data-testid="submit-answer-btn"
                      disabled={submitting}
                      className="bg-secondary text-white hover:bg-secondary/90 font-semibold px-8 py-2 rounded-full shadow-lg hover:shadow-xl transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2"
                    >
                      {submitting ? 'Submitting...' : 'Submit Answer'}
                      {!submitting && <Send size={18} />}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Feedback (if available) */}
          {feedback && (
            <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 md:p-8" data-testid="answer-feedback">
              <h3 className="font-outfit font-semibold text-xl text-primary mb-4">Answer Feedback</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-background rounded-lg">
                  <span className="font-medium text-primary">Score</span>
                  <span className={`font-outfit font-bold text-3xl ${getScoreColor(feedback.score)}`}>
                    {feedback.score}
                  </span>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-4 bg-background rounded-lg">
                    <div className="text-sm text-primary/60 mb-1">Clarity</div>
                    <div className="font-medium text-primary capitalize">{feedback.clarity}</div>
                  </div>
                  <div className="p-4 bg-background rounded-lg">
                    <div className="text-sm text-primary/60 mb-1">Confidence</div>
                    <div className="font-medium text-primary capitalize">{feedback.confidence}</div>
                  </div>
                </div>
                <div className="p-4 bg-background rounded-lg">
                  <div className="text-sm text-primary/60 mb-2">Feedback Points</div>
                  <ul className="space-y-2">
                    {feedback.feedback.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-primary/80">
                        <span className="text-secondary mt-1">•</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default InterviewPage;