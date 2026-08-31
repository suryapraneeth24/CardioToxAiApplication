from appium.webdriver.common.appiumby import AppiumBy
from pages.base_page import BasePage

class RegisterPage(BasePage):
    # Locators
    FULL_NAME_FIELD = (AppiumBy.XPATH, "//android.widget.EditText[contains(@text, 'Name') or @text='Full Name']")
    EMAIL_FIELD = (AppiumBy.XPATH, "//android.widget.EditText[contains(@text, 'Email') or @text='Email Address'][not(contains(@text, 'Name'))]")
    PASSWORD_FIELD = (AppiumBy.XPATH, "//android.widget.EditText[@text='Password' or (contains(@text, 'Password') and not(contains(@text, 'Confirm')))]")
    CONFIRM_PASSWORD_FIELD = (AppiumBy.XPATH, "//android.widget.EditText[contains(@text, 'Confirm') or @text='Confirm Password']")
    CREATE_ACCOUNT_BUTTON = (AppiumBy.XPATH, "//android.widget.Button[@text='Create Account'] | //*[@text='Create Account' and not(@class='android.widget.TextView')]")
    SIGN_IN_LINK = (AppiumBy.XPATH, "//*[@text='Sign In']")

    def enter_full_name(self, name):
        self.type_text(self.FULL_NAME_FIELD, name)

    def enter_email(self, email):
        self.type_text(self.EMAIL_FIELD, email)

    def enter_password(self, password):
        self.type_text(self.PASSWORD_FIELD, password)

    def enter_confirm_password(self, password):
        self.type_text(self.CONFIRM_PASSWORD_FIELD, password)

    def click_create_account(self):
        self.click(self.CREATE_ACCOUNT_BUTTON)

    def click_sign_in_link(self):
        self.click(self.SIGN_IN_LINK)

    def register(self, name, email, password):
        self.enter_full_name(name)
        self.enter_email(email)
        self.enter_password(password)
        self.enter_confirm_password(password)
        self.click_create_account()
