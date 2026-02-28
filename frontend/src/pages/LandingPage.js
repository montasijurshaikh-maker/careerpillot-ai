import { Link } from 'react-router-dom';
import { Compass, FileCheck, Brain, Map, Mic, TrendingUp, CheckCircle } from 'lucide-react';

const LandingPage = () => {
  const features = [
    {
      icon: FileCheck,
      title: 'Resume Analyzer',
      description: 'Get instant ATS score and personalized suggestions to improve your resume.',
      image: 'https://images.unsplash.com/photo-1676378388741-61acfa5ac03b?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA4Mzl8MHwxfHNlYXJjaHwyfHx5b3VuZyUyMGluZGlhbiUyMHByb2Zlc3Npb25hbCUyMHNtaWxpbmclMjBsYXB0b3B8ZW58MHx8fHwxNzcyMjU4MzU5fDA&ixlib=rb-4.1.0&q=85',
    },
    {
      icon: Brain,
      title: 'Career Diagnosis',
      description: 'Discover exactly why you\'re not getting hired and what to fix first.',
      image: 'https://images.unsplash.com/photo-1653669487221-252f32c53f2c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMjd8MHwxfHNlYXJjaHw0fHxjYXJlZXIlMjBjb2FjaGluZyUyMG1lbnRvcmluZyUyMHNlc3Npb24lMjBkaXZlcnNlfGVufDB8fHx8MTc3MjI1ODM0OXww&ixlib=rb-4.1.0&q=85',
    },
    {
      icon: Map,
      title: 'AI Roadmap',
      description: 'Get a step-by-step plan with skills, resources, and timeline to land your dream job.',
      image: 'https://images.unsplash.com/photo-1573497701240-345a300b8d36?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMjd8MHwxfHNlYXJjaHwzfHxjYXJlZXIlMjBjb2FjaGluZyUyMG1lbnRvcmluZyUyMHNlc3Npb24lMjBkaXZlcnNlfGVufDB8fHx8MTc3MjI1ODM0OXww&ixlib=rb-4.1.0&q=85',
    },
    {
      icon: Mic,
      title: 'Mock Interviews',
      description: 'Practice with AI voice interviews and get instant feedback on your performance.',
      image: 'https://images.unsplash.com/photo-1709202967828-e1a7823ccdf6?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2MTJ8MHwxfHNlYXJjaHwxfHxhZnJpY2FuJTIwdW5pdmVyc2l0eSUyMHN0dWRlbnQlMjBiYWNrcGFjayUyMHNtaWxpbmd8ZW58MHx8fHwxNzcyMjU4MzYwfDA&ixlib=rb-4.1.0&q=85',
    },
  ];

  const pricingPlans = [
    {
      name: 'Free',
      price: '$0',
      features: ['Basic resume analysis', '1 mock interview/month', 'Limited roadmap access'],
    },
    {
      name: 'Pro',
      price: '$5',
      period: '/month',
      features: [
        'Full resume analysis',
        'Unlimited mock interviews',
        'Complete AI roadmap',
        'Career diagnosis',
        'Progress tracking',
        'Priority support',
      ],
      popular: true,
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full backdrop-blur-xl bg-background/80 border-b border-border/40">
        <div className="container mx-auto px-6 lg:px-12 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Compass size={28} className="text-secondary" strokeWidth={2.5} />
            <span className="font-outfit font-bold text-xl text-primary">CareerPilot AI</span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              to="/auth"
              data-testid="header-login-btn"
              className="text-primary/70 hover:text-primary font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Log In
            </Link>
            <Link
              to="/auth"
              data-testid="header-signup-btn"
              className="bg-secondary text-white hover:bg-secondary/90 font-semibold px-6 py-2.5 rounded-full shadow-lg hover:shadow-xl transition-all active:scale-95"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden hero-gradient py-16 md:py-24">
        <div className="container mx-auto px-6 lg:px-12">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="inline-block bg-secondary/10 text-secondary px-4 py-2 rounded-full text-sm font-medium">
                Your AI Career Coach
              </div>
              <h1 className="font-outfit font-bold text-4xl md:text-5xl lg:text-6xl text-primary leading-none tracking-tight">
                From Lost to <span className="text-secondary">Hired</span>
              </h1>
              <p className="text-lg text-primary/70 leading-relaxed max-w-xl">
                Affordable AI-powered career coaching for job seekers in India, Gulf, Africa & South Asia.
                Get personalized guidance, practice interviews, and land your dream job.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <Link
                  to="/auth"
                  data-testid="hero-get-started-btn"
                  className="bg-secondary text-white hover:bg-secondary/90 font-semibold px-8 py-4 rounded-full shadow-lg hover:shadow-xl transition-all active:scale-95 text-center"
                >
                  Start Your Journey
                </Link>
                <a
                  href="#features"
                  className="bg-white border-2 border-muted text-primary hover:border-secondary/50 hover:bg-muted/30 font-medium px-8 py-4 rounded-full transition-all active:scale-95 text-center"
                >
                  Learn More
                </a>
              </div>
            </div>
            <div className="relative hidden md:block">
              <img
                src="https://images.unsplash.com/photo-1653669487221-252f32c53f2c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMjd8MHwxfHNlYXJjaHw0fHxjYXJlZXIlMjBjb2FjaGluZyUyMG1lbnRvcmluZyUyMHNlc3Npb24lMjBkaXZlcnNlfGVufDB8fHx8MTc3MjI1ODM0OXww&ixlib=rb-4.1.0&q=85"
                alt="Career coaching session"
                className="rounded-xl shadow-floating w-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16 md:py-24">
        <div className="container mx-auto px-6 lg:px-12">
          <div className="text-center mb-16">
            <h2 className="font-outfit font-semibold text-3xl md:text-4xl text-primary mb-4">
              Everything You Need to Get Hired
            </h2>
            <p className="text-lg text-primary/70 max-w-2xl mx-auto">
              Our AI-powered platform guides you step-by-step from confused job seeker to confident professional.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-8">
            {features.map((feature, idx) => {
              const Icon = feature.icon;
              return (
                <div
                  key={idx}
                  className="group bg-white border border-border/40 rounded-xl p-6 hover:shadow-floating transition-all duration-300 cursor-pointer"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center flex-shrink-0">
                      <Icon className="text-secondary" size={24} strokeWidth={2} />
                    </div>
                    <div className="space-y-2 flex-1">
                      <h3 className="font-outfit font-medium text-xl text-primary">{feature.title}</h3>
                      <p className="text-primary/70 leading-relaxed">{feature.description}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-16 md:py-24 bg-white">
        <div className="container mx-auto px-6 lg:px-12">
          <div className="text-center mb-16">
            <h2 className="font-outfit font-semibold text-3xl md:text-4xl text-primary mb-4">
              Affordable Pricing for Everyone
            </h2>
            <p className="text-lg text-primary/70 max-w-2xl mx-auto">
              Start for free, upgrade when you're ready to accelerate your career.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {pricingPlans.map((plan, idx) => (
              <div
                key={idx}
                className={`relative bg-background border-2 rounded-xl p-8 ${
                  plan.popular ? 'border-secondary shadow-floating' : 'border-border/40'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-secondary text-white px-4 py-1 rounded-full text-sm font-medium">
                    Most Popular
                  </div>
                )}
                <div className="text-center mb-6">
                  <h3 className="font-outfit font-bold text-2xl text-primary mb-2">{plan.name}</h3>
                  <div className="flex items-end justify-center gap-1">
                    <span className="font-outfit font-bold text-5xl text-primary">{plan.price}</span>
                    {plan.period && <span className="text-primary/60 mb-2">{plan.period}</span>}
                  </div>
                </div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-center gap-3 text-primary/80">
                      <CheckCircle size={20} className="text-accent flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/auth"
                  data-testid={`pricing-${plan.name.toLowerCase()}-btn`}
                  className={`block text-center font-semibold px-8 py-3 rounded-full transition-all active:scale-95 ${
                    plan.popular
                      ? 'bg-secondary text-white hover:bg-secondary/90 shadow-lg'
                      : 'bg-white border-2 border-muted text-primary hover:border-secondary/50'
                  }`}
                >
                  {plan.popular ? 'Start Free Trial' : 'Get Started Free'}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-primary text-white">
        <div className="container mx-auto px-6 lg:px-12 text-center">
          <h2 className="font-outfit font-bold text-3xl md:text-4xl mb-4">Ready to Transform Your Career?</h2>
          <p className="text-lg text-white/80 mb-8 max-w-2xl mx-auto">
            Join thousands of job seekers who've landed their dream jobs with CareerPilot AI.
          </p>
          <Link
            to="/auth"
            data-testid="cta-get-started-btn"
            className="inline-block bg-secondary text-white hover:bg-secondary/90 font-semibold px-10 py-4 rounded-full shadow-lg hover:shadow-xl transition-all active:scale-95"
          >
            Get Started Now
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-border/40 py-8">
        <div className="container mx-auto px-6 lg:px-12 text-center text-primary/60">
          <p>&copy; 2026 CareerPilot AI. Your journey from lost to hired.</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;