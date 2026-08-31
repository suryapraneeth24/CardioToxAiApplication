from appium.webdriver.common.appiumby import AppiumBy
from pages.base_page import BasePage
import time

class PredictionPage(BasePage):
    # Locator for processing texts
    PROCESSING_INDICATOR = (AppiumBy.XPATH, "//*[contains(@text, 'Running TFLite') or contains(@text, 'Computing section') or contains(@text, 'Saving to database')]")
    REPORT_TITLE = (AppiumBy.XPATH, "//*[contains(@text, 'Cardiotoxicity Risk Report')]")

    def wait_for_prediction_complete(self, timeout=30):
        """Waits until the AI processing screen finishes and navigates to the report screen."""
        # Wait until the Cardiotoxicity Risk Report title is displayed
        return self.wait_for_element(self.REPORT_TITLE, timeout)
