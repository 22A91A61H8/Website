import requests
import sys
import json
from datetime import datetime

class LearningPlatformAPITester:
    def __init__(self, base_url="https://75cee0fa-be2b-475c-a327-8fc08fc88b49.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.user_data = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        if headers is None:
            headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test health endpoint"""
        return self.run_test("Health Check", "GET", "api/health", 200)

    def test_user_registration(self):
        """Test user registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        user_data = {
            "username": f"testuser_{timestamp}",
            "email": f"test_{timestamp}@example.com",
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "api/auth/register",
            200,
            data=user_data
        )
        
        if success:
            self.user_data = user_data
            return True
        return False

    def test_user_login(self):
        """Test user login"""
        if not self.user_data:
            print("❌ No user data available for login test")
            return False
            
        login_data = {
            "email": self.user_data["email"],
            "password": self.user_data["password"]
        }
        
        return self.run_test(
            "User Login",
            "POST",
            "api/auth/login",
            200,
            data=login_data
        )[0]

    def test_invalid_login(self):
        """Test login with invalid credentials"""
        invalid_data = {
            "email": "invalid@example.com",
            "password": "wrongpassword"
        }
        
        return self.run_test(
            "Invalid Login",
            "POST",
            "api/auth/login",
            401,
            data=invalid_data
        )[0]

    def test_get_domains(self):
        """Test getting domains"""
        success, response = self.run_test("Get Domains", "GET", "api/domains", 200)
        
        if success and 'domains' in response:
            domains = response['domains']
            expected_domains = ['programming_languages', 'technologies', 'soft_skills', 'aptitude']
            found_domains = [d['id'] for d in domains]
            
            if all(domain in found_domains for domain in expected_domains):
                print(f"✅ All expected domains found: {found_domains}")
                return True
            else:
                print(f"❌ Missing domains. Expected: {expected_domains}, Found: {found_domains}")
        
        return False

    def test_get_topics(self):
        """Test getting topics for each domain"""
        domains = ['programming_languages', 'technologies', 'soft_skills', 'aptitude']
        all_passed = True
        
        for domain in domains:
            success, response = self.run_test(
                f"Get Topics for {domain}",
                "GET",
                f"api/domains/{domain}/topics",
                200
            )
            
            if success and 'topics' in response:
                topics = response['topics']
                print(f"   Topics found: {list(topics.keys())}")
            else:
                all_passed = False
        
        return all_passed

    def test_get_questions(self):
        """Test getting questions for Python programming"""
        success, response = self.run_test(
            "Get Python Questions",
            "GET",
            "api/questions/programming_languages/python?difficulty=beginner&count=3",
            200
        )
        
        if success and 'questions' in response:
            questions = response['questions']
            if len(questions) > 0:
                print(f"✅ Retrieved {len(questions)} questions")
                # Check question structure
                first_q = questions[0]
                required_fields = ['id', 'question', 'options', 'correct_answer', 'explanation']
                if all(field in first_q for field in required_fields):
                    print("✅ Question structure is correct")
                    return True
                else:
                    print(f"❌ Missing fields in question: {first_q}")
        
        return False

    def test_submit_attempt(self):
        """Test submitting a quiz attempt"""
        # Sample attempt data
        attempt_data = {
            "domain": "programming_languages",
            "topic": "python",
            "mode": "quiz",
            "responses": [
                {
                    "question_id": "py_b_1",
                    "user_answer": "list = [1, 2, 3]",
                    "is_correct": True,
                    "time_taken": 15
                },
                {
                    "question_id": "py_b_2",
                    "user_answer": "def",
                    "is_correct": True,
                    "time_taken": 12
                },
                {
                    "question_id": "py_b_3",
                    "user_answer": "<class 'number'>",
                    "is_correct": False,
                    "time_taken": 20
                }
            ]
        }
        
        success, response = self.run_test(
            "Submit Quiz Attempt",
            "POST",
            "api/attempts",
            200,
            data=attempt_data
        )
        
        if success and 'report' in response:
            report = response['report']
            required_fields = ['score_percentage', 'grade', 'improvement_suggestions', 'strengths']
            if all(field in report for field in required_fields):
                print(f"✅ Score: {report['score_percentage']}%, Grade: {report['grade']}")
                return True
        
        return False

    def test_get_flashcards(self):
        """Test getting flashcards"""
        success, response = self.run_test(
            "Get Python Flashcards",
            "GET",
            "api/flashcards/programming_languages/python?difficulty=beginner",
            200
        )
        
        if success and 'flashcards' in response:
            flashcards = response['flashcards']
            if len(flashcards) > 0:
                print(f"✅ Retrieved {len(flashcards)} flashcards")
                first_card = flashcards[0]
                if 'front' in first_card and 'back' in first_card:
                    print("✅ Flashcard structure is correct")
                    return True
        
        return False

    def test_mock_interview(self):
        """Test getting mock interview questions"""
        success, response = self.run_test(
            "Get Mock Interview Questions",
            "GET",
            "api/mock-interview/programming_languages",
            200
        )
        
        if success and 'questions' in response:
            questions = response['questions']
            if len(questions) > 0:
                print(f"✅ Retrieved {len(questions)} interview questions")
                return True
        
        return False

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Learning Platform API Tests")
        print("=" * 50)
        
        # Test sequence
        tests = [
            self.test_health_check,
            self.test_user_registration,
            self.test_user_login,
            self.test_invalid_login,
            self.test_get_domains,
            self.test_get_topics,
            self.test_get_questions,
            self.test_submit_attempt,
            self.test_get_flashcards,
            self.test_mock_interview
        ]
        
        for test in tests:
            try:
                test()
            except Exception as e:
                print(f"❌ Test {test.__name__} failed with exception: {str(e)}")
        
        # Print summary
        print("\n" + "=" * 50)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed! Backend API is working correctly.")
            return 0
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} tests failed.")
            return 1

def main():
    tester = LearningPlatformAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())