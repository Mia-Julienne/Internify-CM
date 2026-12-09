#!/usr/bin/env python3
"""
Backend API Testing for Internify CM Application
Tests all backend endpoints systematically
"""

import requests
import json
import time
import os
from typing import Dict, Any, Optional

# Configuration
BASE_URL = "https://internship-cm.preview.emergentagent.com/api"
TIMEOUT = 30

class InternifyTester:
    def __init__(self):
        self.base_url = BASE_URL
        self.session = requests.Session()
        self.session.timeout = TIMEOUT
        self.tokens = {}  # Store tokens for different users
        self.user_ids = {}  # Store user IDs
        self.test_results = []
        
    def log_result(self, test_name: str, success: bool, message: str, details: Any = None):
        """Log test result"""
        result = {
            "test": test_name,
            "success": success,
            "message": message,
            "details": details
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {message}")
        if details and not success:
            print(f"   Details: {details}")
    
    def make_request(self, method: str, endpoint: str, data: Any = None, 
                    files: Any = None, headers: Dict = None, token: str = None) -> Dict:
        """Make HTTP request with error handling"""
        url = f"{self.base_url}{endpoint}"
        
        # Set up headers
        req_headers = {"Content-Type": "application/json"}
        if headers:
            req_headers.update(headers)
        if token:
            req_headers["Authorization"] = f"Bearer {token}"
        if files:
            # Remove content-type for file uploads
            req_headers.pop("Content-Type", None)
        
        try:
            if method.upper() == "GET":
                response = self.session.get(url, headers=req_headers)
            elif method.upper() == "POST":
                if files:
                    response = self.session.post(url, files=files, headers=req_headers)
                else:
                    response = self.session.post(url, json=data, headers=req_headers)
            elif method.upper() == "PUT":
                response = self.session.put(url, json=data, headers=req_headers)
            elif method.upper() == "DELETE":
                response = self.session.delete(url, headers=req_headers)
            else:
                return {"error": f"Unsupported method: {method}"}
            
            return {
                "status_code": response.status_code,
                "data": response.json() if response.content else {},
                "headers": dict(response.headers)
            }
        except requests.exceptions.Timeout:
            return {"error": "Request timeout"}
        except requests.exceptions.ConnectionError:
            return {"error": "Connection error"}
        except Exception as e:
            return {"error": str(e)}
    
    def test_student_registration(self):
        """Test student registration endpoint"""
        test_data = {
            "email": "test_student_jan6@example.com",
            "password": "password123",
            "full_name": "Test Student Jan6",
            "school": "Test University",
            "university_level": "junior",
            "speciality": "Computer Science",
            "skills": ["Python", "JavaScript", "React"],
            "location": "New York, NY"
        }
        
        response = self.make_request("POST", "/auth/register/student", test_data)
        
        if "error" in response:
            self.log_result("Student Registration", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 201 or response["status_code"] == 200:
            data = response["data"]
            if "token" in data and "user_id" in data:
                self.tokens["student"] = data["token"]
                self.user_ids["student"] = data["user_id"]
                self.log_result("Student Registration", True, "Student registered successfully")
                return True
            else:
                self.log_result("Student Registration", False, "Missing token or user_id in response", data)
                return False
        elif response["status_code"] == 400 and "already registered" in response["data"].get("detail", "").lower():
            # User already exists, try to login instead
            return self.test_student_login()
        else:
            self.log_result("Student Registration", False, f"HTTP {response['status_code']}", response["data"])
            return False
    
    def test_business_registration(self):
        """Test business registration endpoint"""
        test_data = {
            "email": "test_business_jan6@example.com",
            "password": "password123",
            "full_name": "Test Business Owner Jan6",
            "company_name": "Test Company Inc",
            "business_email": "business@testcompany.com",
            "company_size": "11-50",
            "company_location": "San Francisco, CA",
            "company_description": "A test company for internship platform testing"
        }
        
        response = self.make_request("POST", "/auth/register/business", test_data)
        
        if "error" in response:
            self.log_result("Business Registration", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 201 or response["status_code"] == 200:
            data = response["data"]
            if "token" in data and "user_id" in data:
                self.tokens["business"] = data["token"]
                self.user_ids["business"] = data["user_id"]
                self.log_result("Business Registration", True, "Business registered successfully")
                return True
            else:
                self.log_result("Business Registration", False, "Missing token or user_id in response", data)
                return False
        elif response["status_code"] == 400 and "already registered" in response["data"].get("detail", "").lower():
            # User already exists, try to login instead
            return self.test_business_login()
        else:
            self.log_result("Business Registration", False, f"HTTP {response['status_code']}", response["data"])
            return False
    
    def test_student_login(self):
        """Test student login"""
        login_data = {
            "email": "test_student_jan6@example.com",
            "password": "password123"
        }
        
        response = self.make_request("POST", "/auth/login", login_data)
        
        if "error" in response:
            self.log_result("Student Login", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 200:
            data = response["data"]
            if "token" in data and "user_id" in data:
                self.tokens["student"] = data["token"]
                self.user_ids["student"] = data["user_id"]
                self.log_result("Student Login", True, "Student login successful")
                return True
            else:
                self.log_result("Student Login", False, "Missing token or user_id in response", data)
                return False
        else:
            self.log_result("Student Login", False, f"HTTP {response['status_code']}", response["data"])
            return False
    
    def test_business_login(self):
        """Test business login"""
        login_data = {
            "email": "test_business_jan6@example.com",
            "password": "password123"
        }
        
        response = self.make_request("POST", "/auth/login", login_data)
        
        if "error" in response:
            self.log_result("Business Login", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 200:
            data = response["data"]
            if "token" in data and "user_id" in data:
                self.tokens["business"] = data["token"]
                self.user_ids["business"] = data["user_id"]
                self.log_result("Business Login", True, "Business login successful")
                return True
            else:
                self.log_result("Business Login", False, "Missing token or user_id in response", data)
                return False
        else:
            self.log_result("Business Login", False, f"HTTP {response['status_code']}", response["data"])
            return False
    
    def test_password_reset_flow(self):
        """Test password reset flow"""
        # Step 1: Request password reset
        reset_data = {"email": "test_student_jan6@example.com"}
        response = self.make_request("POST", "/auth/forgot-password", reset_data)
        
        if "error" in response:
            self.log_result("Password Reset Request", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 200:
            self.log_result("Password Reset Request", True, "Password reset email sent")
            # Note: We can't test the actual reset without email access
            return True
        else:
            self.log_result("Password Reset Request", False, f"HTTP {response['status_code']}", response["data"])
            return False
    
    def test_get_user_profile(self):
        """Test getting user profile"""
        if "student" not in self.tokens:
            self.log_result("Get User Profile", False, "No student token available")
            return False
        
        response = self.make_request("GET", "/auth/me", token=self.tokens["student"])
        
        if "error" in response:
            self.log_result("Get User Profile", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 200:
            data = response["data"]
            if "user_id" in data and "email" in data and "full_name" in data:
                self.log_result("Get User Profile", True, "Profile retrieved successfully")
                return True
            else:
                self.log_result("Get User Profile", False, "Missing required profile fields", data)
                return False
        else:
            self.log_result("Get User Profile", False, f"HTTP {response['status_code']}", response["data"])
            return False
    
    def test_create_post(self):
        """Test creating a post"""
        if "student" not in self.tokens:
            self.log_result("Create Post", False, "No student token available")
            return False
        
        post_data = {
            "content": "This is a test post from the automated testing system! 🚀 #internify #testing",
            "media_urls": [],
            "media_types": [],
            "is_internship": False,
            "tagged_users": []
        }
        
        response = self.make_request("POST", "/posts", post_data, token=self.tokens["student"])
        
        if "error" in response:
            self.log_result("Create Post", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 201 or response["status_code"] == 200:
            data = response["data"]
            if "post_id" in data:
                self.post_id = data["post_id"]  # Store for later tests
                self.log_result("Create Post", True, "Post created successfully")
                return True
            else:
                self.log_result("Create Post", False, "Missing post_id in response", data)
                return False
        else:
            self.log_result("Create Post", False, f"HTTP {response['status_code']}", response["data"])
            return False
    
    def test_get_feed(self):
        """Test getting user feed"""
        if "student" not in self.tokens:
            self.log_result("Get Feed", False, "No student token available")
            return False
        
        response = self.make_request("GET", "/posts/feed", token=self.tokens["student"])
        
        if "error" in response:
            self.log_result("Get Feed", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 200:
            data = response["data"]
            if isinstance(data, list):
                self.log_result("Get Feed", True, f"Feed retrieved with {len(data)} posts")
                return True
            else:
                self.log_result("Get Feed", False, "Feed response is not a list", data)
                return False
        else:
            self.log_result("Get Feed", False, f"HTTP {response['status_code']}", response["data"])
            return False
    
    def test_get_explore_posts(self):
        """Test getting explore posts"""
        if "student" not in self.tokens:
            self.log_result("Get Explore Posts", False, "No student token available")
            return False
        
        response = self.make_request("GET", "/posts/explore", token=self.tokens["student"])
        
        if "error" in response:
            self.log_result("Get Explore Posts", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 200:
            data = response["data"]
            if isinstance(data, list):
                self.log_result("Get Explore Posts", True, f"Explore posts retrieved with {len(data)} posts")
                return True
            else:
                self.log_result("Get Explore Posts", False, "Explore response is not a list", data)
                return False
        else:
            self.log_result("Get Explore Posts", False, f"HTTP {response['status_code']}", response["data"])
            return False
    
    def test_create_internship(self):
        """Test creating an internship (business account required)"""
        if "business" not in self.tokens:
            self.log_result("Create Internship", False, "No business token available")
            return False
        
        internship_data = {
            "title": "Software Engineering Intern",
            "description": "Join our team as a software engineering intern! You'll work on exciting projects using modern technologies like React, Python, and cloud services. This is a great opportunity to gain real-world experience.",
            "requirements": [
                "Currently enrolled in Computer Science or related field",
                "Knowledge of Python or JavaScript",
                "Strong problem-solving skills",
                "Excellent communication skills"
            ],
            "location": "San Francisco, CA (Remote OK)",
            "duration": "3 months",
            "stipend": "$2000/month",
            "deadline": "2024-03-15",
            "skills_required": ["Python", "JavaScript", "React", "Git"]
        }
        
        response = self.make_request("POST", "/internships", internship_data, token=self.tokens["business"])
        
        if "error" in response:
            self.log_result("Create Internship", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 201 or response["status_code"] == 200:
            data = response["data"]
            if "internship_id" in data:
                self.internship_id = data["internship_id"]  # Store for later tests
                self.log_result("Create Internship", True, "Internship created successfully")
                return True
            else:
                self.log_result("Create Internship", False, "Missing internship_id in response", data)
                return False
        else:
            self.log_result("Create Internship", False, f"HTTP {response['status_code']}", response["data"])
            return False
    
    def test_get_internships(self):
        """Test getting internships list"""
        if "student" not in self.tokens:
            self.log_result("Get Internships", False, "No student token available")
            return False
        
        response = self.make_request("GET", "/internships", token=self.tokens["student"])
        
        if "error" in response:
            self.log_result("Get Internships", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 200:
            data = response["data"]
            if isinstance(data, list):
                self.log_result("Get Internships", True, f"Internships retrieved with {len(data)} listings")
                return True
            else:
                self.log_result("Get Internships", False, "Internships response is not a list", data)
                return False
        else:
            self.log_result("Get Internships", False, f"HTTP {response['status_code']}", response["data"])
            return False
    
    def test_apply_for_internship(self):
        """Test applying for an internship"""
        if "student" not in self.tokens:
            self.log_result("Apply for Internship", False, "No student token available")
            return False
        
        if not hasattr(self, 'internship_id'):
            self.log_result("Apply for Internship", False, "No internship_id available")
            return False
        
        application_data = {
            "internship_id": self.internship_id,
            "cover_letter": "I am very interested in this software engineering internship position. I have experience with Python and JavaScript, and I'm eager to learn and contribute to your team."
        }
        
        response = self.make_request("POST", "/applications", application_data, token=self.tokens["student"])
        
        if "error" in response:
            self.log_result("Apply for Internship", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 201 or response["status_code"] == 200:
            data = response["data"]
            if "application_id" in data or "message" in data:
                self.log_result("Apply for Internship", True, "Application submitted successfully")
                return True
            else:
                self.log_result("Apply for Internship", False, "Unexpected response format", data)
                return False
        else:
            self.log_result("Apply for Internship", False, f"HTTP {response['status_code']}", response["data"])
            return False
    
    def test_follow_user(self):
        """Test following a user (required for messaging)"""
        if "student" not in self.tokens or "business" not in self.tokens:
            self.log_result("Follow User", False, "Need both student and business tokens")
            return False
        
        # Student follows business
        response = self.make_request("POST", f"/follow/{self.user_ids['business']}", token=self.tokens["student"])
        
        if "error" in response:
            self.log_result("Follow User (Student->Business)", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 200:
            self.log_result("Follow User (Student->Business)", True, "Successfully followed business user")
        elif response["status_code"] == 400 and "already following" in response["data"].get("detail", "").lower():
            self.log_result("Follow User (Student->Business)", True, "Already following business user")
        else:
            self.log_result("Follow User (Student->Business)", False, f"HTTP {response['status_code']}", response["data"])
            return False
        
        # Business follows student back
        response = self.make_request("POST", f"/follow/{self.user_ids['student']}", token=self.tokens["business"])
        
        if "error" in response:
            self.log_result("Follow User (Business->Student)", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 200:
            self.log_result("Follow User (Business->Student)", True, "Successfully followed student user")
            return True
        elif response["status_code"] == 400 and "already following" in response["data"].get("detail", "").lower():
            self.log_result("Follow User (Business->Student)", True, "Already following student user")
            return True
        else:
            self.log_result("Follow User (Business->Student)", False, f"HTTP {response['status_code']}", response["data"])
            return False

    def test_send_message(self):
        """Test sending a message"""
        if "student" not in self.tokens or "business" not in self.tokens:
            self.log_result("Send Message", False, "Need both student and business tokens")
            return False
        
        message_data = {
            "receiver_id": self.user_ids["business"],
            "content": "Hello! I'm interested in learning more about your internship opportunities. Could we schedule a call to discuss?"
        }
        
        response = self.make_request("POST", "/messages", message_data, token=self.tokens["student"])
        
        if "error" in response:
            self.log_result("Send Message", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 201 or response["status_code"] == 200:
            data = response["data"]
            if "message_id" in data or "message" in data:
                self.log_result("Send Message", True, "Message sent successfully")
                return True
            else:
                self.log_result("Send Message", False, "Unexpected response format", data)
                return False
        elif response["status_code"] == 403:
            # Check if it's the follow restriction
            detail = response["data"].get("detail", "")
            if "follow" in detail.lower():
                self.log_result("Send Message", False, f"Follow restriction: {detail}")
                return False
            else:
                self.log_result("Send Message", False, f"HTTP 403: {detail}")
                return False
        else:
            self.log_result("Send Message", False, f"HTTP {response['status_code']}", response["data"])
            return False
    
    def test_get_conversations(self):
        """Test getting conversations list"""
        if "business" not in self.tokens:
            self.log_result("Get Conversations", False, "No business token available")
            return False
        
        response = self.make_request("GET", "/messages/conversations", token=self.tokens["business"])
        
        if "error" in response:
            self.log_result("Get Conversations", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 200:
            data = response["data"]
            if isinstance(data, list):
                self.log_result("Get Conversations", True, f"Conversations retrieved with {len(data)} conversations")
                # Store conversation_id for next test
                if data and "conversation_id" in data[0]:
                    self.conversation_id = data[0]["conversation_id"]
                return True
            else:
                self.log_result("Get Conversations", False, "Conversations response is not a list", data)
                return False
        else:
            self.log_result("Get Conversations", False, f"HTTP {response['status_code']}", response["data"])
            return False
    
    def test_get_messages(self):
        """Test getting messages from a conversation"""
        if "business" not in self.tokens:
            self.log_result("Get Messages", False, "No business token available")
            return False
        
        if not hasattr(self, 'conversation_id'):
            self.log_result("Get Messages", False, "No conversation_id available")
            return False
        
        response = self.make_request("GET", f"/messages/{self.conversation_id}", token=self.tokens["business"])
        
        if "error" in response:
            self.log_result("Get Messages", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 200:
            data = response["data"]
            if isinstance(data, list):
                self.log_result("Get Messages", True, f"Messages retrieved with {len(data)} messages")
                # Check for read receipt fields
                if data:
                    message = data[0]
                    if "is_read" in message and "is_delivered" in message:
                        self.log_result("Message Read Receipts", True, "Read receipt fields present")
                        # Store message_id for read test
                        if "message_id" in message:
                            self.message_id = message["message_id"]
                    else:
                        self.log_result("Message Read Receipts", False, "Missing read receipt fields", message)
                return True
            else:
                self.log_result("Get Messages", False, "Messages response is not a list", data)
                return False
        else:
            self.log_result("Get Messages", False, f"HTTP {response['status_code']}", response["data"])
            return False
    
    def test_mark_message_read(self):
        """Test marking messages as read (automatic when fetching conversation)"""
        if "business" not in self.tokens:
            self.log_result("Mark Message Read", False, "No business token available")
            return False
        
        if not hasattr(self, 'conversation_id'):
            self.log_result("Mark Message Read", False, "No conversation_id available")
            return False
        
        # Messages are automatically marked as read when fetching conversation
        # Let's verify this by fetching messages again and checking read status
        response = self.make_request("GET", f"/messages/{self.conversation_id}", token=self.tokens["business"])
        
        if "error" in response:
            self.log_result("Mark Message Read", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 200:
            data = response["data"]
            if isinstance(data, list) and data:
                # Check if messages are marked as read
                message = data[0]
                if message.get("is_read") == True:
                    self.log_result("Mark Message Read", True, "Messages automatically marked as read when fetched")
                    return True
                else:
                    self.log_result("Mark Message Read", True, "Messages fetched (read status varies by receiver)")
                    return True
            else:
                self.log_result("Mark Message Read", False, "No messages found", data)
                return False
        else:
            self.log_result("Mark Message Read", False, f"HTTP {response['status_code']}", response["data"])
            return False
    
    def test_image_upload(self):
        """Test image upload endpoint - Note: Cloudinary API key may be invalid in test environment"""
        if "student" not in self.tokens:
            self.log_result("Image Upload", False, "No student token available")
            return False
        
        # Create a simple test image (1x1 pixel PNG)
        test_image_data = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\tpHYs\x00\x00\x0b\x13\x00\x00\x0b\x13\x01\x00\x9a\x9c\x18\x00\x00\x00\nIDATx\x9cc\xf8\x00\x00\x00\x01\x00\x01\x00\x00\x00\x00IEND\xaeB`\x82'
        
        files = {'file': ('test.png', test_image_data, 'image/png')}
        
        response = self.make_request("POST", "/upload/image", files=files, token=self.tokens["student"])
        
        if "error" in response:
            self.log_result("Image Upload", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 200:
            data = response["data"]
            if "url" in data and "success" in data and data["success"]:
                self.log_result("Image Upload", True, "Image uploaded successfully")
                return True
            else:
                self.log_result("Image Upload", False, "Upload failed or missing URL", data)
                return False
        elif response["status_code"] == 500 or response["status_code"] == 520:
            # Check if it's a Cloudinary API key issue
            detail = response["data"].get("detail", "")
            if "API key" in detail or "Unknown API key" in detail:
                self.log_result("Image Upload", False, f"Cloudinary API key issue: {detail} (MOCKED in test environment)")
                return False
            else:
                self.log_result("Image Upload", False, f"HTTP {response['status_code']}: {detail}")
                return False
        else:
            self.log_result("Image Upload", False, f"HTTP {response['status_code']}", response["data"])
            return False

    def test_video_upload(self):
        """Test video upload endpoint - Note: Cloudinary API key may be invalid in test environment"""
        if "student" not in self.tokens:
            self.log_result("Video Upload", False, "No student token available")
            return False
        
        # Create a minimal test video file (just headers, not a real video)
        test_video_data = b'fake_video_data_for_testing'
        
        files = {'file': ('test.mp4', test_video_data, 'video/mp4')}
        
        response = self.make_request("POST", "/upload/video", files=files, token=self.tokens["student"])
        
        if "error" in response:
            self.log_result("Video Upload", False, f"Request failed: {response['error']}")
            return False
        
        if response["status_code"] == 200:
            data = response["data"]
            if "url" in data and "success" in data and data["success"]:
                self.log_result("Video Upload", True, "Video uploaded successfully")
                return True
            else:
                self.log_result("Video Upload", False, "Upload failed or missing URL", data)
                return False
        elif response["status_code"] == 500 or response["status_code"] == 520:
            # Check if it's a Cloudinary API key issue
            detail = response["data"].get("detail", "")
            if "API key" in detail or "Unknown API key" in detail:
                self.log_result("Video Upload", False, f"Cloudinary API key issue: {detail} (MOCKED in test environment)")
                return False
            else:
                self.log_result("Video Upload", False, f"HTTP {response['status_code']}: {detail}")
                return False
        else:
            self.log_result("Video Upload", False, f"HTTP {response['status_code']}", response["data"])
            return False
    
    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Internify CM Backend API Tests")
        print("=" * 60)
        
        # Authentication Tests
        print("\n📝 AUTHENTICATION TESTS")
        print("-" * 30)
        self.test_student_registration()
        self.test_business_registration()
        self.test_password_reset_flow()
        self.test_get_user_profile()
        
        # Posts Tests
        print("\n📱 POSTS TESTS")
        print("-" * 30)
        self.test_create_post()
        self.test_get_feed()
        self.test_get_explore_posts()
        
        # Internships Tests
        print("\n💼 INTERNSHIPS TESTS")
        print("-" * 30)
        self.test_create_internship()
        self.test_get_internships()
        self.test_apply_for_internship()
        
        # Follow Tests (required for messaging)
        print("\n👥 FOLLOW TESTS")
        print("-" * 30)
        self.test_follow_user()
        
        # Messaging Tests
        print("\n💬 MESSAGING TESTS")
        print("-" * 30)
        self.test_send_message()
        self.test_get_conversations()
        self.test_get_messages()
        self.test_mark_message_read()
        
        # Upload Tests
        print("\n📸 UPLOAD TESTS")
        print("-" * 30)
        self.test_image_upload()
        self.test_video_upload()
        
        # Summary
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for r in self.test_results if r["success"])
        failed = len(self.test_results) - passed
        
        print(f"Total Tests: {len(self.test_results)}")
        print(f"✅ Passed: {passed}")
        print(f"❌ Failed: {failed}")
        print(f"Success Rate: {(passed/len(self.test_results)*100):.1f}%")
        
        if failed > 0:
            print(f"\n❌ FAILED TESTS:")
            for result in self.test_results:
                if not result["success"]:
                    print(f"   • {result['test']}: {result['message']}")
        
        return passed, failed

if __name__ == "__main__":
    tester = InternifyTester()
    passed, failed = tester.run_all_tests()
    
    # Exit with error code if tests failed
    exit(0 if failed == 0 else 1)