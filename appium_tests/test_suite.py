import pytest
import time
from config import DOCTOR_DATA, PATIENT_DATA
from pages.login_page import LoginPage
from pages.register_page import RegisterPage
from pages.otp_page import OtpPage
from pages.dashboard_page import DashboardPage
from pages.register_patient_page import RegisterPatientPage
from pages.upload_reports_page import UploadReportsPage
from pages.ocr_verification_page import OcrVerificationPage
from pages.prediction_page import PredictionPage
from pages.report_page import ReportPage

@pytest.mark.order(1)
def test_doctor_auth_flow(driver):
    """E2E Test for Doctor Registration, OTP Verification, Login, and Logout."""
    # Annotate test metadata for Excel reporter
    test_doctor_auth_flow.test_id = "TC_001"
    
    login_page = LoginPage(driver)
    register_page = RegisterPage(driver)
    otp_page = OtpPage(driver)
    dashboard_page = DashboardPage(driver)
    
    print("[TC_001] Step 1: Navigating to registration screen...")
    # Wait for splash screen to automatically redirect to login screen
    assert login_page.is_login_screen_displayed(), "Login screen failed to load"
    
    login_page.click_create_account()
    time.sleep(1)
    
    print("[TC_001] Step 2: Registering doctor details...")
    register_page.register(
        name=DOCTOR_DATA["name"],
        email=DOCTOR_DATA["email"],
        password=DOCTOR_DATA["password"]
    )
    time.sleep(2)
    
    print("[TC_001] Step 3: Verifying OTP...")
    otp_page.verify_otp_code(DOCTOR_DATA["otp"])
    time.sleep(2)
    
    print("[TC_001] Step 4: Signing in with registered credentials...")
    assert login_page.is_login_screen_displayed(), "Failed to return to login screen after OTP verification"
    login_page.login(DOCTOR_DATA["email"], DOCTOR_DATA["password"])
    time.sleep(2)
    
    print("[TC_001] Step 5: Logging out from dashboard...")
    assert dashboard_page.is_dashboard_displayed(), "Doctor failed to reach Dashboard"
    dashboard_page.logout()
    time.sleep(2)
    
    print("[TC_001] Step 6: Verifying return to login screen...")
    assert login_page.is_login_screen_displayed(), "Failed to return to login screen on logout"
    print("[TC_001] E2E Doctor Authentication flow completed successfully.")


@pytest.mark.order(2)
def test_patient_analysis_flow(driver):
    """E2E Test for Patient Intake, File Uploads, OCR Parsing, AI prediction, and Report verification."""
    test_patient_analysis_flow.test_id = "TC_002"
    
    login_page = LoginPage(driver)
    dashboard_page = DashboardPage(driver)
    register_patient_page = RegisterPatientPage(driver)
    upload_reports_page = UploadReportsPage(driver)
    ocr_verification_page = OcrVerificationPage(driver)
    prediction_page = PredictionPage(driver)
    report_page = ReportPage(driver)
    
    print("[TC_002] Step 1: Logging in as Doctor...")
    assert login_page.is_login_screen_displayed(), "Login screen failed to load"
    login_page.login(DOCTOR_DATA["email"], DOCTOR_DATA["password"])
    time.sleep(2)
    assert dashboard_page.is_dashboard_displayed(), "Failed to reach Dashboard"
    
    print("[TC_002] Step 2: Registering a new patient...")
    dashboard_page.click_new_patient()
    time.sleep(1.5)
    
    register_patient_page.fill_and_submit_intake(PATIENT_DATA)
    time.sleep(2.5)
    
    print("[TC_002] Step 3: Uploading clinical reports for OCR processing...")
    # Upload all 4 reports pushed via ADB
    upload_reports_page.upload_ecg_report("mock_ecg.png")
    upload_reports_page.upload_arsenic_report("mock_arsenic.png")
    upload_reports_page.upload_biomarker_report("mock_biomarkers.png")
    upload_reports_page.upload_echo_report("mock_echo.png")
    
    upload_reports_page.click_continue_to_ocr()
    time.sleep(2)
    
    print("[TC_002] Step 4: Reviewing OCR extracted values and starting AI analysis...")
    # Verification Page automatically navigates and runs analysis
    ocr_verification_page.verify_all_sections_and_submit()
    time.sleep(2)
    
    print("[TC_002] Step 5: Waiting for TFLite inference execution...")
    prediction_page.wait_for_prediction_complete()
    
    print("[TC_002] Step 6: Verifying Cardiotoxicity Risk Report and returning to dashboard...")
    assert report_page.is_report_displayed(), "Risk Report was not generated"
    risk_level = report_page.get_risk_level()
    print(f"[TC_002] Generated Risk Category Level: {risk_level}")
    
    report_page.click_dashboard()
    time.sleep(2)
    
    print("[TC_002] Step 7: Logging out...")
    assert dashboard_page.is_dashboard_displayed(), "Failed to return to Dashboard"
    dashboard_page.logout()
    print("[TC_002] E2E Patient Intake & Cardiac Analysis flow completed successfully.")
