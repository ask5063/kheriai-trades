import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { BarChart3, TrendingUp, Bell, Settings as SettingsIcon, Plus, X, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const navigate = useNavigate();
  const [watchlist, setWatchlist] = useState([]);
  const [quotes, setQuotes] = useState({});
  const [trending, setTrending] = useState([]);
  const [hotAlerts, setHotAlerts] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newSymbol, setNewSymbol] = useState('');
  const logoUrl = 'https://customer-assets.emergentagent.com/job_ac92c181-2e46-4140-84d3-90ad3f082d4e/artifacts/23y7sny2_IMG_1703.jpeg';

  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(loadDashboardData, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    try {
      const [wlRes, settingsRes, alertsRes, trendingRes] = await Promise.all([
        axios.get(`${API}/watchlist`),
        axios.get(`${API}/settings`),
        axios.get(`${API}/alerts/hot?limit=10`),
        axios.get(`${API}/market/trending`)
      ]);

      setWatchlist(wlRes.data.symbols || []);
      setSettings(settingsRes.data);
      setHotAlerts(alertsRes.data || []);
      setTrending(trendingRes.data || []);

      // Load quotes for watchlist
      const symbolsToLoad = wlRes.data.symbols || [];
      const quotePromises = symbolsToLoad.map(symbol => 
        axios.get(`${API}/market/quote/${symbol}`).catch(() => null)
      );
      const quoteResults = await Promise.all(quotePromises);
      
      const quotesMap = {};
      quoteResults.forEach((res, idx) => {
        if (res) quotesMap[symbolsToLoad[idx]] = res.data;
      });
      setQuotes(quotesMap);
      
      setLoading(false);
    } catch (error) {
      console.error('Error loading dashboard:', error);
      toast.error('Failed to load dashboard data');
      setLoading(false);
    }
  };

  const toggleAIValidation = async () => {
    try {
      await axios.put(`${API}/settings`, {
        ai_validation_enabled: !settings.ai_validation_enabled
      });
      setSettings({ ...settings, ai_validation_enabled: !settings.ai_validation_enabled });
      toast.success(`AI validation ${!settings.ai_validation_enabled ? 'enabled' : 'disabled'}`);
    } catch (error) {
      toast.error('Failed to update settings');
    }
  };

  const toggleTradingMode = async () => {
    try {
      await axios.put(`${API}/settings`, {
        paper_trading_mode: !settings.paper_trading_mode
      });
      setSettings({ ...settings, paper_trading_mode: !settings.paper_trading_mode });
      toast.success(`Switched to ${!settings.paper_trading_mode ? 'paper' : 'live'} trading mode`);
    } catch (error) {
      toast.error('Failed to update settings');
    }
  };

  const addSymbol = async () => {
    if (!newSymbol.trim()) return;
    try {
      await axios.post(`${API}/watchlist/add/${newSymbol.toUpperCase()}`);
      setWatchlist([...watchlist, newSymbol.toUpperCase()]);
      setNewSymbol('');
      toast.success(`${newSymbol.toUpperCase()} added to watchlist`);
      
      // Load quote for new symbol
      const res = await axios.get(`${API}/market/quote/${newSymbol.toUpperCase()}`);
      setQuotes({ ...quotes, [newSymbol.toUpperCase()]: res.data });
    } catch (error) {
      toast.error('Failed to add symbol');
    }
  };

  const removeSymbol = async (symbol) => {
    try {
      await axios.delete(`${API}/watchlist/remove/${symbol}`);
      setWatchlist(watchlist.filter(s => s !== symbol));
      const newQuotes = { ...quotes };
      delete newQuotes[symbol];
      setQuotes(newQuotes);
      toast.success(`${symbol} removed from watchlist`);
    } catch (error) {
      toast.error('Failed to remove symbol');
    }
  };

  const analyzeSymbol = (symbol) => {
    navigate(`/analysis?symbol=${symbol}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="animate-pulse text-2xl gradient-text">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-4 md:p-6">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <img src={logoUrl} alt="KHERIAITrades" className="h-10 w-10 rounded-lg" data-testid="dashboard-logo" />
            <h1 className="text-3xl font-bold gradient-text" data-testid="dashboard-title">KHERIAITrades</h1>
          </div>
          <div className="flex items-center gap-4">
            <Button
              data-testid="alerts-nav-btn"
              variant="outline"
              onClick={() => navigate('/alerts')}
              className="border-slate-700 text-slate-200"
            >
              <Bell className="h-4 w-4 mr-2" />
              Alerts
            </Button>
            <Button
              data-testid="settings-nav-btn"
              variant="outline"
              onClick={() => navigate('/settings')}
              className="border-slate-700 text-slate-200"
            >
              <SettingsIcon className="h-4 w-4 mr-2" />
              Settings
            </Button>
          </div>
        </div>

        {/* Control Panel */}
        <div className="glass-panel rounded-xl p-4 mb-6" data-testid="control-panel">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-3">
              <Switch 
                data-testid="ai-validation-toggle"
                checked={settings?.ai_validation_enabled}
                onCheckedChange={toggleAIValidation}
              />
              <div className="flex items-center gap-2">
                {settings?.ai_validation_enabled ? <Eye className="h-4 w-4 text-emerald-500" /> : <EyeOff className="h-4 w-4 text-slate-500" />}
                <span className="text-sm font-medium">AI Validation</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Switch 
                data-testid="trading-mode-toggle"
                checked={!settings?.paper_trading_mode}
                onCheckedChange={toggleTradingMode}
              />
              <div>
                <span className="text-sm font-medium">
                  {settings?.paper_trading_mode ? 'Paper Trading' : 'Live Trading'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <span className="text-sm text-slate-400">Confidence Threshold:</span>
              <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30" data-testid="confidence-threshold-badge">
                {settings?.confidence_threshold || 75}%+
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-12 gap-4">
          {/* Watchlist - Left Column */}
          <div className="md:col-span-2 lg:col-span-4">
            <Card className="glass-panel p-4 h-[600px]" data-testid="watchlist-card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Watchlist</h2>
                <Badge className="bg-blue-500/20 text-blue-400">Live</Badge>
              </div>
              
              <div className="flex gap-2 mb-4">
                <input
                  data-testid="add-symbol-input"
                  type="text"
                  value={newSymbol}
                  onChange={(e) => setNewSymbol(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addSymbol()}
                  placeholder="Add symbol..."
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <Button 
                  data-testid="add-symbol-btn"
                  size="sm" 
                  onClick={addSymbol}
                  className="bg-gradient-to-r from-emerald-500 to-cyan-500"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              <ScrollArea className="h-[480px]">
                <div className="space-y-2">
                  {watchlist.map(symbol => {
                    const quote = quotes[symbol];
                    return (
                      <div key={symbol} data-testid={`watchlist-item-${symbol}`} className="glass-panel p-3 rounded-lg group hover:bg-slate-800/50 transition-all">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold font-mono">{symbol}</span>
                            <Button
                              data-testid={`remove-${symbol}-btn`}
                              size="sm"
                              variant="ghost"
                              onClick={() => removeSymbol(symbol)}
                              className="opacity-0 group-hover:opacity-100 h-6 w-6 p-0"
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                          <Badge 
                            className={quote?.change_percent >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}
                          >
                            {quote?.change_percent >= 0 ? '+' : ''}{quote?.change_percent?.toFixed(2) || '0.00'}%
                          </Badge>
                        </div>
                        {quote && (
                          <div className="flex items-center justify-between">
                            <span className="text-lg font-mono font-bold">${quote.price?.toFixed(2)}</span>
                            <Button
                              data-testid={`analyze-${symbol}-btn`}
                              size="sm"
                              onClick={() => analyzeSymbol(symbol)}
                              className="bg-blue-500/20 text-blue-400 hover:bg-blue-500/30"
                            >
                              <BarChart3 className="h-3 w-3 mr-1" />
                              Analyze
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </Card>
          </div>

          {/* Hot Alerts - Middle Column */}
          <div className="md:col-span-2 lg:col-span-4">
            <Card className="glass-panel p-4 h-[600px]" data-testid="hot-alerts-card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-emerald-500" />
                  Hot Signals
                </h2>
                <Badge className="bg-emerald-500/20 text-emerald-400">{hotAlerts.length}</Badge>
              </div>

              <ScrollArea className="h-[520px]">
                <div className="space-y-3">
                  {hotAlerts.length === 0 && (
                    <div className="text-center text-slate-500 py-10">
                      <Bell className="h-12 w-12 mx-auto mb-2 opacity-30" />
                      <p>No hot signals yet</p>
                      <p className="text-sm">Analyze symbols to generate alerts</p>
                    </div>
                  )}
                  {hotAlerts.map((alert, idx) => (
                    <div key={alert.id || idx} data-testid={`hot-alert-${idx}`} className="glass-panel p-4 rounded-lg hover:bg-slate-800/50 transition-all">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Badge className={alert.signal_type === 'BUY' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}>
                            {alert.signal_type}
                          </Badge>
                          <span className="font-semibold font-mono">{alert.symbol}</span>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-slate-500">Confidence</div>
                          <div className="text-lg font-bold text-emerald-400">{alert.confidence?.toFixed(0)}%</div>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <div className="text-slate-500">Entry</div>
                          <div className="font-mono font-semibold">${alert.entry_price?.toFixed(2)}</div>
                        </div>
                        <div>
                          <div className="text-slate-500">Stop</div>
                          <div className="font-mono font-semibold text-red-400">${alert.stop_loss?.toFixed(2)}</div>
                        </div>
                        <div>
                          <div className="text-slate-500">Target</div>
                          <div className="font-mono font-semibold text-emerald-400">${alert.take_profit?.toFixed(2)}</div>
                        </div>
                      </div>
                      {alert.analysis && (
                        <p className="text-xs text-slate-400 mt-2 line-clamp-2">{alert.analysis}</p>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </Card>
          </div>

          {/* Market Overview - Right Column */}
          <div className="md:col-span-4 lg:col-span-4">
            <Card className="glass-panel p-4 h-[600px]" data-testid="market-overview-card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Market Overview</h2>
                <Badge className="bg-blue-500/20 text-blue-400">Trending</Badge>
              </div>

              <ScrollArea className="h-[520px]">
                <div className="space-y-3">
                  {trending.slice(0, 10).map((item, idx) => (
                    <div key={item.symbol} data-testid={`trending-item-${idx}`} className="glass-panel p-3 rounded-lg hover:bg-slate-800/50 transition-all cursor-pointer" onClick={() => analyzeSymbol(item.symbol)}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold font-mono">{item.symbol}</span>
                        <Badge className={item.change_percent >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}>
                          {item.change_percent >= 0 ? '+' : ''}{item.change_percent?.toFixed(2)}%
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-2xl font-mono font-bold">${item.price?.toFixed(2)}</div>
                          <div className="text-xs text-slate-500">Vol: {(item.volume / 1000000).toFixed(2)}M</div>
                        </div>
                        <div className="text-right">
                          <div className={`text-sm font-semibold ${item.change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            {item.change >= 0 ? '+' : ''}${item.change?.toFixed(2)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;