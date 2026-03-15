#!/usr/bin/env python3
"""
JRS Guitar Canva Backend API Test Suite
Tests all backend APIs with realistic guitar learning data
"""

import requests
import json
import sys
import time
from datetime import datetime, timedelta
from typing import Dict, Any, Optional

# Configuration
BASE_URL = "https://guitar-study-canvas.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    END = '\033[0m'
    BOLD = '\033[1m'

class BackendTester:
    def __init__(self):
        self.base_url = BASE_URL
        self.headers = HEADERS.copy()
        self.token = None
        self.user_id = None
        self.test_results = []
        self.song_id = None
        
    def log_result(self, test_name: str, success: bool, message: str, details: str = ""):
        """Log test result"""
        status = f"{Colors.GREEN}✅ PASS{Colors.END}" if success else f"{Colors.RED}❌ FAIL{Colors.END}"
        print(f"{status} {test_name}: {message}")
        if details:
            print(f"   {Colors.BLUE}Details:{Colors.END} {details}")
        
        self.test_results.append({
            'test': test_name,
            'success': success,
            'message': message,
            'details': details
        })
        
    def make_request(self, method: str, endpoint: str, data: Dict[Any, Any] = None, use_auth: bool = False) -> tuple:
        """Make HTTP request and return (success, response, status_code)"""
        url = f"{self.base_url}{endpoint}"
        headers = self.headers.copy()
        
        if use_auth and self.token:
            headers["Authorization"] = f"Bearer {self.token}"
            
        try:
            if method.upper() == "GET":
                response = requests.get(url, headers=headers, timeout=30)
            elif method.upper() == "POST":
                response = requests.post(url, headers=headers, json=data, timeout=30)
            elif method.upper() == "PUT":
                response = requests.put(url, headers=headers, json=data, timeout=30)
            elif method.upper() == "DELETE":
                response = requests.delete(url, headers=headers, timeout=30)
            else:
                return False, {"error": "Unsupported method"}, 0
                
            return True, response.json() if response.text else {}, response.status_code
        except requests.exceptions.RequestException as e:
            return False, {"error": str(e)}, 0
        except json.JSONDecodeError:
            return False, {"error": "Invalid JSON response"}, response.status_code if 'response' in locals() else 0
    
    def test_health_check(self):
        """Test API health check"""
        print(f"\n{Colors.BOLD}=== Health Check ==={Colors.END}")
        
        success, response, status = self.make_request("GET", "/health")
        if success and status == 200:
            self.log_result("Health Check", True, "API is running")
        else:
            self.log_result("Health Check", False, f"API not responding: {response}")
            
    def test_user_registration(self):
        """Test user registration with realistic data"""
        print(f"\n{Colors.BOLD}=== Authentication Tests ==={Colors.END}")
        
        # Test user registration
        user_data = {
            "email": f"guitarist_{int(time.time())}@guitarstudio.com",
            "password": "MyGuitar123!",
            "name": "Carlos Silva"
        }
        
        success, response, status = self.make_request("POST", "/auth/register", user_data)
        
        if success and status == 200 and "token" in response:
            self.token = response["token"]
            self.user_id = response["user"]["id"]
            self.log_result("User Registration", True, 
                          f"User registered successfully - ID: {self.user_id}")
        else:
            self.log_result("User Registration", False, 
                          f"Registration failed: {response}", f"Status: {status}")
            
    def test_user_login(self):
        """Test user login with the registered user"""
        if not self.user_id:
            self.log_result("User Login", False, "Skipped - No user registered")
            return
            
        # We need to use a known user for login test, let's create a new one
        login_user = {
            "email": f"login_test_{int(time.time())}@guitarstudio.com",
            "password": "Guitar2024!",
            "name": "Ana Maria"
        }
        
        # Register first
        success, reg_response, reg_status = self.make_request("POST", "/auth/register", login_user)
        
        if not (success and reg_status == 200):
            self.log_result("User Login", False, "Could not create test user for login")
            return
            
        # Now test login
        login_data = {
            "email": login_user["email"],
            "password": login_user["password"]
        }
        
        success, response, status = self.make_request("POST", "/auth/login", login_data)
        
        if success and status == 200 and "token" in response:
            self.log_result("User Login", True, "Login successful with valid credentials")
        else:
            self.log_result("User Login", False, 
                          f"Login failed: {response}", f"Status: {status}")
            
    def test_get_current_user(self):
        """Test getting current user info"""
        if not self.token:
            self.log_result("Get Current User", False, "Skipped - No auth token")
            return
            
        success, response, status = self.make_request("GET", "/auth/me", use_auth=True)
        
        if success and status == 200 and "id" in response:
            self.log_result("Get Current User", True, 
                          f"Retrieved user info - Name: {response.get('name', 'N/A')}")
        else:
            self.log_result("Get Current User", False, 
                          f"Failed to get user info: {response}", f"Status: {status}")
            
    def test_canvas_operations(self):
        """Test canvas CRUD operations"""
        print(f"\n{Colors.BOLD}=== Canvas Tests ==={Colors.END}")
        
        if not self.token:
            self.log_result("Canvas Tests", False, "Skipped - No auth token")
            return
            
        # Test GET canvas (should create empty one if doesn't exist)
        success, response, status = self.make_request("GET", "/canvas", use_auth=True)
        
        if success and status == 200:
            self.log_result("Get Canvas", True, "Canvas retrieved successfully")
        else:
            self.log_result("Get Canvas", False, 
                          f"Failed to get canvas: {response}", f"Status: {status}")
            return
            
        # Test PUT canvas (update with guitar learning data)
        canvas_update = {
            "objetivo_musical": "Dominar blues e rock clássico brasileiro",
            "musicos_referencia": ["BB King", "Eric Clapton", "Pepeu Gomes"],
            "ciclo_estudos": "Segunda: Técnica, Terça: Harmonia, Quarta: Repertório",
            "metas": ["Tocar 'Tears in Heaven' completa", "Improviso em pentatônica"],
            "materiais_referencia": ["Método Henrique Pinto", "Blues Guitar Course"],
            "harmonia": "Estudando progressões I-IV-V em várias tonalidades",
            "fraseado": "Trabalhando bends e vibratos característicos do blues",
            "tecnica": "Exercícios de digitação e palhetada alternada"
        }
        
        success, response, status = self.make_request("PUT", "/canvas", canvas_update, use_auth=True)
        
        if success and status == 200:
            self.log_result("Update Canvas", True, "Canvas updated with learning plan")
        else:
            self.log_result("Update Canvas", False, 
                          f"Failed to update canvas: {response}", f"Status: {status}")
            
    def test_song_operations(self):
        """Test song/repertoire CRUD operations"""
        print(f"\n{Colors.BOLD}=== Songs/Repertoire Tests ==={Colors.END}")
        
        if not self.token:
            self.log_result("Songs Tests", False, "Skipped - No auth token")
            return
            
        # Test CREATE song
        song_data = {
            "title": "Hotel California",
            "artist": "Eagles",
            "difficulty": "hard",
            "status": "learning",
            "bpm_current": 65,
            "bpm_target": 75,
            "notes": "Focando no solo inicial, ainda preciso melhorar a fluidez"
        }
        
        success, response, status = self.make_request("POST", "/songs", song_data, use_auth=True)
        
        if success and status == 200 and "id" in response:
            self.song_id = response["id"]
            self.log_result("Create Song", True, 
                          f"Song created - {song_data['title']} by {song_data['artist']}")
        else:
            self.log_result("Create Song", False, 
                          f"Failed to create song: {response}", f"Status: {status}")
            return
            
        # Test GET all songs
        success, response, status = self.make_request("GET", "/songs", use_auth=True)
        
        if success and status == 200 and isinstance(response, list):
            self.log_result("Get All Songs", True, f"Retrieved {len(response)} songs")
        else:
            self.log_result("Get All Songs", False, 
                          f"Failed to get songs: {response}", f"Status: {status}")
            
        # Test GET specific song
        if self.song_id:
            success, response, status = self.make_request("GET", f"/songs/{self.song_id}", use_auth=True)
            
            if success and status == 200 and "id" in response:
                self.log_result("Get Specific Song", True, 
                              f"Retrieved song: {response.get('title', 'N/A')}")
            else:
                self.log_result("Get Specific Song", False, 
                              f"Failed to get song: {response}", f"Status: {status}")
                
        # Test UPDATE song
        if self.song_id:
            update_data = {
                "title": "Hotel California",
                "artist": "Eagles", 
                "difficulty": "hard",
                "status": "practicing",
                "bpm_current": 70,
                "bpm_target": 75,
                "notes": "Melhorei bastante! Agora consigo tocar a 70 BPM"
            }
            
            success, response, status = self.make_request("PUT", f"/songs/{self.song_id}", 
                                                        update_data, use_auth=True)
            
            if success and status == 200:
                self.log_result("Update Song", True, "Song progress updated successfully")
            else:
                self.log_result("Update Song", False, 
                              f"Failed to update song: {response}", f"Status: {status}")
                
    def test_study_sessions(self):
        """Test study session operations"""
        print(f"\n{Colors.BOLD}=== Study Sessions Tests ==={Colors.END}")
        
        if not self.token:
            self.log_result("Sessions Tests", False, "Skipped - No auth token")
            return
            
        # Create multiple study sessions with different focus areas
        sessions_data = [
            {
                "duration": 45,
                "focus_area": "tecnica",
                "notes": "Exercícios de digitação com metrônomo, muito progresso!",
                "bpm_achieved": 120
            },
            {
                "duration": 30,
                "focus_area": "harmonia", 
                "notes": "Estudei progressões de bossa nova, ainda preciso praticar mais",
                "bpm_achieved": None
            },
            {
                "duration": 60,
                "focus_area": "repertorio",
                "notes": "Trabalhei Hotel California, consegui tocar até o primeiro solo",
                "bpm_achieved": 70
            }
        ]
        
        created_sessions = 0
        for session_data in sessions_data:
            success, response, status = self.make_request("POST", "/sessions", 
                                                        session_data, use_auth=True)
            
            if success and status == 200:
                created_sessions += 1
                
        if created_sessions == len(sessions_data):
            self.log_result("Create Sessions", True, 
                          f"Created {created_sessions} practice sessions")
        else:
            self.log_result("Create Sessions", False, 
                          f"Only created {created_sessions}/{len(sessions_data)} sessions")
            
        # Test GET sessions list
        success, response, status = self.make_request("GET", "/sessions", use_auth=True)
        
        if success and status == 200 and isinstance(response, list):
            self.log_result("Get Sessions List", True, 
                          f"Retrieved {len(response)} practice sessions")
        else:
            self.log_result("Get Sessions List", False, 
                          f"Failed to get sessions: {response}", f"Status: {status}")
            
        # Test GET session statistics
        success, response, status = self.make_request("GET", "/sessions/stats", use_auth=True)
        
        if success and status == 200 and "total_minutes" in response:
            stats = response
            self.log_result("Get Session Stats", True, 
                          f"30-day stats: {stats['total_minutes']} min, "
                          f"{stats['total_sessions']} sessions")
            
            # Log focus area breakdown
            if "focus_breakdown" in stats:
                breakdown = ", ".join([f"{area}: {mins}min" 
                                     for area, mins in stats["focus_breakdown"].items()])
                print(f"   {Colors.BLUE}Focus Areas:{Colors.END} {breakdown}")
        else:
            self.log_result("Get Session Stats", False, 
                          f"Failed to get stats: {response}", f"Status: {status}")
            
    def test_ai_assistant(self):
        """Test AI assistant endpoint"""
        print(f"\n{Colors.BOLD}=== AI Assistant Tests ==={Colors.END}")
        
        if not self.token:
            self.log_result("AI Assistant", False, "Skipped - No auth token")
            return
            
        # Test AI advice request with guitar-specific question
        ai_request = {
            "message": "Como posso melhorar minha técnica de bend na guitarra? Tenho dificuldade em fazer bends afinados.",
            "context": {
                "current_skill": "intermediate",
                "focus_area": "blues_techniques"
            }
        }
        
        success, response, status = self.make_request("POST", "/ai/advice", 
                                                    ai_request, use_auth=True)
        
        if success and status == 200 and "response" in response:
            ai_response = response["response"]
            self.log_result("AI Guitar Advice", True, 
                          f"Received AI advice ({len(ai_response)} chars)")
            print(f"   {Colors.BLUE}AI Response preview:{Colors.END} {ai_response[:100]}...")
        else:
            self.log_result("AI Guitar Advice", False, 
                          f"AI request failed: {response}", f"Status: {status}")
            
    def test_authentication_required(self):
        """Test that protected endpoints require authentication"""
        print(f"\n{Colors.BOLD}=== Security Tests ==={Colors.END}")
        
        # Test accessing protected endpoint without token
        success, response, status = self.make_request("GET", "/canvas")
        
        if status == 401 or status == 403:
            self.log_result("Auth Required - Canvas", True, "Canvas endpoint properly protected")
        else:
            self.log_result("Auth Required - Canvas", False, 
                          f"Canvas accessible without auth: {status}")
            
        # Test with invalid token
        old_token = self.token
        self.token = "invalid_token_12345"
        
        success, response, status = self.make_request("GET", "/auth/me", use_auth=True)
        
        if status == 401:
            self.log_result("Invalid Token Rejection", True, "Invalid token properly rejected")
        else:
            self.log_result("Invalid Token Rejection", False, 
                          f"Invalid token not rejected: {status}")
            
        # Restore valid token
        self.token = old_token
        
    def test_delete_song(self):
        """Test song deletion"""
        if not self.token or not self.song_id:
            self.log_result("Delete Song", False, "Skipped - No song to delete")
            return
            
        success, response, status = self.make_request("DELETE", f"/songs/{self.song_id}", 
                                                    use_auth=True)
        
        if success and status == 200:
            self.log_result("Delete Song", True, "Song deleted successfully")
        else:
            self.log_result("Delete Song", False, 
                          f"Failed to delete song: {response}", f"Status: {status}")
    
    def print_summary(self):
        """Print test summary"""
        print(f"\n{Colors.BOLD}=== TEST SUMMARY ==={Colors.END}")
        
        passed = sum(1 for result in self.test_results if result['success'])
        total = len(self.test_results)
        
        print(f"Total Tests: {total}")
        print(f"{Colors.GREEN}Passed: {passed}{Colors.END}")
        print(f"{Colors.RED}Failed: {total - passed}{Colors.END}")
        
        if total - passed > 0:
            print(f"\n{Colors.BOLD}Failed Tests:{Colors.END}")
            for result in self.test_results:
                if not result['success']:
                    print(f"  {Colors.RED}❌{Colors.END} {result['test']}: {result['message']}")
                    if result['details']:
                        print(f"     {result['details']}")
                        
        success_rate = (passed / total * 100) if total > 0 else 0
        color = Colors.GREEN if success_rate >= 80 else Colors.YELLOW if success_rate >= 60 else Colors.RED
        print(f"\n{Colors.BOLD}Success Rate: {color}{success_rate:.1f}%{Colors.END}")
        
        return passed == total
        
    def run_all_tests(self):
        """Run all backend API tests"""
        print(f"{Colors.BOLD}🎸 JRS Guitar Canva Backend API Tests 🎸{Colors.END}")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        # Run tests in logical order
        self.test_health_check()
        self.test_user_registration()
        self.test_user_login()
        self.test_get_current_user()
        self.test_canvas_operations()
        self.test_song_operations()
        self.test_study_sessions()
        self.test_ai_assistant()
        self.test_authentication_required()
        self.test_delete_song()
        
        print("\n" + "=" * 60)
        return self.print_summary()

def main():
    """Main test execution"""
    tester = BackendTester()
    
    try:
        all_passed = tester.run_all_tests()
        sys.exit(0 if all_passed else 1)
    except KeyboardInterrupt:
        print(f"\n{Colors.YELLOW}Tests interrupted by user{Colors.END}")
        sys.exit(1)
    except Exception as e:
        print(f"\n{Colors.RED}Unexpected error: {e}{Colors.END}")
        sys.exit(1)

if __name__ == "__main__":
    main()