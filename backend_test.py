import requests
import sys
import json
from datetime import datetime

class CRMAPITester:
    def __init__(self, base_url="https://workflow-organizer-8.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.session = requests.Session()
        self.tests_run = 0
        self.tests_passed = 0
        self.user_id = None
        self.project_id = None
        self.task_id = None
        self.comment_id = None
        self.file_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        
        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = self.session.get(url)
            elif method == 'POST':
                if files:
                    response = self.session.post(url, data=data, files=files)
                else:
                    response = self.session.post(url, json=data)
            elif method == 'PATCH':
                response = self.session.patch(url, json=data)
            elif method == 'DELETE':
                response = self.session.delete(url)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"   Response: {response.text}")
                except:
                    pass
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_auth_register(self):
        """Test user registration"""
        test_email = f"test_user_{datetime.now().strftime('%H%M%S')}@test.com"
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data={
                "email": test_email,
                "password": "TestPass123!",
                "name": "Test User"
            }
        )
        if success and 'id' in response:
            self.user_id = response['id']
            print(f"   User ID: {self.user_id}")
        return success

    def test_auth_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={
                "email": "admin@crm.com",
                "password": "Admin@123"
            }
        )
        if success and 'id' in response:
            self.user_id = response['id']
            print(f"   Admin User ID: {self.user_id}")
        return success

    def test_auth_me(self):
        """Test get current user"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_get_users(self):
        """Test get all users"""
        success, response = self.run_test(
            "Get All Users",
            "GET",
            "users",
            200
        )
        return success

    def test_create_project(self):
        """Test project creation"""
        success, response = self.run_test(
            "Create Project",
            "POST",
            "projects",
            200,
            data={
                "name": f"Test Project {datetime.now().strftime('%H%M%S')}",
                "description": "Test project description",
                "color": "#ef4444"
            }
        )
        if success and 'id' in response:
            self.project_id = response['id']
            print(f"   Project ID: {self.project_id}")
        return success

    def test_get_projects(self):
        """Test get all projects"""
        success, response = self.run_test(
            "Get All Projects",
            "GET",
            "projects",
            200
        )
        return success

    def test_get_project(self):
        """Test get specific project"""
        if not self.project_id:
            print("❌ Skipping - No project ID available")
            return False
        
        success, response = self.run_test(
            "Get Specific Project",
            "GET",
            f"projects/{self.project_id}",
            200
        )
        return success

    def test_create_task(self):
        """Test task creation"""
        if not self.project_id:
            print("❌ Skipping - No project ID available")
            return False
            
        success, response = self.run_test(
            "Create Task",
            "POST",
            "tasks",
            200,
            data={
                "title": f"Test Task {datetime.now().strftime('%H%M%S')}",
                "description": "Test task description",
                "project_id": self.project_id,
                "status": "todo",
                "priority": "medium",
                "assigned_to": self.user_id,
                "due_date": "2024-12-31",
                "tags": ["test", "api"]
            }
        )
        if success and 'id' in response:
            self.task_id = response['id']
            print(f"   Task ID: {self.task_id}")
        return success

    def test_get_tasks(self):
        """Test get all tasks"""
        success, response = self.run_test(
            "Get All Tasks",
            "GET",
            "tasks",
            200
        )
        return success

    def test_get_tasks_filtered(self):
        """Test get tasks with filters"""
        if not self.project_id:
            print("❌ Skipping - No project ID available")
            return False
            
        success, response = self.run_test(
            "Get Filtered Tasks",
            "GET",
            f"tasks?project_id={self.project_id}&status=todo",
            200
        )
        return success

    def test_get_task(self):
        """Test get specific task"""
        if not self.task_id:
            print("❌ Skipping - No task ID available")
            return False
            
        success, response = self.run_test(
            "Get Specific Task",
            "GET",
            f"tasks/{self.task_id}",
            200
        )
        return success

    def test_update_task(self):
        """Test task update"""
        if not self.task_id:
            print("❌ Skipping - No task ID available")
            return False
            
        success, response = self.run_test(
            "Update Task",
            "PATCH",
            f"tasks/{self.task_id}",
            200,
            data={
                "title": "Updated Test Task",
                "status": "in_progress",
                "priority": "high"
            }
        )
        return success

    def test_create_comment(self):
        """Test comment creation"""
        if not self.task_id:
            print("❌ Skipping - No task ID available")
            return False
            
        success, response = self.run_test(
            "Create Comment",
            "POST",
            "comments",
            200,
            data={
                "task_id": self.task_id,
                "content": "This is a test comment"
            }
        )
        if success and 'id' in response:
            self.comment_id = response['id']
            print(f"   Comment ID: {self.comment_id}")
        return success

    def test_get_comments(self):
        """Test get comments for task"""
        if not self.task_id:
            print("❌ Skipping - No task ID available")
            return False
            
        success, response = self.run_test(
            "Get Task Comments",
            "GET",
            f"comments/{self.task_id}",
            200
        )
        return success

    def test_upload_file(self):
        """Test file upload"""
        if not self.task_id:
            print("❌ Skipping - No task ID available")
            return False
            
        # Create a test file
        test_content = b"This is a test file content"
        files = {'file': ('test.txt', test_content, 'text/plain')}
        
        success, response = self.run_test(
            "Upload File",
            "POST",
            f"tasks/{self.task_id}/upload",
            200,
            files=files
        )
        if success and 'id' in response:
            self.file_id = response['id']
            print(f"   File ID: {self.file_id}")
        return success

    def test_download_file(self):
        """Test file download"""
        if not self.file_id:
            print("❌ Skipping - No file ID available")
            return False
            
        success, response = self.run_test(
            "Download File",
            "GET",
            f"files/{self.file_id}/download",
            200
        )
        return success

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        success, response = self.run_test(
            "Get Dashboard Stats",
            "GET",
            "dashboard/stats",
            200
        )
        return success

    def test_delete_task(self):
        """Test task deletion"""
        if not self.task_id:
            print("❌ Skipping - No task ID available")
            return False
            
        success, response = self.run_test(
            "Delete Task",
            "DELETE",
            f"tasks/{self.task_id}",
            200
        )
        return success

    def test_auth_logout(self):
        """Test logout"""
        success, response = self.run_test(
            "Logout",
            "POST",
            "auth/logout",
            200
        )
        return success

def main():
    print("🚀 Starting CRM API Testing...")
    print("=" * 50)
    
    tester = CRMAPITester()
    
    # Test sequence
    tests = [
        # Authentication tests
        ("Admin Login", tester.test_auth_login),
        ("Get Current User", tester.test_auth_me),
        ("Get All Users", tester.test_get_users),
        
        # Project tests
        ("Create Project", tester.test_create_project),
        ("Get All Projects", tester.test_get_projects),
        ("Get Specific Project", tester.test_get_project),
        
        # Task tests
        ("Create Task", tester.test_create_task),
        ("Get All Tasks", tester.test_get_tasks),
        ("Get Filtered Tasks", tester.test_get_tasks_filtered),
        ("Get Specific Task", tester.test_get_task),
        ("Update Task", tester.test_update_task),
        
        # Comment tests
        ("Create Comment", tester.test_create_comment),
        ("Get Task Comments", tester.test_get_comments),
        
        # File tests
        ("Upload File", tester.test_upload_file),
        ("Download File", tester.test_download_file),
        
        # Dashboard tests
        ("Get Dashboard Stats", tester.test_dashboard_stats),
        
        # Cleanup tests
        ("Delete Task", tester.test_delete_task),
        ("Logout", tester.test_auth_logout),
        
        # Registration test (separate session)
        ("User Registration", tester.test_auth_register),
    ]
    
    print(f"\n📋 Running {len(tests)} API tests...\n")
    
    for test_name, test_func in tests:
        try:
            test_func()
        except Exception as e:
            print(f"❌ {test_name} - Exception: {str(e)}")
    
    # Print results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    print(f"🎯 Success Rate: {(tester.tests_passed/tester.tests_run*100):.1f}%")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())