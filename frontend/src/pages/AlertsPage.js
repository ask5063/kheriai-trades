import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Bell, TrendingUp, TrendingDown, Clock } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AlertsPage = () => {
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('24');

  useEffect(() => {
    loadAlerts();
    const interval = setInterval(loadAlerts, 30000);
    return () => clearInterval(interval);
  }, [timeframe]);

  const loadAlerts = async () => {
    try {
      const res = await axios.get(`${API}/alerts/recent?hours=${timeframe}`);
      setAlerts(res.data || []);
      setLoading(false);
    } catch (error) {
      console.error('Error loading alerts:', error);
      toast.error('Failed to load alerts');
      setLoading(false);
    }
  };

  const hotAlerts = alerts.filter(a => a.confidence >= 75);
  const allAlerts = alerts;

  const AlertCard = ({ alert }) => (
    <div data-testid={`alert-${alert.id}`} className="glass-panel p-4 rounded-lg hover:bg-slate-800/50 transition-all">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          {alert.signal_type === 'BUY' ? (
            <div className="bg-emerald-500/20 p-2 rounded-lg">
              <TrendingUp className="h-5 w-5 text-emerald-400" />
            </div>
          ) : (
            <div className="bg-red-500/20 p-2 rounded-lg">
              <TrendingDown className="h-5 w-5 text-red-400" />
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-semibold font-mono">{alert.symbol}</span>
              <Badge className={alert.signal_type === 'BUY' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}>
                {alert.signal_type}
              </Badge>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
              <Clock className="h-3 w-3" />
              {new Date(alert.timestamp).toLocaleString()}
            </div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-400 mb-1">Confidence</div>
          <div className={`text-2xl font-bold ${
            alert.confidence >= 90 ? 'text-emerald-400' :
            alert.confidence >= 75 ? 'text-blue-400' : 'text-slate-400'
          }`}>
            {alert.confidence?.toFixed(0)}%
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-3">
        <div>
          <div className="text-xs text-slate-500 mb-1">Entry Price</div>
          <div className="text-lg font-mono font-semibold text-blue-400">${alert.entry_price?.toFixed(2)}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500 mb-1">Stop Loss</div>
          <div className="text-lg font-mono font-semibold text-red-400">${alert.stop_loss?.toFixed(2)}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500 mb-1">Take Profit</div>
          <div className="text-lg font-mono font-semibold text-emerald-400">${alert.take_profit?.toFixed(2)}</div>
        </div>
      </div>

      {alert.analysis && (
        <div className="bg-slate-900/50 rounded-lg p-3 text-sm text-slate-300">
          <div className="text-xs text-slate-500 mb-1">Analysis</div>
          {alert.analysis}
        </div>
      )}

      {alert.factors && Object.keys(alert.factors).length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {Object.entries(alert.factors).map(([key, value]) => (
            <Badge key={key} variant="outline" className="text-xs">
              {key}: {typeof value === 'number' ? value.toFixed(0) : value}
            </Badge>
          ))}
        </div>
      )}

      <div className="mt-3 flex gap-2">
        {alert.sent_sms && <Badge variant="outline" className="text-xs bg-blue-500/10 text-blue-400">SMS Sent</Badge>}
        {alert.sent_email && <Badge variant="outline" className="text-xs bg-purple-500/10 text-purple-400">Email Sent</Badge>}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="animate-pulse text-2xl gradient-text">Loading alerts...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button
              data-testid="back-to-dashboard-btn"
              variant="outline"
              onClick={() => navigate('/dashboard')}
              className="border-slate-700"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Dashboard
            </Button>
            <h1 className="text-3xl font-bold gradient-text" data-testid="alerts-page-title">Trading Alerts</h1>
          </div>
          <div className="flex items-center gap-2">
            <Badge className="bg-emerald-500/20 text-emerald-400">
              <Bell className="h-3 w-3 mr-1" />
              {hotAlerts.length} Hot
            </Badge>
            <Badge variant="outline">{allAlerts.length} Total</Badge>
          </div>
        </div>

        {/* Timeframe Selector */}
        <div className="flex gap-2 mb-6">
          {['24', '48', '168'].map(hours => (
            <Button
              key={hours}
              data-testid={`timeframe-${hours}-btn`}
              variant={timeframe === hours ? 'default' : 'outline'}
              onClick={() => setTimeframe(hours)}
              className={timeframe === hours ? 'bg-gradient-to-r from-emerald-500 to-cyan-500' : ''}
            >
              {hours === '24' ? 'Last 24h' : hours === '48' ? 'Last 48h' : 'Last Week'}
            </Button>
          ))}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="hot" className="w-full">
          <TabsList className="glass-panel mb-6">
            <TabsTrigger value="hot" data-testid="hot-tab">🔥 Hot Signals ({hotAlerts.length})</TabsTrigger>
            <TabsTrigger value="all" data-testid="all-tab">All Alerts ({allAlerts.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="hot">
            {hotAlerts.length === 0 ? (
              <Card className="glass-panel p-12 text-center">
                <Bell className="h-16 w-16 mx-auto mb-4 opacity-30 text-slate-500" />
                <p className="text-slate-500">No hot signals in this timeframe</p>
                <p className="text-sm text-slate-600 mt-2">High-confidence alerts (75%+) will appear here</p>
              </Card>
            ) : (
              <ScrollArea className="h-[700px]">
                <div className="space-y-4">
                  {hotAlerts.map(alert => (
                    <AlertCard key={alert.id} alert={alert} />
                  ))}
                </div>
              </ScrollArea>
            )}
          </TabsContent>

          <TabsContent value="all">
            {allAlerts.length === 0 ? (
              <Card className="glass-panel p-12 text-center">
                <Bell className="h-16 w-16 mx-auto mb-4 opacity-30 text-slate-500" />
                <p className="text-slate-500">No alerts in this timeframe</p>
                <p className="text-sm text-slate-600 mt-2">Run analysis on symbols to generate alerts</p>
              </Card>
            ) : (
              <ScrollArea className="h-[700px]">
                <div className="space-y-4">
                  {allAlerts.map(alert => (
                    <AlertCard key={alert.id} alert={alert} />
                  ))}
                </div>
              </ScrollArea>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AlertsPage;