import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ArrowLeft, TrendingUp, TrendingDown, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AnalysisPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const symbolParam = searchParams.get('symbol');
  
  const [symbol, setSymbol] = useState(symbolParam || 'AAPL');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [marketData, setMarketData] = useState(null);
  const [historicalData, setHistoricalData] = useState([]);

  useEffect(() => {
    if (symbolParam) {
      runAnalysis(symbolParam);
    }
  }, [symbolParam]);

  const runAnalysis = async (targetSymbol) => {
    const sym = targetSymbol || symbol;
    if (!sym.trim()) return;

    setAnalyzing(true);
    try {
      const [analysisRes, barsRes] = await Promise.all([
        axios.post(`${API}/analysis/analyze`, { symbol: sym.toUpperCase() }),
        axios.get(`${API}/market/bars/${sym.toUpperCase()}?period=1mo`)
      ]);

      setAnalysis(analysisRes.data.analysis);
      setMarketData(analysisRes.data.market_data);
      setHistoricalData(barsRes.data.bars || []);

      if (analysisRes.data.alert_triggered) {
        toast.success(`🚨 High-confidence ${analysisRes.data.analysis.signal} signal generated!`, {
          duration: 5000
        });
      }
    } catch (error) {
      console.error('Analysis error:', error);
      toast.error(error.response?.data?.detail || 'Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const chartData = historicalData.map(bar => ({
    date: new Date(bar.timestamp).toLocaleDateString(),
    price: bar.close,
    volume: bar.volume
  }));

  return (
    <div className="min-h-screen bg-slate-950 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button
            data-testid="back-to-dashboard-btn"
            variant="outline"
            onClick={() => navigate('/dashboard')}
            className="border-slate-700"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Dashboard
          </Button>
          <h1 className="text-3xl font-bold gradient-text" data-testid="analysis-page-title">AI Analysis</h1>
        </div>

        {/* Analysis Input */}
        <Card className="glass-panel p-6 mb-6" data-testid="analysis-input-card">
          <div className="flex gap-4">
            <input
              data-testid="symbol-input"
              type="text"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              onKeyPress={(e) => e.key === 'Enter' && runAnalysis()}
              placeholder="Enter symbol (e.g., AAPL, BTC-USD)"
              className="flex-1 bg-slate-900 border border-slate-700 rounded-md px-4 py-3 text-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <Button
              data-testid="analyze-btn"
              onClick={() => runAnalysis()}
              disabled={analyzing}
              className="bg-gradient-to-r from-emerald-500 to-cyan-500 text-white px-8"
            >
              {analyzing ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Analyzing...</>
              ) : (
                <>Analyze with AI</>
              )}
            </Button>
          </div>
        </Card>

        {/* Results */}
        {analysis && (
          <div className="grid md:grid-cols-3 gap-6">
            {/* Signal Card */}
            <Card className="glass-panel p-6" data-testid="signal-card">
              <div className="text-center">
                <div className="text-sm text-slate-400 mb-2">Signal</div>
                <div className={`text-5xl font-bold mb-4 ${analysis.signal === 'BUY' ? 'text-emerald-400' : analysis.signal === 'SELL' ? 'text-red-400' : 'text-slate-400'}`}>
                  {analysis.signal === 'BUY' && <TrendingUp className="h-16 w-16 mx-auto" />}
                  {analysis.signal === 'SELL' && <TrendingDown className="h-16 w-16 mx-auto" />}
                </div>
                <Badge 
                  className={`text-2xl py-2 px-6 ${analysis.signal === 'BUY' ? 'bg-emerald-500/20 text-emerald-400' : analysis.signal === 'SELL' ? 'bg-red-500/20 text-red-400' : 'bg-slate-500/20 text-slate-400'}`}
                  data-testid="signal-badge"
                >
                  {analysis.signal}
                </Badge>
              </div>
            </Card>

            {/* Confidence Card */}
            <Card className="glass-panel p-6" data-testid="confidence-card">
              <div className="text-sm text-slate-400 mb-2">AI Confidence Score</div>
              <div className="text-5xl font-bold mb-4 text-emerald-400" data-testid="confidence-score">
                {analysis.confidence_score?.toFixed(0)}%
              </div>
              <Progress value={analysis.confidence_score} className="h-3 mb-2" />
              <div className="text-xs text-slate-500">
                {analysis.confidence_score >= 75 ? 'High Confidence - Alert Triggered' : 'Below threshold'}
              </div>
            </Card>

            {/* Market Data Card */}
            <Card className="glass-panel p-6" data-testid="market-data-card">
              <div className="text-sm text-slate-400 mb-2">Current Price</div>
              <div className="text-4xl font-mono font-bold mb-2">${marketData?.price?.toFixed(2)}</div>
              <Badge className={marketData?.change_percent >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}>
                {marketData?.change_percent >= 0 ? '+' : ''}{marketData?.change_percent?.toFixed(2)}%
              </Badge>
              <div className="mt-3 text-xs text-slate-500">
                Volume: {(marketData?.volume / 1000000).toFixed(2)}M
              </div>
            </Card>

            {/* Trade Levels */}
            <Card className="glass-panel p-6 md:col-span-3" data-testid="trade-levels-card">
              <h3 className="text-xl font-semibold mb-4">Recommended Levels</h3>
              <div className="grid md:grid-cols-3 gap-6">
                <div>
                  <div className="text-sm text-slate-400 mb-1">Entry Price</div>
                  <div className="text-3xl font-mono font-bold text-blue-400">${analysis.entry_price?.toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-sm text-slate-400 mb-1">Stop Loss</div>
                  <div className="text-3xl font-mono font-bold text-red-400">${analysis.stop_loss?.toFixed(2)}</div>
                  <div className="text-xs text-slate-500 mt-1">
                    Risk: {((1 - analysis.stop_loss / analysis.entry_price) * 100).toFixed(1)}%
                  </div>
                </div>
                <div>
                  <div className="text-sm text-slate-400 mb-1">Take Profit</div>
                  <div className="text-3xl font-mono font-bold text-emerald-400">${analysis.take_profit?.toFixed(2)}</div>
                  <div className="text-xs text-slate-500 mt-1">
                    Reward: {((analysis.take_profit / analysis.entry_price - 1) * 100).toFixed(1)}%
                  </div>
                </div>
              </div>
            </Card>

            {/* Multi-Factor Analysis */}
            {analysis.key_factors && Object.keys(analysis.key_factors).length > 0 && (
              <Card className="glass-panel p-6 md:col-span-3" data-testid="factors-card">
                <h3 className="text-xl font-semibold mb-4">Multi-Factor Analysis</h3>
                <div className="grid md:grid-cols-3 gap-6">
                  {Object.entries(analysis.key_factors).map(([key, value]) => (
                    <div key={key}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm capitalize">{key}</span>
                        <span className="text-sm font-bold">{typeof value === 'number' ? value.toFixed(0) : value}%</span>
                      </div>
                      <Progress value={typeof value === 'number' ? value : 0} className="h-2" />
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Chart */}
            {chartData.length > 0 && (
              <Card className="glass-panel p-6 md:col-span-3" data-testid="price-chart-card">
                <h3 className="text-xl font-semibold mb-4">30-Day Price History</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="date" stroke="#64748b" style={{ fontSize: 10 }} />
                    <YAxis stroke="#64748b" style={{ fontSize: 10 }} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#0f172a', 
                        border: '1px solid #334155',
                        borderRadius: 8,
                        fontSize: 12
                      }}
                    />
                    <Line type="monotone" dataKey="price" stroke="#3b82f6" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            )}

            {/* Reasoning */}
            {analysis.reasoning && (
              <Card className="glass-panel p-6 md:col-span-3" data-testid="reasoning-card">
                <h3 className="text-xl font-semibold mb-4">AI Analysis Summary</h3>
                <p className="text-slate-300 leading-relaxed">{analysis.reasoning}</p>
              </Card>
            )}
          </div>
        )}

        {/* Empty State */}
        {!analysis && !analyzing && (
          <Card className="glass-panel p-12 text-center">
            <div className="text-slate-500 mb-4">
              <TrendingUp className="h-20 w-20 mx-auto opacity-30 mb-4" />
              <p className="text-xl">Enter a symbol and click Analyze</p>
              <p className="text-sm mt-2">Get AI-powered trading signals with confidence scores</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default AnalysisPage;