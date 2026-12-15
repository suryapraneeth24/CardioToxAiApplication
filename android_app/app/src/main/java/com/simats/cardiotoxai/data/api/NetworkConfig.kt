package com.simats.cardiotoxai.data.api

import android.os.Build

/**
 * Single place to configure the PHP backend URL.
 * Automatically picks 10.0.2.2 on Android Emulator, or the host PC's LAN IP on a physical device.
 */
object NetworkConfig {
    private val isEmulator: Boolean
        get() = (Build.BRAND.startsWith("generic") && Build.DEVICE.startsWith("generic"))
            || Build.FINGERPRINT.startsWith("generic")
            || Build.FINGERPRINT.startsWith("unknown")
            || Build.HARDWARE.contains("goldfish")
            || Build.HARDWARE.contains("ranchu")
            || Build.MODEL.contains("google_sdk")
            || Build.MODEL.contains("Emulator")
            || Build.MODEL.contains("Android SDK built for x86")
            || Build.MANUFACTURER.contains("Genymotion")
            || Build.PRODUCT.contains("sdk")
            || Build.PRODUCT.contains("emulator")

    private const val EMULATOR_HOST = "10.0.2.2"
    private const val PHYSICAL_DEVICE_HOST = "10.21.120.201"
    private const val PORT = "80"

    val HOST: String
        get() = if (isEmulator) EMULATOR_HOST else PHYSICAL_DEVICE_HOST

    val BASE_URL: String
        get() = "http://$HOST:$PORT/CardioToxAiApp_web/backend_api/"

    // API endpoint paths (relative to BASE_URL)
    const val LOGIN = "login.php"
    const val REGISTER = "register.php"
    const val SEND_OTP = "send_otp.php"
    const val VERIFY_OTP = "verify_otp.php"
    const val RESET_PASSWORD = "reset_password.php"
    const val UPDATE_PASSWORD = "update_password.php"
    const val UPDATE_PROFILE = "update_profile.php"
    const val SAVE_RECORD = "save_record.php"
    const val GET_RECORDS = "get_records.php"
    const val DELETE_RECORD = "delete_record.php"
    const val PATIENTS = "patients.php"
    const val UPLOAD_DOCUMENT = "upload_document.php"

    const val TIMEOUT_SECONDS = 30L
    const val UPLOAD_TIMEOUT_SECONDS = 120L  // larger timeout for file uploads
}
