import os

# Appium server config
APPIUM_SERVER = "http://127.0.0.1:4723"

# Android SDK and APK configuration
SDK_DIR = r"C:\Users\surya_dz5gnzc\AppData\Local\Android\Sdk"
APK_PATH = r"C:\Users\surya_dz5gnzc\AndroidStudioProjects\CardioToxAiApp\app\build\outputs\apk\debug\app-debug.apk"

# Capabilities for Appium UiAutomator2 driver
CAPABILITIES = {
    "platformName": "Android",
    "automationName": "UiAutomator2",
    "deviceName": "Android Emulator",
    "app": APK_PATH,
    "appPackage": "com.simats.cardiotoxai",
    "appActivity": "com.simats.cardiotoxai.MainActivity",
    "autoGrantPermissions": True,
    "newCommandTimeout": 300,
    "ensureWebviewsHavePages": True,
    "nativeWebScreenshot": True,
    "connectHardwareKeyboard": True
}

# Default paths for reports & media artifacts
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
REPORT_DIR = os.path.join(BASE_DIR, "reports")
SCREENSHOT_DIR = os.path.join(REPORT_DIR, "screenshots")
MOCK_FILE_DIR = os.path.join(BASE_DIR, "mock_files")

# E2E Test Data
DOCTOR_DATA = {
    "name": "Dr. Sarah Jenkins",
    "email": "sarah.jenkins@cardiotox.ai",
    "password": "SecurePassword123!",
    "otp": "123456"  # Mock OTP for test bypass/automation verification
}

PATIENT_DATA = {
    "name": "Alex Mercer",
    "age": "52",
    "gender": "Male",
    "occupation": "Smelter Worker",
    "exposure_years": "8",
    "symptoms": ["Dyspnea", "Chest Pain"],
    "notes": "Patient works in copper smelting refinery. Symptoms of fatigue, lightheadedness. Borderline ECG changes."
}
