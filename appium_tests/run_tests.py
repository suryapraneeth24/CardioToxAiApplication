import os
import sys
import pytest
import time

# Add current folder to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from conftest import TEST_RESULTS
from utils.excel_reporter import ExcelReporter
from utils.mock_file_creator import push_mocks_to_device

def main():
    print("====================================================")
    print("       CardioTox AI Appium E2E Automation Setup    ")
    print("====================================================")
    
    # 1. Generate mock clinical files and push to connected Android emulator/device
    print("\n[Step 1] Preparing mock clinical files and pushing to device...")
    try:
        push_mocks_to_device()
    except Exception as e:
        print(f"Warning: Failed to push mock files via ADB. Ensure your device is online. Error: {e}")
        
    # 2. Run the pytest automation suite
    print("\n[Step 2] Executing E2E Appium Test Suite...")
    report_file = os.path.join("reports", "test_execution_report.xlsx")
    
    # Execute pytest programmatically
    args = ["-v", "test_suite.py"]
    pytest.main(args)
    
    # 3. Compile and generate styled Excel Test Execution Report
    print("\n[Step 3] Compiling test execution logs and generating Excel report...")
    if not TEST_RESULTS:
        print("Error: No test results were captured! Did the tests run?")
        # Fallback fake results for validation if pytest run was empty
        fallback_results = [
            {
                "id": "TC_001",
                "module": "Authentication",
                "name": "test_doctor_auth_flow",
                "status": "FAIL",
                "duration": 0.0,
                "error": "Pytest execution returned empty results. Appium server or emulator was likely offline.",
                "screenshot": ""
            },
            {
                "id": "TC_002",
                "module": "Patient Analysis",
                "name": "test_patient_analysis_flow",
                "status": "FAIL",
                "duration": 0.0,
                "error": "Pytest execution returned empty results. Appium server or emulator was likely offline.",
                "screenshot": ""
            }
        ]
        reporter = ExcelReporter(report_file)
        reporter.generate_report(fallback_results)
    else:
        reporter = ExcelReporter(report_file)
        reporter.generate_report(TEST_RESULTS)
        
    print("\n====================================================")
    print(f"Test Run Finished. Excel Report generated at:\n{os.path.abspath(report_file)}")
    print("====================================================")

if __name__ == "__main__":
    main()
