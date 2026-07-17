package com.simats.cardiotoxai.data.api

/**
 * ╔══════════════════════════════════════════════════════════╗
 * ║  SINGLE PLACE TO CHANGE THE BACKEND IP ADDRESS          ║
 * ║  For emulator: use 10.0.2.2 (maps to localhost)         ║
 * ║  For physical device: use your PC's local IP address    ║
 * ║  Example physical device: "http://192.168.1.5/cardiotox_api/"  ║
 * ╚══════════════════════════════════════════════════════════╝
 */
object NetworkConfig {
    /**
     * Change ONLY this value when switching between emulator and physical device.
     * Emulator → 10.0.2.2  |  Physical device → your LAN IP (e.g. 192.168.1.5)
     */
    private const val HOST = "192.168.126.64"
    private const val PORT = "80"
    const val BASE_URL = "http://$HOST:$PORT/cardiotox_api/"

    // API endpoint paths (relative to BASE_URL)
    const val LOGIN = "login.php"
    const val REGISTER = "register.php"
    const val SEND_OTP = "send_otp.php"
    const val VERIFY_OTP = "verify_otp.php"
    const val RESET_PASSWORD = "reset_password.php"
    const val UPDATE_PASSWORD = "update_password.php"
    const val SAVE_RECORD = "save_record.php"
    const val GET_RECORDS = "get_records.php"
    const val DELETE_RECORD = "delete_record.php"
    const val PATIENTS = "patients.php"
    const val UPLOAD_DOCUMENT = "upload_document.php"

    const val TIMEOUT_SECONDS = 30L
    const val UPLOAD_TIMEOUT_SECONDS = 120L  // larger timeout for file uploads
}
