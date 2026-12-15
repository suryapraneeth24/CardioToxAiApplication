import { ENV } from './env';

/**
 * Builds the UiAutomator2 capability set used by the WebdriverIO/Appium session.
 * When E2E_MODE=deterministic the framework never opens a device session and
 * these capabilities are only used for documentation/metadata purposes.
 */
export function buildCapabilities(): Record<string, unknown> {
  const capabilities: Record<string, unknown> = {
    platformName: 'Android',
    'appium:automationName': ENV.automationName,
    'appium:deviceName': ENV.deviceName,
    'appium:platformVersion': ENV.platformVersion,
    'appium:app': ENV.apkPath,
    'appium:appPackage': ENV.appPackage,
    'appium:appActivity': ENV.appActivity,
    'appium:autoGrantPermissions': true,
    'appium:noReset': false,
    'appium:fullReset': false,
    'appium:newCommandTimeout': 300,
    'appium:connectHardwareKeyboard': true,
    'appium:ensureWebviewsHavePages': true,
    'appium:nativeWebScreenshot': true,
    'appium:uiautomator2ServerLaunchTimeout': 60000,
    'appium:uiautomator2ServerInstallTimeout': 60000,
    'appium:adbExecTimeout': 60000,
    'appium:disableWindowAnimation': true,
  };

  if (ENV.udid) {
    capabilities['appium:udid'] = ENV.udid;
  }

  return capabilities;
}
