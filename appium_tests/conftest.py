import pytest
import os
import time
from appium import webdriver
from appium.options.common import AppiumOptions
from config import CAPABILITIES, APPIUM_SERVER, SCREENSHOT_DIR

# Global list to collect test results for Excel reporting
TEST_RESULTS = []

@pytest.fixture(scope="session", autouse=True)
def setup_reporting():
    """Cleans up screenshots and ensures results list is ready."""
    global TEST_RESULTS
    TEST_RESULTS.clear()
    if not os.path.exists(SCREENSHOT_DIR):
        os.makedirs(SCREENSHOT_DIR)
    yield
    # Post-session actions (if any)

@pytest.fixture(scope="function")
def driver(request):
    """Initializes the Appium webdriver for each test case."""
    global TEST_RESULTS
    test_name = request.node.name
    module_name = request.node.fspath.basename.replace(".py", "").title()
    test_id = getattr(request.node, "test_id", "TC_GEN")
    
    print(f"\nStarting Test: {test_name}...")
    start_time = time.time()
    
    # Configure capabilities
    options = AppiumOptions()
    for key, value in CAPABILITIES.items():
        options.set_capability(key, value)
        
    # Start driver session
    try:
        driver = webdriver.Remote(APPIUM_SERVER, options=options)
    except Exception as e:
        # Record driver start failure
        duration = time.time() - start_time
        TEST_RESULTS.append({
            "id": test_id,
            "module": module_name,
            "name": test_name,
            "status": "FAIL",
            "duration": duration,
            "error": f"Driver initialization failed: {e}",
            "screenshot": ""
        })
        raise e

    # Store driver reference on request node for error screenshot hook
    request.node.driver = driver
    
    yield driver
    
    # Post test teardown
    duration = time.time() - start_time
    driver.quit()
    
    # Determine test status from request outcomes
    report = request.node.rep_call
    status = "PASS"
    error_msg = ""
    screenshot_path = ""
    
    if report.failed:
        status = "FAIL"
        error_msg = str(report.longrepr.reprcrash.message) if hasattr(report.longrepr, 'reprcrash') else str(report.longrepr)
        # Capture path to screenshot if available
        screenshot_path = getattr(request.node, "screenshot_path", "")
        
    TEST_RESULTS.append({
        "id": test_id,
        "module": module_name,
        "name": test_name,
        "status": status,
        "duration": duration,
        "error": error_msg,
        "screenshot": screenshot_path
    })

@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_make_report(item, call):
    """Pytest hook to capture results and take screenshots on failures."""
    outcome = yield
    rep = outcome.get_result()
    
    # Save the report for the call phase
    if rep.when == "call":
        item.rep_call = rep
        
        # Take screenshot on failure
        if rep.failed and hasattr(item, "driver"):
            driver = item.driver
            try:
                if not os.path.exists(SCREENSHOT_DIR):
                    os.makedirs(SCREENSHOT_DIR)
                filename = f"{item.name}_failed_{int(time.time())}.png"
                filepath = os.path.join(SCREENSHOT_DIR, filename)
                driver.save_screenshot(filepath)
                # Keep absolute path or relative path
                item.screenshot_path = filepath
            except Exception as e:
                print(f"Failed to capture screenshot: {e}")
