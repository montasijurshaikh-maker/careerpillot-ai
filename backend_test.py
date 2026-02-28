#!/usr/bin/env python3

import requests
import sys
import json
import time
from datetime import datetime
import os
import tempfile

class CareerPilotAPITester:
    def __init__(self, base_url="https://pilot-ai-2.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        self.test_user_email = f"test_user_{datetime.now().strftime('%H%M%S')}@test.com"

    def log_result(self, name, success, details="", expected_status=None, actual_status=None):
        """Log test result and track statistics"""
        self.tests_run += 1
        status = "✅ PASS" if success else "❌ FAIL"
        
        print(f"\n{status} | {name}")
        if details:
            print(f"   Details: {details}")
        if expected_status and actual_status:
            print(f"   Expected: {expected_status}, Got: {actual_status}")
        
        if success:
            self.tests_passed += 1
        else:
            self.failed_tests.append({
                "name": name,
                "details": details,
                "expected_status": expected_status,
                "actual_status": actual_status
            })
        
        return success

    def test_api_health(self):
        """Test basic API connectivity"""
        print(f"\n🔍 Testing API Health Check...")
        try:
            response = requests.get(f"{self.api_url}/", timeout=10)
            success = response.status_code == 200
            details = f"Response: {response.json()}" if success else f"Status: {response.status_code}"
            return self.log_result("API Health Check", success, details, 200, response.status_code)
        except Exception as e:
            return self.log_result("API Health Check", False, f"Connection error: {str(e)}")

    def test_user_registration(self):
        """Test user registration endpoint"""
        print(f"\n🔍 Testing User Registration...")
        
        user_data = {
            "name": "Test User",
            "email": self.test_user_email,
            "password": "TestPass123!",
            "country": "India"
        }
        
        try:
            response = requests.post(f"{self.api_url}/auth/register", json=user_data, timeout=15)
            
            if response.status_code == 200:
                data = response.json()
                if 'token' in data and 'user' in data:
                    self.token = data['token']
                    self.user_id = data['user']['id']
                    return self.log_result("User Registration", True, f"User ID: {self.user_id}")
                else:
                    return self.log_result("User Registration", False, "Missing token or user in response")
            else:
                error_detail = response.json().get('detail', 'Unknown error') if response.content else 'No response content'
                return self.log_result("User Registration", False, f"Error: {error_detail}", 200, response.status_code)
                
        except Exception as e:
            return self.log_result("User Registration", False, f"Request failed: {str(e)}")

    def test_user_login(self):
        """Test user login endpoint"""
        print(f"\n🔍 Testing User Login...")
        
        login_data = {
            "email": self.test_user_email,
            "password": "TestPass123!"
        }
        
        try:
            response = requests.post(f"{self.api_url}/auth/login", json=login_data, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if 'token' in data:
                    return self.log_result("User Login", True, "Login successful")
                else:
                    return self.log_result("User Login", False, "Token not found in response")
            else:
                error_detail = response.json().get('detail', 'Unknown error') if response.content else 'No response content'
                return self.log_result("User Login", False, f"Error: {error_detail}", 200, response.status_code)
                
        except Exception as e:
            return self.log_result("User Login", False, f"Request failed: {str(e)}")

    def test_dashboard_endpoint(self):
        """Test dashboard endpoint"""
        print(f"\n🔍 Testing Dashboard Endpoint...")
        
        if not self.token:
            return self.log_result("Dashboard Access", False, "No auth token available")
        
        headers = {'Authorization': f'Bearer {self.token}'}
        
        try:
            response = requests.get(f"{self.api_url}/user/dashboard", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                required_keys = ['readiness', 'recent_analyses', 'recent_interviews']
                missing_keys = [key for key in required_keys if key not in data]
                
                if not missing_keys:
                    return self.log_result("Dashboard Access", True, f"Dashboard data loaded: {len(data)} sections")
                else:
                    return self.log_result("Dashboard Access", False, f"Missing keys: {missing_keys}")
            else:
                error_detail = response.json().get('detail', 'Unknown error') if response.content else 'No response content'
                return self.log_result("Dashboard Access", False, f"Error: {error_detail}", 200, response.status_code)
                
        except Exception as e:
            return self.log_result("Dashboard Access", False, f"Request failed: {str(e)}")

    def test_resume_analysis(self):
        """Test resume analysis with sample PDF"""
        print(f"\n🔍 Testing Resume Analysis...")
        
        if not self.token:
            return self.log_result("Resume Analysis", False, "No auth token available")
        
        # Create a simple PDF-like file for testing
        pdf_content = b"%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/Contents 4 0 R\n>>\nendobj\n4 0 obj\n<<\n/Length 44\n>>\nstream\nBT\n/F1 12 Tf\n72 720 Td\n(John Doe - Software Developer) Tj\nET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f \n0000000009 00000 n \n0000000074 00000 n \n0000000120 00000 n \n0000000179 00000 n \ntrailer\n<<\n/Size 5\n/Root 1 0 R\n>>\nstartxref\n238\n%%EOF"
        
        headers = {'Authorization': f'Bearer {self.token}'}
        
        try:
            # Use temporary file for the PDF
            with tempfile.NamedTemporaryFile(suffix='.pdf', delete=False) as tmp_file:
                tmp_file.write(pdf_content)
                tmp_file.flush()
                
                files = {'file': ('test_resume.pdf', open(tmp_file.name, 'rb'), 'application/pdf')}
                data = {'target_role': 'Software Developer'}
                
                response = requests.post(
                    f"{self.api_url}/resume/analyze", 
                    headers=headers, 
                    files=files, 
                    data=data, 
                    timeout=30
                )
                
                files['file'][1].close()
                os.unlink(tmp_file.name)
                
                if response.status_code == 200:
                    analysis = response.json()
                    required_keys = ['ats_score', 'missing_keywords', 'suggestions']
                    missing_keys = [key for key in required_keys if key not in analysis]
                    
                    if not missing_keys:
                        return self.log_result("Resume Analysis", True, f"ATS Score: {analysis['ats_score']}")
                    else:
                        return self.log_result("Resume Analysis", False, f"Missing analysis data: {missing_keys}")
                else:
                    error_detail = response.json().get('detail', 'Unknown error') if response.content else 'No response content'
                    return self.log_result("Resume Analysis", False, f"Error: {error_detail}", 200, response.status_code)
                    
        except Exception as e:
            return self.log_result("Resume Analysis", False, f"Request failed: {str(e)}")

    def test_roadmap_generation(self):
        """Test career roadmap generation"""
        print(f"\n🔍 Testing Roadmap Generation...")
        
        if not self.token:
            return self.log_result("Roadmap Generation", False, "No auth token available")
        
        headers = {'Authorization': f'Bearer {self.token}'}
        params = {
            'target_role': 'Full Stack Developer',
            'current_skills': 'HTML, CSS, Basic JavaScript'
        }
        
        try:
            response = requests.post(
                f"{self.api_url}/roadmap/generate", 
                headers=headers, 
                params=params, 
                timeout=30
            )
            
            if response.status_code == 200:
                roadmap = response.json()
                required_keys = ['required_skills', 'learning_resources', 'weekly_plan', 'salary_range', 'timeline']
                missing_keys = [key for key in required_keys if key not in roadmap]
                
                if not missing_keys:
                    return self.log_result("Roadmap Generation", True, f"Timeline: {roadmap['timeline']}, Skills: {len(roadmap['required_skills'])}")
                else:
                    return self.log_result("Roadmap Generation", False, f"Missing roadmap data: {missing_keys}")
            else:
                error_detail = response.json().get('detail', 'Unknown error') if response.content else 'No response content'
                return self.log_result("Roadmap Generation", False, f"Error: {error_detail}", 200, response.status_code)
                
        except Exception as e:
            return self.log_result("Roadmap Generation", False, f"Request failed: {str(e)}")

    def test_interview_start(self):
        """Test interview session start"""
        print(f"\n🔍 Testing Interview Start...")
        
        if not self.token:
            return self.log_result("Interview Start", False, "No auth token available")
        
        headers = {'Authorization': f'Bearer {self.token}'}
        params = {'role': 'Software Developer'}
        
        try:
            response = requests.post(
                f"{self.api_url}/interview/start", 
                headers=headers, 
                params=params, 
                timeout=15
            )
            
            if response.status_code == 200:
                session_data = response.json()
                required_keys = ['session_id', 'first_question']
                missing_keys = [key for key in required_keys if key not in session_data]
                
                if not missing_keys:
                    return self.log_result("Interview Start", True, f"Session: {session_data['session_id'][:8]}...")
                else:
                    return self.log_result("Interview Start", False, f"Missing session data: {missing_keys}")
            else:
                error_detail = response.json().get('detail', 'Unknown error') if response.content else 'No response content'
                return self.log_result("Interview Start", False, f"Error: {error_detail}", 200, response.status_code)
                
        except Exception as e:
            return self.log_result("Interview Start", False, f"Request failed: {str(e)}")

    def test_job_readiness(self):
        """Test job readiness score endpoint"""
        print(f"\n🔍 Testing Job Readiness...")
        
        if not self.token:
            return self.log_result("Job Readiness", False, "No auth token available")
        
        headers = {'Authorization': f'Bearer {self.token}'}
        
        try:
            response = requests.get(f"{self.api_url}/readiness", headers=headers, timeout=10)
            
            if response.status_code == 200:
                readiness = response.json()
                required_keys = ['overall_score', 'resume_strength', 'skills_match', 'interview_performance']
                missing_keys = [key for key in required_keys if key not in readiness]
                
                if not missing_keys:
                    return self.log_result("Job Readiness", True, f"Overall Score: {readiness['overall_score']}%")
                else:
                    return self.log_result("Job Readiness", False, f"Missing readiness data: {missing_keys}")
            else:
                error_detail = response.json().get('detail', 'Unknown error') if response.content else 'No response content'
                return self.log_result("Job Readiness", False, f"Error: {error_detail}", 200, response.status_code)
                
        except Exception as e:
            return self.log_result("Job Readiness", False, f"Request failed: {str(e)}")

    def run_all_tests(self):
        """Run comprehensive API test suite"""
        print("🚀 Starting CareerPilot AI API Test Suite")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        # Core API Tests
        self.test_api_health()
        self.test_user_registration()
        self.test_user_login()
        self.test_dashboard_endpoint()
        self.test_job_readiness()
        
        # Feature Tests (require authentication)
        if self.token:
            self.test_resume_analysis()
            self.test_roadmap_generation() 
            self.test_interview_start()
        else:
            print("\n⚠️  Skipping authenticated tests due to auth failure")
        
        # Print Summary
        print("\n" + "=" * 60)
        print("📊 TEST RESULTS SUMMARY")
        print("=" * 60)
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed} ✅")
        print(f"Failed: {len(self.failed_tests)} ❌")
        
        if self.failed_tests:
            print(f"\n🔥 FAILED TESTS:")
            for i, test in enumerate(self.failed_tests, 1):
                print(f"  {i}. {test['name']}")
                if test['details']:
                    print(f"     {test['details']}")
        
        success_rate = (self.tests_passed / self.tests_run) * 100 if self.tests_run > 0 else 0
        print(f"\nSuccess Rate: {success_rate:.1f}%")
        
        return len(self.failed_tests) == 0

def main():
    tester = CareerPilotAPITester()
    
    try:
        success = tester.run_all_tests()
        return 0 if success else 1
    except KeyboardInterrupt:
        print("\n\n⚠️  Tests interrupted by user")
        return 1
    except Exception as e:
        print(f"\n\n💥 Unexpected error: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())