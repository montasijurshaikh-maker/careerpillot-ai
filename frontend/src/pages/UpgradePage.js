import { useState } from 'react';
import { Crown, Check, Zap } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const UpgradePage = () => {
  const [loading, setLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState('monthly');
  const navigate = useNavigate();

  const plans = {
    monthly: { name: 'Pro Monthly', price: 399, period: '/month', currency: 'INR' },
    quarterly: { name: 'Pro Quarterly', price: 999, period: '/quarter', currency: 'INR', savings: '17% off' },
    yearly: { name: 'Pro Yearly', price: 2999, period: '/year', currency: 'INR', savings: '38% off' },
  };

  const features = [
    'Unlimited resume analyses',
    'Unlimited mock interviews',
    'Complete AI career roadmaps',
    'Detailed career diagnosis',
    'Progress tracking dashboard',
    'Priority support',
    'Early access to new features',
    'No ads',
  ];

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const plan = plans[selectedPlan];
      
      // Create Razorpay order
      const orderResponse = await axios.post(
        `${API}/payment/create-order`,
        { amount: plan.price * 100, currency: plan.currency, plan: selectedPlan },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const options = {
        key: orderResponse.data.razorpay_key_id,
        amount: orderResponse.data.amount,
        currency: orderResponse.data.currency,
        order_id: orderResponse.data.order_id,
        name: 'CareerPilot AI',
        description: `${plan.name} Subscription`,
        image: 'https://your-logo-url.com/logo.png',
        handler: async (response) => {
          try {
            // Verify payment
            await axios.post(
              `${API}/payment/verify`,
              {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                plan: selectedPlan,
              },
              { headers: { Authorization: `Bearer ${token}` } }
            );
            
            toast.success('Upgrade successful! Welcome to Pro!');
            navigate('/dashboard');
          } catch (error) {
            toast.error('Payment verification failed');
          }
        },
        prefill: {
          name: JSON.parse(localStorage.getItem('user')).name,
          email: JSON.parse(localStorage.getItem('user')).email,
        },
        theme: {
          color: '#E88500',
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to initiate payment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background py-12 px-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary/10 mb-4">
            <Crown className="text-secondary" size={32} />
          </div>
          <h1 className="font-outfit font-bold text-4xl text-primary mb-4">
            Upgrade to Pro
          </h1>
          <p className="text-lg text-primary/70">
            Unlock unlimited access to all features and accelerate your career journey
          </p>
        </div>

        {/* Plan Selection */}
        <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 mb-8">
          <h2 className="font-outfit font-semibold text-xl text-primary mb-4">Choose Your Plan</h2>
          <div className="grid md:grid-cols-3 gap-4">
            {Object.entries(plans).map(([key, plan]) => (
              <button
                key={key}
                data-testid={`plan-${key}-btn`}
                onClick={() => setSelectedPlan(key)}
                className={`relative p-4 rounded-lg border-2 transition-all ${
                  selectedPlan === key
                    ? 'border-secondary bg-secondary/5'
                    : 'border-border/40 hover:border-secondary/50'
                }`}
              >
                {plan.savings && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-accent text-white px-3 py-1 rounded-full text-xs font-medium">
                    {plan.savings}
                  </div>
                )}
                <div className="text-center">
                  <div className="font-outfit font-bold text-2xl text-primary">
                    ₹{plan.price}
                  </div>
                  <div className="text-sm text-primary/60">{plan.period}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Features */}
        <div className="bg-white border border-border/40 rounded-xl shadow-card p-6 md:p-8 mb-8">
          <h2 className="font-outfit font-semibold text-xl text-primary mb-6">Pro Features</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {features.map((feature, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
                  <Check className="text-accent" size={16} strokeWidth={3} />
                </div>
                <span className="text-primary/80">{feature}</span>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <button
          onClick={handleUpgrade}
          data-testid="upgrade-now-btn"
          disabled={loading}
          className="w-full bg-secondary text-white hover:bg-secondary/90 font-semibold px-8 py-4 rounded-full shadow-lg hover:shadow-xl transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 text-lg"
        >
          {loading ? 'Processing...' : (
            <>
              <Zap size={20} />
              Upgrade Now - ₹{plans[selectedPlan].price}{plans[selectedPlan].period}
            </>
          )}
        </button>

        <p className="text-center text-sm text-primary/60 mt-6">
          Secure payment powered by Razorpay. Cancel anytime.
        </p>
      </div>
    </div>
  );
};

export default UpgradePage;