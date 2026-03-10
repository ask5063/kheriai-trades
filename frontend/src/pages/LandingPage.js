import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, TrendingUp, Zap, Shield, Bell } from 'lucide-react';

const LandingPage = () => {
  const navigate = useNavigate();
  const logoUrl = 'https://customer-assets.emergentagent.com/job_ac92c181-2e46-4140-84d3-90ad3f082d4e/artifacts/23y7sny2_IMG_1703.jpeg';

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Hero Section */}
      <div className="hero-gradient relative overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <img 
            src="https://images.unsplash.com/photo-1634730336473-8b8ab5f1796d?crop=entropy&cs=srgb&fm=jpg&q=85" 
            alt="background"
            className="w-full h-full object-cover"
          />
        </div>
        
        {/* Navigation */}
        <nav className="relative z-10 max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={logoUrl} alt="KHERIAITrades" className="h-12 w-12 rounded-lg" />
            <span className="text-2xl font-bold gradient-text">KHERIAITrades</span>
          </div>
          <Button 
            data-testid="nav-launch-btn"
            onClick={() => navigate('/dashboard')} 
            className="bg-gradient-to-r from-emerald-500 to-cyan-500 text-white hover:shadow-[0_0_25px_rgba(16,185,129,0.6)] transition-all duration-300 border-none"
          >
            Launch App
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </nav>

        {/* Hero Content */}
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-20 md:py-32">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-slate-100 mb-6" data-testid="hero-title">
                AI-Powered Trading
                <span className="gradient-text block mt-2">Signals That Beat</span>
                <span className="gradient-text block">The Market</span>
              </h1>
              <p className="text-lg text-slate-300 mb-8 leading-relaxed">
                World-class algorithmic analysis powered by GPT-5.2. Get high-confidence buy/sell signals with real-time alerts. 
                Beat TradingView, NinjaTrader, and Quno with institutional-grade AI.
              </p>
              <div className="flex gap-4">
                <Button 
                  data-testid="hero-get-started-btn"
                  onClick={() => navigate('/dashboard')}
                  size="lg"
                  className="bg-gradient-to-r from-emerald-500 to-cyan-500 text-white hover:shadow-[0_0_30px_rgba(16,185,129,0.6)] transition-all duration-300 border-none text-lg px-8"
                >
                  Get Started Free
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
                <Button 
                  data-testid="hero-learn-more-btn"
                  onClick={() => navigate('/dashboard')}
                  size="lg"
                  variant="outline"
                  className="border-slate-600 text-slate-100 hover:bg-slate-800 text-lg px-8"
                >
                  View Dashboard
                </Button>
              </div>
            </div>
            <div className="relative">
              <div className="glass-panel rounded-2xl p-6 glow-blue">
                <img 
                  src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?crop=entropy&cs=srgb&fm=jpg&q=85" 
                  alt="Trading Dashboard"
                  className="rounded-lg w-full"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-7xl mx-auto px-6 py-20">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-12" data-testid="features-heading">
          Why <span className="gradient-text">KHERIAITrades</span> Dominates
        </h2>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="glass-panel rounded-xl p-6 card-hover" data-testid="feature-ai-signals">
            <div className="bg-gradient-to-r from-emerald-500 to-cyan-500 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <TrendingUp className="h-6 w-6 text-white" />
            </div>
            <h3 className="text-xl font-semibold mb-2">GPT-5.2 Analysis</h3>
            <p className="text-slate-400 text-sm">Advanced AI analyzes markets with 75%+ confidence signals for optimal entry/exit points.</p>
          </div>

          <div className="glass-panel rounded-xl p-6 card-hover" data-testid="feature-alerts">
            <div className="bg-gradient-to-r from-emerald-500 to-cyan-500 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <Bell className="h-6 w-6 text-white" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Real-Time Alerts</h3>
            <p className="text-slate-400 text-sm">SMS, email, and in-app notifications for every hot signal. Never miss a high-confidence trade.</p>
          </div>

          <div className="glass-panel rounded-xl p-6 card-hover" data-testid="feature-live-data">
            <div className="bg-gradient-to-r from-emerald-500 to-cyan-500 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <Zap className="h-6 w-6 text-white" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Live Market Data</h3>
            <p className="text-slate-400 text-sm">Real-time stocks, crypto, and ETF data from Alpaca and multiple premium sources.</p>
          </div>

          <div className="glass-panel rounded-xl p-6 card-hover" data-testid="feature-paper-trading">
            <div className="bg-gradient-to-r from-emerald-500 to-cyan-500 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <Shield className="h-6 w-6 text-white" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Paper Trading</h3>
            <p className="text-slate-400 text-sm">Test strategies risk-free with paper trading mode before deploying real capital.</p>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="max-w-7xl mx-auto px-6 py-20">
        <div className="glass-panel rounded-2xl p-12 text-center glow-green">
          <h2 className="text-4xl font-bold mb-4" data-testid="cta-heading">Ready to Dominate the Markets?</h2>
          <p className="text-slate-300 text-lg mb-8">Join traders using institutional-grade AI for decision support</p>
          <Button 
            data-testid="cta-start-btn"
            onClick={() => navigate('/dashboard')}
            size="lg"
            className="bg-gradient-to-r from-emerald-500 to-cyan-500 text-white hover:shadow-[0_0_30px_rgba(16,185,129,0.6)] transition-all duration-300 border-none text-lg px-12"
          >
            Start Trading Smarter
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-6 text-center text-slate-500">
          <p>&copy; 2026 KHERIAITrades. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;