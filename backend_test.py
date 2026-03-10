import requests
import sys
import json
from datetime import datetime
import time

class KHERIAITradesAPITester:
    def __init__(self, base_url="https://kheria-signals.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        
    def run_test(self, name, method, endpoint, expected_status, data=None, timeout=30):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=timeout)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=timeout)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=timeout)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=timeout)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, dict) and len(str(response_data)) < 500:
                        print(f"   Response: {response_data}")
                    elif isinstance(response_data, list):
                        print(f"   Response: List with {len(response_data)} items")
                except:
                    print(f"   Response: Non-JSON or large response")
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Raw response: {response.text[:200]}")

            return success, response.json() if response.headers.get('content-type', '').startswith('application/json') else response.text

        except requests.exceptions.Timeout:
            print(f"❌ Failed - Request timeout after {timeout}s")
            return False, {}
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API Endpoint", "GET", "", 200)

    def test_market_quote(self, symbol="AAPL"):
        """Test market quote endpoint"""
        return self.run_test(f"Market Quote - {symbol}", "GET", f"market/quote/{symbol}", 200)

    def test_market_bars(self, symbol="AAPL"):
        """Test historical bars endpoint"""
        return self.run_test(f"Market Bars - {symbol}", "GET", f"market/bars/{symbol}?period=5d", 200)

    def test_market_trending(self):
        """Test trending symbols endpoint"""
        return self.run_test("Trending Symbols", "GET", "market/trending", 200)

    def test_get_watchlist(self):
        """Test get watchlist"""
        return self.run_test("Get Watchlist", "GET", "watchlist", 200)

    def test_add_to_watchlist(self, symbol="MSFT"):
        """Test add symbol to watchlist"""
        return self.run_test(f"Add to Watchlist - {symbol}", "POST", f"watchlist/add/{symbol}", 200)

    def test_remove_from_watchlist(self, symbol="MSFT"):
        """Test remove symbol from watchlist"""
        return self.run_test(f"Remove from Watchlist - {symbol}", "DELETE", f"watchlist/remove/{symbol}", 200)

    def test_get_settings(self):
        """Test get settings"""
        return self.run_test("Get Settings", "GET", "settings", 200)

    def test_update_settings(self):
        """Test update settings"""
        update_data = {
            "confidence_threshold": 80.0,
            "paper_trading_mode": True
        }
        return self.run_test("Update Settings", "PUT", "settings", 200, update_data)

    def test_hot_alerts(self):
        """Test get hot alerts"""
        return self.run_test("Hot Alerts", "GET", "alerts/hot?limit=10", 200)

    def test_recent_alerts(self):
        """Test get recent alerts"""
        return self.run_test("Recent Alerts", "GET", "alerts/recent?hours=24", 200)

    def test_ai_analysis(self, symbol="AAPL"):
        """Test AI analysis - this may take longer"""
        analysis_data = {
            "symbol": symbol,
            "timeframe": "1D"
        }
        print(f"\n⚠️  AI Analysis may take 10-20 seconds due to GPT-5.2 processing...")
        return self.run_test(f"AI Analysis - {symbol}", "POST", "analysis/analyze", 200, analysis_data, timeout=60)

def main():
    print("🚀 KHERIAITrades API Test Suite")
    print("=" * 50)
    
    tester = KHERIAITradesAPITester()
    
    # Test basic endpoints first
    print("\n📊 Testing Basic Endpoints...")
    tester.test_root_endpoint()
    
    # Test market data
    print("\n📈 Testing Market Data...")
    tester.test_market_quote("AAPL")
    tester.test_market_quote("BTC-USD")  # Test crypto
    tester.test_market_bars("TSLA")
    tester.test_market_trending()
    
    # Test watchlist management
    print("\n📋 Testing Watchlist Management...")
    watchlist_success, watchlist_data = tester.test_get_watchlist()
    tester.test_add_to_watchlist("MSFT")
    tester.test_remove_from_watchlist("MSFT")
    
    # Test settings
    print("\n⚙️  Testing Settings...")
    settings_success, settings_data = tester.test_get_settings()
    tester.test_update_settings()
    
    # Test alerts
    print("\n🔔 Testing Alerts...")
    tester.test_hot_alerts()
    tester.test_recent_alerts()
    
    # Test AI analysis (this is the most important and complex endpoint)
    print("\n🤖 Testing AI Analysis...")
    analysis_success, analysis_data = tester.test_ai_analysis("AAPL")
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        failed_tests = tester.tests_run - tester.tests_passed
        print(f"⚠️  {failed_tests} test(s) failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())