/**
 * CardioTox AI — Appium Node.js Mobile Test Capabilities & Server Config
 */
module.exports = {
  appiumHost: process.env.APPIUM_HOST || '127.0.0.1',
  appiumPort: parseInt(process.env.APPIUM_PORT || '4723', 10),
  capabilities: {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    'appium:deviceName': process.env.ANDROID_DEVICE || 'Pixel_7_Emulator',
    'appium:platformVersion': '14.0',
    'appium:appPackage': 'com.simats.cardiotoxai',
    'appium:appActivity': '.MainActivity',
    'appium:noReset': false,
    'appium:newCommandTimeout': 120
  },
  doctorCredentials: {
    name: 'Dr. Sarah Jenkins',
    email: 'doctor@hospital.com',
    password: 'Password123!',
    otp: '123456'
  },
  patientData: {
    id: 'PT-2026-884',
    name: 'Robert Smith',
    age: 58,
    gender: 'Male',
    arsenicPpb: 45.2,
    qtcMs: 465,
    troponin: 0.12
  }
};
