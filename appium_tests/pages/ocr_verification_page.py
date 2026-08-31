from appium.webdriver.common.appiumby import AppiumBy
from pages.base_page import BasePage
import time

class OcrVerificationPage(BasePage):
    # Locators
    TAB_ECG = (AppiumBy.XPATH, "//*[@text='ECG' and @class='android.widget.TextView']")
    TAB_ARSENIC = (AppiumBy.XPATH, "//*[@text='Arsenic' and @class='android.widget.TextView']")
    TAB_BIOMARKERS = (AppiumBy.XPATH, "//*[@text='Biomarkers' and @class='android.widget.TextView']")
    TAB_ECHO = (AppiumBy.XPATH, "//*[@text='Echo' and @class='android.widget.TextView']")
    
    # Bottom Navigation Buttons
    NEXT_BUTTON_ARSENIC = (AppiumBy.XPATH, "//android.widget.Button[@text='Arsenic'] | //*[@text='Arsenic' and not(@class='android.widget.TextView')]")
    NEXT_BUTTON_BIOMARKERS = (AppiumBy.XPATH, "//android.widget.Button[@text='Biomarkers'] | //*[@text='Biomarkers' and not(@class='android.widget.TextView')]")
    NEXT_BUTTON_ECHO = (AppiumBy.XPATH, "//android.widget.Button[@text='Echo'] | //*[@text='Echo' and not(@class='android.widget.TextView')]")
    
    CONFIRM_RUN_ANALYSIS_BUTTON = (AppiumBy.XPATH, "//*[@text='Confirm & Run AI Analysis']")

    def select_ecg_tab(self):
        self.click(self.TAB_ECG)

    def select_arsenic_tab(self):
        self.click(self.TAB_ARSENIC)

    def select_biomarkers_tab(self):
        self.click(self.TAB_BIOMARKERS)

    def select_echo_tab(self):
        self.click(self.TAB_ECHO)

    def click_next_to_arsenic(self):
        self.click(self.NEXT_BUTTON_ARSENIC)

    def click_next_to_biomarkers(self):
        self.click(self.NEXT_BUTTON_BIOMARKERS)

    def click_next_to_echo(self):
        self.click(self.NEXT_BUTTON_ECHO)

    def click_confirm_run_analysis(self):
        self.click(self.CONFIRM_RUN_ANALYSIS_BUTTON)

    def verify_all_sections_and_submit(self):
        """Navigates through all sections and runs AI analysis."""
        time.sleep(1)
        self.click_next_to_arsenic()
        time.sleep(0.5)
        self.click_next_to_biomarkers()
        time.sleep(0.5)
        self.click_next_to_echo()
        time.sleep(0.5)
        
        # Click confirm button at the bottom of Echo section
        self.click_confirm_run_analysis()
