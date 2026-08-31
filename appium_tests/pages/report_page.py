from appium.webdriver.common.appiumby import AppiumBy
from pages.base_page import BasePage

class ReportPage(BasePage):
    # Locators
    RISK_LEVEL_BADGE = (AppiumBy.XPATH, "//*[@text='Low' or @text='Moderate' or @text='Moderate-High' or @text='High' or @text='Critical']")
    DASHBOARD_BUTTON = (AppiumBy.XPATH, "//android.widget.Button[@text='Dashboard'] | //*[@text='Dashboard']")
    SHARE_REPORT_BUTTON = (AppiumBy.XPATH, "//*[@text='Share Report']")

    def get_risk_level(self):
        """Returns the detected overall risk category (e.g. Low, Moderate, High)."""
        if self.is_element_displayed(self.RISK_LEVEL_BADGE, timeout=10):
            return self.get_text(self.RISK_LEVEL_BADGE)
        return "UNKNOWN"

    def click_dashboard(self):
        self.click(self.DASHBOARD_BUTTON)

    def is_report_displayed(self):
        return self.is_element_displayed(self.DASHBOARD_BUTTON)
