from fastapi import FastAPI, APIRouter, HTTPException, BackgroundTasks
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import asyncio
from emergentintegrations.llm.chat import LlmChat, UserMessage
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ===== MODELS =====
class Symbol(BaseModel):
    symbol: str
    name: str
    type: str  # stock, crypto, etf
    enabled: bool = True

class Watchlist(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = "default"
    symbols: List[str] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Alert(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    symbol: str
    confidence: float
    signal_type: str  # BUY or SELL
    entry_price: float
    stop_loss: Optional[float] = None
    take_profit: Optional[float] = None
    analysis: str
    factors: Dict[str, Any] = {}
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    sent_sms: bool = False
    sent_email: bool = False

class Settings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = "default"
    alpaca_api_key: str = ""
    alpaca_secret_key: str = ""
    twilio_account_sid: str = ""
    twilio_auth_token: str = ""
    twilio_from_phone: str = ""
    user_phone: str = ""
    user_email: str = ""
    resend_api_key: str = ""
    confidence_threshold: float = 75.0
    ai_validation_enabled: bool = True
    paper_trading_mode: bool = True
    notifications_enabled: bool = True
    sms_enabled: bool = True
    email_enabled: bool = True
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AnalysisRequest(BaseModel):
    symbol: str
    timeframe: str = "1D"

class SettingsUpdate(BaseModel):
    alpaca_api_key: Optional[str] = None
    alpaca_secret_key: Optional[str] = None
    twilio_account_sid: Optional[str] = None
    twilio_auth_token: Optional[str] = None
    twilio_from_phone: Optional[str] = None
    user_phone: Optional[str] = None
    user_email: Optional[str] = None
    resend_api_key: Optional[str] = None
    confidence_threshold: Optional[float] = None
    ai_validation_enabled: Optional[bool] = None
    paper_trading_mode: Optional[bool] = None
    notifications_enabled: Optional[bool] = None
    sms_enabled: Optional[bool] = None
    email_enabled: Optional[bool] = None

class MarketData(BaseModel):
    symbol: str
    price: float
    change: float
    change_percent: float
    volume: int
    timestamp: datetime

# ===== SERVICES =====
class MarketDataService:
    def __init__(self):
        self.cache = {}
        
    async def get_quote(self, symbol: str) -> MarketData:
        """Get real-time quote data using yfinance as fallback"""
        try:
            import yfinance as yf
            ticker = yf.Ticker(symbol)
            info = ticker.info
            hist = ticker.history(period="2d")
            
            if len(hist) < 2:
                current_price = info.get('currentPrice', info.get('regularMarketPrice', 0))
                prev_close = info.get('previousClose', current_price)
            else:
                current_price = hist['Close'].iloc[-1]
                prev_close = hist['Close'].iloc[-2]
            
            change = current_price - prev_close
            change_percent = (change / prev_close * 100) if prev_close > 0 else 0
            
            return MarketData(
                symbol=symbol,
                price=float(current_price),
                change=float(change),
                change_percent=float(change_percent),
                volume=int(info.get('volume', 0)),
                timestamp=datetime.now(timezone.utc)
            )
        except Exception as e:
            logger.error(f"Error fetching quote for {symbol}: {str(e)}")
            raise HTTPException(status_code=400, detail=f"Failed to fetch market data for {symbol}")
    
    async def get_historical_bars(self, symbol: str, period: str = "1mo"):
        """Get historical bar data"""
        try:
            import yfinance as yf
            ticker = yf.Ticker(symbol)
            hist = ticker.history(period=period)
            
            bars = []
            for idx, row in hist.iterrows():
                bars.append({
                    'timestamp': idx.isoformat(),
                    'open': float(row['Open']),
                    'high': float(row['High']),
                    'low': float(row['Low']),
                    'close': float(row['Close']),
                    'volume': int(row['Volume'])
                })
            return bars
        except Exception as e:
            logger.error(f"Error fetching historical data for {symbol}: {str(e)}")
            return []

class AIAnalysisService:
    def __init__(self):
        self.api_key = os.getenv('EMERGENT_LLM_KEY')
        
    async def analyze_stock(self, symbol: str, market_data: MarketData, historical_data: List[Dict]) -> Dict:
        """Analyze stock using GPT-5.2 and generate trading signals"""
        try:
            chat = LlmChat(
                api_key=self.api_key,
                session_id=f"analysis_{symbol}_{datetime.now().timestamp()}",
                system_message="""You are an elite quantitative trading analyst with expertise in technical analysis, fundamental analysis, and market psychology. 
                Analyze the provided market data and generate high-confidence trading signals. 
                Return your analysis in JSON format with: confidence_score (0-100), signal (BUY/SELL/HOLD), 
                entry_price, stop_loss, take_profit, reasoning, and key_factors (dict with technical, fundamental, sentiment scores)."""
            ).with_model("openai", "gpt-5.2")
            
            prompt = f"""Analyze {symbol} and provide a trading recommendation:
            
Current Price: ${market_data.price}
Price Change: {market_data.change_percent:.2f}%
Volume: {market_data.volume:,}

Recent Historical Data: {json.dumps(historical_data[-10:], indent=2)}

Provide your analysis in JSON format only."""
            
            message = UserMessage(text=prompt)
            response = await chat.send_message(message)
            
            # Extract JSON from response
            try:
                if '```json' in response:
                    json_str = response.split('```json')[1].split('```')[0].strip()
                elif '```' in response:
                    json_str = response.split('```')[1].split('```')[0].strip()
                else:
                    json_str = response
                
                analysis = json.loads(json_str)
                return analysis
            except:
                # Fallback if JSON parsing fails
                return {
                    'confidence_score': 50,
                    'signal': 'HOLD',
                    'entry_price': market_data.price,
                    'stop_loss': market_data.price * 0.95,
                    'take_profit': market_data.price * 1.10,
                    'reasoning': response[:500],
                    'key_factors': {'technical': 50, 'fundamental': 50, 'sentiment': 50}
                }
        except Exception as e:
            logger.error(f"AI analysis error for {symbol}: {str(e)}")
            return {
                'confidence_score': 0,
                'signal': 'HOLD',
                'entry_price': market_data.price,
                'reasoning': f'Analysis failed: {str(e)}',
                'key_factors': {}
            }

class AlertService:
    async def send_sms_alert(self, alert: Alert, settings: Settings):
        """Send SMS alert using Twilio"""
        if not settings.sms_enabled or not settings.twilio_account_sid:
            return False
        
        try:
            from twilio.rest import Client
            client = Client(settings.twilio_account_sid, settings.twilio_auth_token)
            
            message_body = f"""🚨 KHERIAITrades Alert
{alert.signal_type} {alert.symbol}
Confidence: {alert.confidence:.1f}%
Entry: ${alert.entry_price:.2f}
Stop: ${alert.stop_loss:.2f}
Target: ${alert.take_profit:.2f}"""
            
            await asyncio.to_thread(
                client.messages.create,
                body=message_body,
                from_=settings.twilio_from_phone,
                to=settings.user_phone
            )
            return True
        except Exception as e:
            logger.error(f"SMS send error: {str(e)}")
            return False
    
    async def send_email_alert(self, alert: Alert, settings: Settings):
        """Send email alert using Resend"""
        if not settings.email_enabled or not settings.resend_api_key or not settings.user_email:
            return False
        
        try:
            import resend
            resend.api_key = settings.resend_api_key
            
            html_content = f"""<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; background: #020617; color: #f8fafc; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background: linear-gradient(to right, #10b981, #3b82f6); padding: 20px; border-radius: 8px; }}
        .signal {{ font-size: 32px; font-weight: bold; margin: 10px 0; }}
        .metrics {{ background: rgba(15, 23, 42, 0.6); padding: 15px; border-radius: 8px; margin: 10px 0; }}
        .metric {{ margin: 8px 0; font-size: 16px; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1 style="margin:0; color: white;">🎯 High-Confidence Signal Detected</h1>
        </div>
        <div class="signal" style="color: {'#10b981' if alert.signal_type == 'BUY' else '#ef4444'};">
            {alert.signal_type} {alert.symbol}
        </div>
        <div class="metrics">
            <div class="metric"><strong>Confidence:</strong> {alert.confidence:.1f}%</div>
            <div class="metric"><strong>Entry Price:</strong> ${alert.entry_price:.2f}</div>
            <div class="metric"><strong>Stop Loss:</strong> ${alert.stop_loss:.2f}</div>
            <div class="metric"><strong>Take Profit:</strong> ${alert.take_profit:.2f}</div>
        </div>
        <div style="margin-top: 15px; padding: 15px; background: rgba(15, 23, 42, 0.4); border-radius: 8px;">
            <strong>Analysis:</strong><br>{alert.analysis[:300]}
        </div>
    </div>
</body>
</html>"""
            
            params = {
                "from": os.getenv('SENDER_EMAIL', 'onboarding@resend.dev'),
                "to": [settings.user_email],
                "subject": f"🚨 {alert.signal_type} Alert: {alert.symbol} ({alert.confidence:.0f}% Confidence)",
                "html": html_content
            }
            
            await asyncio.to_thread(resend.Emails.send, params)
            return True
        except Exception as e:
            logger.error(f"Email send error: {str(e)}")
            return False

market_service = MarketDataService()
ai_service = AIAnalysisService()
alert_service = AlertService()

# ===== ENDPOINTS =====
@api_router.get("/")
async def root():
    return {"message": "KHERIAITrades API", "status": "active"}

@api_router.get("/market/quote/{symbol}")
async def get_market_quote(symbol: str):
    """Get real-time market quote"""
    data = await market_service.get_quote(symbol.upper())
    return data

@api_router.get("/market/bars/{symbol}")
async def get_market_bars(symbol: str, period: str = "1mo"):
    """Get historical bar data"""
    bars = await market_service.get_historical_bars(symbol.upper(), period)
    return {"symbol": symbol.upper(), "bars": bars}

@api_router.post("/analysis/analyze")
async def analyze_symbol(request: AnalysisRequest, background_tasks: BackgroundTasks):
    """Analyze a symbol and generate trading signals"""
    try:
        # Get settings
        settings_doc = await db.settings.find_one({"user_id": "default"}, {"_id": 0})
        if not settings_doc:
            settings = Settings()
        else:
            if isinstance(settings_doc.get('updated_at'), str):
                settings_doc['updated_at'] = datetime.fromisoformat(settings_doc['updated_at'])
            settings = Settings(**settings_doc)
        
        if not settings.ai_validation_enabled:
            raise HTTPException(status_code=400, detail="AI validation is disabled")
        
        # Get market data
        market_data = await market_service.get_quote(request.symbol)
        historical_data = await market_service.get_historical_bars(request.symbol, "1mo")
        
        # Run AI analysis
        analysis = await ai_service.analyze_stock(request.symbol, market_data, historical_data)
        
        # Create alert if confidence is high
        confidence = analysis.get('confidence_score', 0)
        if confidence >= settings.confidence_threshold:
            alert = Alert(
                symbol=request.symbol,
                confidence=confidence,
                signal_type=analysis.get('signal', 'HOLD'),
                entry_price=analysis.get('entry_price', market_data.price),
                stop_loss=analysis.get('stop_loss', market_data.price * 0.95),
                take_profit=analysis.get('take_profit', market_data.price * 1.10),
                analysis=analysis.get('reasoning', ''),
                factors=analysis.get('key_factors', {})
            )
            
            # Save alert
            alert_dict = alert.model_dump()
            alert_dict['timestamp'] = alert_dict['timestamp'].isoformat()
            await db.alerts.insert_one(alert_dict)
            
            # Send notifications in background
            if settings.notifications_enabled:
                background_tasks.add_task(alert_service.send_sms_alert, alert, settings)
                background_tasks.add_task(alert_service.send_email_alert, alert, settings)
        
        return {
            "symbol": request.symbol,
            "market_data": market_data,
            "analysis": analysis,
            "alert_triggered": confidence >= settings.confidence_threshold
        }
    except Exception as e:
        logger.error(f"Analysis error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/alerts/hot")
async def get_hot_alerts(limit: int = 20):
    """Get high-confidence alerts"""
    alerts = await db.alerts.find({}, {"_id": 0}).sort("timestamp", -1).limit(limit).to_list(limit)
    
    for alert in alerts:
        if isinstance(alert.get('timestamp'), str):
            alert['timestamp'] = datetime.fromisoformat(alert['timestamp'])
    
    return alerts

@api_router.get("/alerts/recent")
async def get_recent_alerts(hours: int = 24):
    """Get recent alerts within specified hours"""
    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    
    alerts = await db.alerts.find({}, {"_id": 0}).sort("timestamp", -1).to_list(100)
    
    filtered_alerts = []
    for alert in alerts:
        if isinstance(alert.get('timestamp'), str):
            alert['timestamp'] = datetime.fromisoformat(alert['timestamp'])
        if alert['timestamp'] > cutoff:
            filtered_alerts.append(alert)
    
    return filtered_alerts

@api_router.get("/watchlist")
async def get_watchlist():
    """Get user's watchlist"""
    watchlist = await db.watchlist.find_one({"user_id": "default"}, {"_id": 0})
    if not watchlist:
        # Create default watchlist
        default_watchlist = Watchlist(
            symbols=["AAPL", "TSLA", "NVDA", "BTC-USD", "ETH-USD", "SPY"]
        )
        wl_dict = default_watchlist.model_dump()
        wl_dict['created_at'] = wl_dict['created_at'].isoformat()
        await db.watchlist.insert_one(wl_dict)
        return default_watchlist
    
    if isinstance(watchlist.get('created_at'), str):
        watchlist['created_at'] = datetime.fromisoformat(watchlist['created_at'])
    return Watchlist(**watchlist)

@api_router.post("/watchlist/add/{symbol}")
async def add_to_watchlist(symbol: str):
    """Add symbol to watchlist"""
    watchlist = await db.watchlist.find_one({"user_id": "default"})
    if not watchlist:
        watchlist = Watchlist(symbols=[symbol.upper()])
        wl_dict = watchlist.model_dump()
        wl_dict['created_at'] = wl_dict['created_at'].isoformat()
        await db.watchlist.insert_one(wl_dict)
    else:
        if symbol.upper() not in watchlist.get('symbols', []):
            await db.watchlist.update_one(
                {"user_id": "default"},
                {"$addToSet": {"symbols": symbol.upper()}}
            )
    return {"status": "success", "symbol": symbol.upper()}

@api_router.delete("/watchlist/remove/{symbol}")
async def remove_from_watchlist(symbol: str):
    """Remove symbol from watchlist"""
    await db.watchlist.update_one(
        {"user_id": "default"},
        {"$pull": {"symbols": symbol.upper()}}
    )
    return {"status": "success", "symbol": symbol.upper()}

@api_router.get("/settings")
async def get_settings():
    """Get user settings"""
    settings = await db.settings.find_one({"user_id": "default"}, {"_id": 0})
    if not settings:
        default_settings = Settings()
        s_dict = default_settings.model_dump()
        s_dict['updated_at'] = s_dict['updated_at'].isoformat()
        await db.settings.insert_one(s_dict)
        return default_settings
    
    if isinstance(settings.get('updated_at'), str):
        settings['updated_at'] = datetime.fromisoformat(settings['updated_at'])
    return Settings(**settings)

@api_router.put("/settings")
async def update_settings(update: SettingsUpdate):
    """Update user settings"""
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    result = await db.settings.update_one(
        {"user_id": "default"},
        {"$set": update_data},
        upsert=True
    )
    
    return {"status": "success", "updated_fields": list(update_data.keys())}

@api_router.get("/market/trending")
async def get_trending_symbols():
    """Get trending symbols with market data"""
    symbols = ["AAPL", "MSFT", "GOOGL", "AMZN", "TSLA", "NVDA", "META", "BTC-USD", "ETH-USD", "SPY"]
    trending = []
    
    for symbol in symbols:
        try:
            data = await market_service.get_quote(symbol)
            trending.append(data)
        except:
            continue
    
    return trending

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()