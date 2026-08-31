from appium.webdriver.common.appiumby import AppiumBy
from pages.base_page import BasePage

class DashboardPage(BasePage):
    # Locators
    QUICK_NEW_PATIENT = (AppiumBy.XPATH, "//*[@text='New Patient']")
    QUICK_ANALYZE = (AppiumBy.XPATH, "//*[@text='Analyze']")
    QUICK_HISTORY = (AppiumBy.XPATH, "//*[@text='History']")
    
    # Top Bar Logout Icon Button
    LOGOUT_ICON_BUTTON = (AppiumBy.XPATH, "//*[@content-desc='Logout'] | //*[@text='Logout'] | //android.widget.ImageView[contains(@content-desc, 'Logout')]")
    
    # Logout Dialog Elements
    CONFIRM_LOGOUT_BUTTON = (AppiumBy.XPATH, "//android.widget.Button[@text='Logout'] | //*[@text='Logout']")
    CANCEL_LOGOUT_BUTTON = (AppiumBy.XPATH, "//android.widget.Button[@text='Cancel'] | //*[@text='Cancel']")
    
    # Statistics cards
    PATIENTS_COUNT = (AppiumBy.XPATH, "//*[@text='Patients']/preceding-sibling::*[1]")
    RECORDS_COUNT = (AppiumBy.XPATH, "//*[@text='Reports']/preceding-sibling::*[1]")

    def click_new_patient(self):
        self.click(self.QUICK_NEW_PATIENT)

    def click_analyze(self):
        self.click(self.QUICK_ANALYZE)

    def click_history(self):
        self.click(self.QUICK_HISTORY)

    def logout(self):
        self.click(self.LOGOUT_ICON_BUTTON)
        self.click(self.CONFIRM_LOGOUT_BUTTON)

    def is_dashboard_displayed(self):
        return self.is_element_displayed(self.QUICK_NEW_PATIENT)
