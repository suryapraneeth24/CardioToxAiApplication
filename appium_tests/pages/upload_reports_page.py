import time
from appium.webdriver.common.appiumby import AppiumBy
from pages.base_page import BasePage

class UploadReportsPage(BasePage):
    # Locators
    ECG_CARD = (AppiumBy.XPATH, "//*[contains(@text, 'ECG Report')]")
    ARSENIC_CARD = (AppiumBy.XPATH, "//*[contains(@text, 'Blood Arsenic Report')]")
    BIOMARKER_CARD = (AppiumBy.XPATH, "//*[contains(@text, 'Cardiac Biomarker Report')]")
    ECHO_CARD = (AppiumBy.XPATH, "//*[contains(@text, 'Echocardiography Report')]")
    
    # Upload Dialog Chooser
    CHOOSE_FILE_BUTTON = (AppiumBy.XPATH, "//*[@text='Choose from Gallery / Files']")
    
    # Navigation/Submit
    CONTINUE_OCR_BUTTON = (AppiumBy.XPATH, "//*[@text='Continue to OCR Processing']")

    # Android System File Picker Locators
    SYSTEM_SEARCH_ICON = (AppiumBy.XPATH, "//*[@content-desc='Search'] | //android.widget.TextView[@content-desc='Search'] | //*[@resource-id='com.android.documentsui:id/option_menu_search']")
    SYSTEM_SEARCH_INPUT = (AppiumBy.XPATH, "//android.widget.EditText[@resource-id='com.android.documentsui:id/search_src_text'] | //android.widget.AutoCompleteTextView")
    
    def click_ecg_card(self):
        self.click(self.ECG_CARD)

    def click_arsenic_card(self):
        self.click(self.ARSENIC_CARD)

    def click_biomarker_card(self):
        self.click(self.BIOMARKER_CARD)

    def click_echo_card(self):
        self.click(self.ECHO_CARD)

    def click_choose_file(self):
        self.click(self.CHOOSE_FILE_BUTTON)

    def select_file_from_picker(self, filename):
        """Interacts with Android System File Picker to search and select a specific file."""
        time.sleep(2) # Wait for file picker UI to fully load
        
        # Method 1: Check if the file is directly visible on screen and click it
        file_xpath = (AppiumBy.XPATH, f"//*[contains(@text, '{filename}') or @text='{filename}']")
        if self.is_element_displayed(file_xpath, timeout=3):
            self.click(file_xpath)
            return

        # Method 2: Use search option in file picker
        try:
            if self.is_element_displayed(self.SYSTEM_SEARCH_ICON, timeout=3):
                self.click(self.SYSTEM_SEARCH_ICON)
                time.sleep(1)
                self.type_text(self.SYSTEM_SEARCH_INPUT, filename, clear=False)
                # Press Enter key (66 is Android keycode for ENTER)
                self.driver.press_keycode(66)
                time.sleep(2)
                
                # Click the search result matching the filename
                search_result = (AppiumBy.XPATH, f"//*[contains(@text, '{filename}') or @text='{filename}']")
                self.click(search_result)
                return
        except Exception as e:
            print(f"Searching file via system picker failed: {e}. Attempting direct fallback.")

        # Method 3: Fallback click on whatever file contains part of filename or matches list item
        fallback_item = (AppiumBy.XPATH, f"//android.widget.TextView[contains(@text, '{filename.split('.')[0]}')]")
        self.click(fallback_item)

    def upload_ecg_report(self, filename):
        self.click_ecg_card()
        self.click_choose_file()
        self.select_file_from_picker(filename)
        time.sleep(1)

    def upload_arsenic_report(self, filename):
        self.click_arsenic_card()
        self.click_choose_file()
        self.select_file_from_picker(filename)
        time.sleep(1)

    def upload_biomarker_report(self, filename):
        self.click_biomarker_card()
        self.click_choose_file()
        self.select_file_from_picker(filename)
        time.sleep(1)

    def upload_echo_report(self, filename):
        self.click_echo_card()
        self.click_choose_file()
        self.select_file_from_picker(filename)
        time.sleep(1)

    def click_continue_to_ocr(self):
        self.click(self.CONTINUE_OCR_BUTTON)
