from appium.webdriver.common.appiumby import AppiumBy
from pages.base_page import BasePage
import time

class OtpPage(BasePage):
    # Locators
    OTP_INPUTS = (AppiumBy.XPATH, "//android.widget.EditText")
    VERIFY_BUTTON = (AppiumBy.XPATH, "//*[@text='Verify OTP' and not(@class='android.widget.TextView')] | //*[@text='Verify OTP']")

    def enter_otp(self, otp_code):
        """Finds the 6 input boxes and enters the OTP digits one by one."""
        time.sleep(1) # Let screen draw
        inputs = self.driver.find_elements(*self.OTP_INPUTS)
        if len(inputs) >= 6:
            for idx, digit in enumerate(otp_code[:6]):
                inputs[idx].send_keys(digit)
                time.sleep(0.1)
        else:
            # Fallback to direct text send if they are represented as one
            print(f"Warning: Expected 6 OTP inputs, found {len(inputs)}. Fallback to focus typing.")
            if inputs:
                inputs[0].send_keys(otp_code)

    def click_verify(self):
        self.click(self.VERIFY_BUTTON)

    def verify_otp_code(self, otp_code):
        self.enter_otp(otp_code)
        self.click_verify()
