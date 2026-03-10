import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { ArrowLeft, Save, Key, Bell, Shield } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const SettingsPage = () => {
  const navigate = useNavigate();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const res = await axios.get(`${API}/settings`);
      setSettings(res.data);
      setLoading(false);
    } catch (error) {
      console.error('Error loading settings:', error);
      toast.error('Failed to load settings');
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      await axios.put(`${API}/settings`, settings);
      toast.success('Settings saved successfully');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const updateSetting = (key, value) => {
    setSettings({ ...settings, [key]: value });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="animate-pulse text-2xl gradient-text">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-4 md:p-6">
      <div className="max-w-4xl mx-auto">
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
            <h1 className="text-3xl font-bold gradient-text" data-testid="settings-page-title">Settings</h1>
          </div>
          <Button
            data-testid="save-settings-btn"
            onClick={saveSettings}
            disabled={saving}
            className="bg-gradient-to-r from-emerald-500 to-cyan-500"
          >
            <Save className="h-4 w-4 mr-2" />
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>

        <Tabs defaultValue="api-keys" className="w-full">
          <TabsList className="glass-panel mb-6 w-full grid grid-cols-3">
            <TabsTrigger value="api-keys" data-testid="api-keys-tab">
              <Key className="h-4 w-4 mr-2" />
              API Keys
            </TabsTrigger>
            <TabsTrigger value="notifications" data-testid="notifications-tab">
              <Bell className="h-4 w-4 mr-2" />
              Alerts
            </TabsTrigger>
            <TabsTrigger value="trading" data-testid="trading-tab">
              <Shield className="h-4 w-4 mr-2" />
              Trading
            </TabsTrigger>
          </TabsList>

          {/* API Keys Tab */}
          <TabsContent value="api-keys">
            <div className="space-y-6">
              <Card className="glass-panel p-6" data-testid="alpaca-settings-card">
                <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <span className="bg-blue-500/20 p-2 rounded-lg">📈</span>
                  Alpaca Market Data
                </h3>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="alpaca-key">API Key</Label>
                    <Input
                      id="alpaca-key"
                      data-testid="alpaca-api-key-input"
                      type="password"
                      value={settings.alpaca_api_key}
                      onChange={(e) => updateSetting('alpaca_api_key', e.target.value)}
                      placeholder="Enter Alpaca API Key"
                      className="bg-slate-900 border-slate-700 mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="alpaca-secret">Secret Key</Label>
                    <Input
                      id="alpaca-secret"
                      data-testid="alpaca-secret-key-input"
                      type="password"
                      value={settings.alpaca_secret_key}
                      onChange={(e) => updateSetting('alpaca_secret_key', e.target.value)}
                      placeholder="Enter Alpaca Secret Key"
                      className="bg-slate-900 border-slate-700 mt-1"
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    Get your Alpaca API keys from <a href="https://alpaca.markets" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">alpaca.markets</a>
                  </p>
                </div>
              </Card>

              <Card className="glass-panel p-6" data-testid="twilio-settings-card">
                <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <span className="bg-emerald-500/20 p-2 rounded-lg">📱</span>
                  Twilio SMS Alerts
                </h3>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="twilio-sid">Account SID</Label>
                    <Input
                      id="twilio-sid"
                      data-testid="twilio-sid-input"
                      type="password"
                      value={settings.twilio_account_sid}
                      onChange={(e) => updateSetting('twilio_account_sid', e.target.value)}
                      placeholder="Enter Twilio Account SID"
                      className="bg-slate-900 border-slate-700 mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="twilio-token">Auth Token</Label>
                    <Input
                      id="twilio-token"
                      data-testid="twilio-token-input"
                      type="password"
                      value={settings.twilio_auth_token}
                      onChange={(e) => updateSetting('twilio_auth_token', e.target.value)}
                      placeholder="Enter Twilio Auth Token"
                      className="bg-slate-900 border-slate-700 mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="twilio-phone">Twilio Phone Number</Label>
                    <Input
                      id="twilio-phone"
                      data-testid="twilio-phone-input"
                      type="text"
                      value={settings.twilio_from_phone}
                      onChange={(e) => updateSetting('twilio_from_phone', e.target.value)}
                      placeholder="+1234567890"
                      className="bg-slate-900 border-slate-700 mt-1"
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    Get Twilio credentials from <a href="https://twilio.com" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">twilio.com</a>
                  </p>
                </div>
              </Card>

              <Card className="glass-panel p-6" data-testid="resend-settings-card">
                <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <span className="bg-purple-500/20 p-2 rounded-lg">📧</span>
                  Resend Email Alerts
                </h3>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="resend-key">API Key</Label>
                    <Input
                      id="resend-key"
                      data-testid="resend-api-key-input"
                      type="password"
                      value={settings.resend_api_key}
                      onChange={(e) => updateSetting('resend_api_key', e.target.value)}
                      placeholder="Enter Resend API Key"
                      className="bg-slate-900 border-slate-700 mt-1"
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    Get your Resend API key from <a href="https://resend.com" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">resend.com</a>
                  </p>
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications">
            <div className="space-y-6">
              <Card className="glass-panel p-6" data-testid="notification-settings-card">
                <h3 className="text-xl font-semibold mb-4">Alert Preferences</h3>
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Enable Notifications</Label>
                      <p className="text-xs text-slate-500 mt-1">Receive alerts for high-confidence signals</p>
                    </div>
                    <Switch
                      data-testid="notifications-enabled-switch"
                      checked={settings.notifications_enabled}
                      onCheckedChange={(checked) => updateSetting('notifications_enabled', checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>SMS Alerts</Label>
                      <p className="text-xs text-slate-500 mt-1">Send text messages for hot signals</p>
                    </div>
                    <Switch
                      data-testid="sms-enabled-switch"
                      checked={settings.sms_enabled}
                      onCheckedChange={(checked) => updateSetting('sms_enabled', checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Email Alerts</Label>
                      <p className="text-xs text-slate-500 mt-1">Send email notifications with analysis</p>
                    </div>
                    <Switch
                      data-testid="email-enabled-switch"
                      checked={settings.email_enabled}
                      onCheckedChange={(checked) => updateSetting('email_enabled', checked)}
                    />
                  </div>

                  <div className="border-t border-slate-700 pt-6">
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="user-phone">Your Phone Number</Label>
                        <Input
                          id="user-phone"
                          data-testid="user-phone-input"
                          type="text"
                          value={settings.user_phone}
                          onChange={(e) => updateSetting('user_phone', e.target.value)}
                          placeholder="+1234567890"
                          className="bg-slate-900 border-slate-700 mt-1"
                        />
                      </div>
                      <div>
                        <Label htmlFor="user-email">Your Email</Label>
                        <Input
                          id="user-email"
                          data-testid="user-email-input"
                          type="email"
                          value={settings.user_email}
                          onChange={(e) => updateSetting('user_email', e.target.value)}
                          placeholder="your@email.com"
                          className="bg-slate-900 border-slate-700 mt-1"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* Trading Tab */}
          <TabsContent value="trading">
            <div className="space-y-6">
              <Card className="glass-panel p-6" data-testid="trading-settings-card">
                <h3 className="text-xl font-semibold mb-4">Trading Configuration</h3>
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>AI Validation</Label>
                      <p className="text-xs text-slate-500 mt-1">Enable AI-powered signal analysis</p>
                    </div>
                    <Switch
                      data-testid="ai-validation-switch"
                      checked={settings.ai_validation_enabled}
                      onCheckedChange={(checked) => updateSetting('ai_validation_enabled', checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Paper Trading Mode</Label>
                      <p className="text-xs text-slate-500 mt-1">Use virtual money for testing strategies</p>
                    </div>
                    <Switch
                      data-testid="paper-trading-switch"
                      checked={settings.paper_trading_mode}
                      onCheckedChange={(checked) => updateSetting('paper_trading_mode', checked)}
                    />
                  </div>

                  <div className="border-t border-slate-700 pt-6">
                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Label>Confidence Threshold</Label>
                          <span className="text-lg font-bold text-emerald-400" data-testid="confidence-threshold-display">
                            {settings.confidence_threshold}%
                          </span>
                        </div>
                        <Slider
                          data-testid="confidence-threshold-slider"
                          value={[settings.confidence_threshold]}
                          onValueChange={(value) => updateSetting('confidence_threshold', value[0])}
                          min={50}
                          max={95}
                          step={5}
                          className="mt-2"
                        />
                        <p className="text-xs text-slate-500 mt-2">
                          Only trigger alerts for signals with confidence above this threshold
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="glass-panel p-6 border-emerald-500/30">
                <h3 className="text-lg font-semibold mb-2 text-emerald-400">✅ Active Configuration</h3>
                <div className="space-y-2 text-sm">
                  <p className="text-slate-300">
                    Mode: <span className="font-bold">{settings.paper_trading_mode ? 'Paper Trading' : 'Live Trading'}</span>
                  </p>
                  <p className="text-slate-300">
                    AI Analysis: <span className="font-bold">{settings.ai_validation_enabled ? 'Enabled' : 'Disabled'}</span>
                  </p>
                  <p className="text-slate-300">
                    Alert Threshold: <span className="font-bold">{settings.confidence_threshold}%</span>
                  </p>
                  <p className="text-slate-300">
                    Notifications: <span className="font-bold">
                      {settings.notifications_enabled ? 
                        `${settings.sms_enabled ? 'SMS' : ''}${settings.sms_enabled && settings.email_enabled ? ' + ' : ''}${settings.email_enabled ? 'Email' : ''}` 
                        : 'Disabled'}
                    </span>
                  </p>
                </div>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default SettingsPage;
