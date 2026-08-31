from appium.webdriver.common.appiumby import AppiumBy
from pages.base_page import BasePage

class LoginPage(BasePage):
    # Locators (Jetpack Compose XPaths mapping text fields and buttons)
    EMAIL_FIELD = (AppiumBy.XPATH, "//android.widget.EditText[contains(@text, 'Email') or @text='Email Address' or ../*[@text='Email Address']]")
    PASSWORD_FIELD = (AppiumBy.XPATH, "//android.widget.EditText[contains(@text, 'Password') or @text='Password' or ../*[@text='Password']]")
    SIGN_IN_BUTTON = (AppiumBy.XPATH, "//*[@text='Sign In']")
    FORGOT_PASSWORD_LINK = (AppiumBy.XPATH, "//*[@text='Forgot Password?']")
    CREATE_ACCOUNT_LINK = (AppiumBy.XPATH, "//*[@text='Create Account']")

    def enter_email(self, email):
        self.type_text(self.EMAIL_FIELD, email)

    def enter_password(self, password):
        self.type_text(self.PASSWORD_FIELD, password)

    def click_sign_in(self):
        self.click(self.SIGN_IN_BUTTON)

    def click_create_account(self):
        self.click(self.CREATE_ACCOUNT_LINK)

    def click_forgot_password(self):
        self.click(self.FORGOT_PASSWORD_LINK)

    def login(self, email, password):
        self.enter_email(email)
        self.enter_password(password)
        self.click_sign_in()

    def is_login_screen_displayed(self):
        return self.is_element_displayed(self.SIGN_IN_BUTTON)
