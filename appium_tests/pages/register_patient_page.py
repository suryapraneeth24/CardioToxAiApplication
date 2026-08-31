from appium.webdriver.common.appiumby import AppiumBy
from pages.base_page import BasePage

class RegisterPatientPage(BasePage):
    # Locators
    NAME_FIELD = (AppiumBy.XPATH, "//android.widget.EditText[contains(@text, 'Patient Name') or @text='Patient Name *']")
    AGE_FIELD = (AppiumBy.XPATH, "//android.widget.EditText[contains(@text, 'Age') or @text='Age *']")
    GENDER_MALE_RADIO = (AppiumBy.XPATH, "//*[@text='Male']")
    GENDER_FEMALE_RADIO = (AppiumBy.XPATH, "//*[@text='Female']")
    OCCUPATION_FIELD = (AppiumBy.XPATH, "//android.widget.EditText[contains(@text, 'Occupation')]")
    
    # Smoking Habits
    SMOKING_FORMER_BUTTON = (AppiumBy.XPATH, "//*[@text='Former']")
    SMOKING_CURRENT_BUTTON = (AppiumBy.XPATH, "//*[@text='Current']")
    
    # Alcohol Habits
    ALCOHOL_OCCASIONAL_BUTTON = (AppiumBy.XPATH, "//*[@text='Occasional']")
    ALCOHOL_REGULAR_BUTTON = (AppiumBy.XPATH, "//*[@text='Regular']")
    
    # Switches
    DIABETES_SWITCH = (AppiumBy.XPATH, "//android.widget.Switch[../*[@text='Diabetes']]")
    HYPERTENSION_SWITCH = (AppiumBy.XPATH, "//android.widget.Switch[../*[@text='Hypertension']]")
    
    # Exposure
    EXPOSURE_FIELD = (AppiumBy.XPATH, "//android.widget.EditText[contains(@text, 'Exposure Duration') or @text='Exposure Duration (Years)']")
    
    # Symptoms
    CUSTOM_SYMPTOM_FIELD = (AppiumBy.XPATH, "//android.widget.EditText[contains(@text, 'Add custom symptom')]")
    ADD_SYMPTOM_BUTTON = (AppiumBy.XPATH, "//*[@content-desc='Add symptom']")
    
    # Notes
    NOTES_FIELD = (AppiumBy.XPATH, "//android.widget.EditText[contains(@text, 'observation notes')]")
    
    # Submit Button
    SAVE_CONTINUE_BUTTON = (AppiumBy.XPATH, "//*[@text='Save & Continue to Upload']")

    def enter_name(self, name):
        self.type_text(self.NAME_FIELD, name)

    def enter_age(self, age):
        self.type_text(self.AGE_FIELD, str(age))

    def select_gender(self, gender):
        if gender.lower() == "male":
            self.click(self.GENDER_MALE_RADIO)
        else:
            self.click(self.GENDER_FEMALE_RADIO)

    def enter_occupation(self, occupation):
        self.type_text(self.OCCUPATION_FIELD, occupation)

    def select_smoking_status(self, status):
        if status.lower() == "former":
            self.click(self.SMOKING_FORMER_BUTTON)
        elif status.lower() == "current":
            self.click(self.SMOKING_CURRENT_BUTTON)

    def select_alcohol_status(self, status):
        if status.lower() == "occasional":
            self.click(self.ALCOHOL_OCCASIONAL_BUTTON)
        elif status.lower() == "regular":
            self.click(self.ALCOHOL_REGULAR_BUTTON)

    def toggle_diabetes(self, enable=True):
        switch = self.wait_for_element(self.DIABETES_SWITCH)
        checked = switch.get_attribute("checked") == "true"
        if (enable and not checked) or (not enable and checked):
            switch.click()

    def toggle_hypertension(self, enable=True):
        switch = self.wait_for_element(self.HYPERTENSION_SWITCH)
        checked = switch.get_attribute("checked") == "true"
        if (enable and not checked) or (not enable and checked):
            switch.click()

    def enter_exposure_years(self, years):
        self.type_text(self.EXPOSURE_FIELD, str(years))

    def select_predefined_symptom(self, symptom):
        symptom_xpath = (AppiumBy.XPATH, f"//*[@text='{symptom}']")
        self.click(symptom_xpath)

    def add_custom_symptom(self, symptom):
        self.type_text(self.CUSTOM_SYMPTOM_FIELD, symptom)
        self.click(self.ADD_SYMPTOM_BUTTON)

    def enter_notes(self, notes):
        self.type_text(self.NOTES_FIELD, notes)

    def click_save(self):
        self.click(self.SAVE_CONTINUE_BUTTON)

    def fill_and_submit_intake(self, data):
        self.enter_name(data["name"])
        self.enter_age(data["age"])
        self.select_gender(data["gender"])
        self.enter_occupation(data["occupation"])
        self.select_smoking_status("former")
        self.select_alcohol_status("occasional")
        
        # Scroll down to see the rest of the form
        self.scroll_down()
        
        self.toggle_diabetes(True)
        self.toggle_hypertension(False)
        self.enter_exposure_years(data["exposure_years"])
        
        for symptom in data.get("symptoms", []):
            self.select_predefined_symptom(symptom)
            
        self.scroll_down()
        self.enter_notes(data["notes"])
        self.click_save()
