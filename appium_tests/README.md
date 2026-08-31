# CardioTox AI — Appium End-to-End Test Suite

This directory contains the automated End-to-End (E2E) Appium test suite for the CardioTox AI Android Application. The tests are designed using the **Page Object Model (POM)** pattern in Python, integrating automated device preparation (via ADB) and generating detailed visual reports in Excel.

---

## Directory Structure

```
appium_tests/
│
├── pages/                    # Page Objects representing Android screens
│   ├── base_page.py          # Shared element interactions and scroll gestures
│   ├── login_page.py         # Login screen elements and actions
│   ├── register_page.py      # Doctor registration screen
│   ├── otp_page.py           # 6-box OTP entry screen
│   ├── dashboard_page.py     # Main home screen, quick actions, statistics
│   ├── register_patient_page.py # Patient intake form fields and submit
│   ├── upload_reports_page.py # Upload cards and file selection
│   ├── ocr_verification_page.py # Value inspection tabs and confirmation
│   ├── prediction_page.py    # AI processing wait handles
│   └── report_page.py        # Final diagnostic report metrics
│
├── utils/
│   ├── excel_reporter.py     # Openpyxl script creating styled spreadsheet dashboards
│   └── mock_file_creator.py  # Generates mock lab reports and pushes via ADB
│
├── config.py                 # Appium server URL, capabilities, and mock data
├── conftest.py               # Pytest fixtures and screenshot hooks
├── test_suite.py             # Pytest tests (Authentication & Analysis flow)
├── run_tests.py              # Central orchestrator runner script
└── requirements.txt          # Python package requirements
```

---

## Setup Instructions

### 1. Prerequisites

Ensure you have the following installed on your system:
* **Python 3.10+** (System currently has Python 3.12.4)
* **Node.js** (System currently has v24.12.0)
* **Java Development Kit (JDK 17)** (System currently has JDK 17.0.12)
* **Android SDK** (Located at `C:\Users\surya_dz5gnzc\AppData\Local\Android\Sdk`)

### 2. Install Appium Server

Open a terminal (Command Prompt or PowerShell) and run:
```bash
# Install Appium Server globally
npm install -g appium

# Install UiAutomator2 Android Driver
appium driver install uiautomator2
```

### 3. Install Python Dependencies

Install the required python packages:
```bash
pip install -r requirements.txt
```

### 4. Build CardioTox AI Android App

Ensure that your Android project is compiled. Build the debug APK from the `CardioToxAiApp` directory:
```bash
cd C:\Users\surya_dz5gnzc\AndroidStudioProjects\CardioToxAiApp
./gradlew assembleDebug
```
This builds the target APK at:
`C:\Users\surya_dz5gnzc\AndroidStudioProjects\CardioToxAiApp\app\build\outputs\apk\debug\app-debug.apk`

---

## Execution Guide

### 1. Start Appium Server
Open a terminal and start the Appium server listening on port 4723:
```bash
appium
```

### 2. Launch Android Emulator
Ensure an Android emulator is running and connected (check using `adb devices`).

### 3. Run Automation Suite
From the `appium_tests` folder, run the orchestrator script:
```bash
python run_tests.py
```

This will automatically:
1. Generate mock medical report images (`mock_ecg.png`, `mock_arsenic.png`, etc.) containing standard clinical text.
2. Push those mock files onto the Android Emulator `/sdcard/Download/` path using ADB.
3. Start the Pytest session, launch the app on the emulator, and execute all tests.
4. If a test fails, save a screenshot in `reports/screenshots/`.
5. Compile and generate a styled dual-sheet Excel spreadsheet in `reports/test_execution_report.xlsx`.

---

## Excel Test Analysis Report Details

The generated report (`test_execution_report.xlsx`) is structured as follows:
* **Sheet 1: Dashboard Summary**:
  * Title banner in premium navy styling.
  * Executed environmental metadata (Device name, Appium version, Platform version).
  * Metrics dashboard detailing total run count, pass count, fail count, and formatted success percentage.
* **Sheet 2: Detailed Test Results**:
  * Tabular layout containing Test Case ID, Screen/Module, Test Name, Status (PASS/FAIL with green/red background), Execution Duration (s), Error traces for failures, and **clickable hyperlink shortcuts** to screenshot files for simple diagnostic debugging.
