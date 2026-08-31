import os
import time
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import TimeoutException, NoSuchElementException
from appium.webdriver.common.appiumby import AppiumBy
from config import SCREENSHOT_DIR

class BasePage:
    def __init__(self, driver):
        self.driver = driver
        self.wait = WebDriverWait(driver, 15)

    def find_element(self, by, value, timeout=15):
        """Finds a single element with explicit wait."""
        try:
            return WebDriverWait(self.driver, timeout).until(
                EC.presence_of_element_type_located((by, value)) if hasattr(EC, 'presence_of_element_type_located') 
                else lambda d: d.find_element(by, value)
            )
        except Exception:
            # Fallback direct find
            return self.driver.find_element(by, value)

    def wait_for_element(self, locator_tuple, timeout=15):
        """Waits for element to be visible and present."""
        return WebDriverWait(self.driver, timeout).until(
            EC.visibility_of_element_located(locator_tuple)
        )

    def click(self, locator_tuple, timeout=15):
        """Clicks an element after waiting for it to be clickable."""
        element = WebDriverWait(self.driver, timeout).until(
            EC.element_to_be_clickable(locator_tuple)
        )
        element.click()

    def type_text(self, locator_tuple, text, clear=True, timeout=15):
        """Inputs text into an input field."""
        element = self.wait_for_element(locator_tuple, timeout)
        if clear:
            element.clear()
        element.send_keys(text)

    def get_text(self, locator_tuple, timeout=15):
        """Retrieves text from an element."""
        element = self.wait_for_element(locator_tuple, timeout)
        return element.text

    def is_element_displayed(self, locator_tuple, timeout=5):
        """Checks if element is displayed without throwing exception."""
        try:
            WebDriverWait(self.driver, timeout).until(
                EC.visibility_of_element_located(locator_tuple)
            )
            return True
        except (TimeoutException, NoSuchElementException):
            return False

    def scroll_down(self):
        """Swipe up gesture to scroll down the screen."""
        size = self.driver.get_window_size()
        start_x = size['width'] / 2
        start_y = size['height'] * 0.8
        end_x = size['width'] / 2
        end_y = size['height'] * 0.2
        self.driver.swipe(start_x, start_y, end_x, end_y, 800)
        time.sleep(1) # Allow scroll momentum to settle

    def scroll_up(self):
        """Swipe down gesture to scroll up the screen."""
        size = self.driver.get_window_size()
        start_x = size['width'] / 2
        start_y = size['height'] * 0.2
        end_x = size['width'] / 2
        end_y = size['height'] * 0.8
        self.driver.swipe(start_x, start_y, end_x, end_y, 800)
        time.sleep(1)

    def take_screenshot(self, test_name):
        """Captures a screenshot and saves it to the reports folder."""
        if not os.path.exists(SCREENSHOT_DIR):
            os.makedirs(SCREENSHOT_DIR)
        filename = f"{test_name}_{int(time.time())}.png"
        filepath = os.path.join(SCREENSHOT_DIR, filename)
        self.driver.save_screenshot(filepath)
        return filepath
