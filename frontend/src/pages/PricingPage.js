import { CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

const PricingPage = () => {
  const plans = [
    {
      name: 'Free',
      price: '$0',
      features: ['Basic resume analysis', '1 mock interview/month', 'Limited roadmap access', 'Community support'],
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
        'Early access to new features',
      ],
      popular: true,
    },
  ];

  return (
    <div className="min-h-screen bg-background py-16 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h1 className="font-outfit font-bold text-4xl md:text-5xl text-primary mb-4">
            Choose Your Plan
          </h1>
          <p className="text-lg text-primary/70 max-w-2xl mx-auto">
            Start for free, upgrade when you're ready to accelerate your career journey.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {plans.map((plan, idx) => (
            <div
              key={idx}
              data-testid={`pricing-plan-${plan.name.toLowerCase()}`}
              className={`relative bg-white border-2 rounded-xl p-8 ${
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
                data-testid={`pricing-cta-${plan.name.toLowerCase()}`}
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

        <div className="mt-16 text-center">
          <Link
            to="/"
            className="text-secondary hover:text-secondary/80 font-medium transition-colors"
          >
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PricingPage;