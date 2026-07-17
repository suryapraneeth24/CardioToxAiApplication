package com.simats.cardiotoxai.navigation

sealed class Screen(val route: String) {
    object Splash : Screen("splash")
    object Login : Screen("login")
    object Register : Screen("register")
    object ForgotPassword : Screen("forgot_password")
    object OtpVerification : Screen("otp_verification/{email}/{purpose}") {
        fun createRoute(email: String, purpose: String) = "otp_verification/$email/$purpose"
    }
    object ResetPassword : Screen("reset_password/{email}/{otp}") {
        fun createRoute(email: String, otp: String) = "reset_password/$email/$otp"
    }
    object Dashboard : Screen("dashboard")
    object PatientList : Screen("patient_list")
    object RegisterPatient : Screen("register_patient?patientId={patientId}") {
        fun createRoute(patientId: String? = null) =
            if (patientId != null) "register_patient?patientId=$patientId" else "register_patient"
    }
    object UploadReports : Screen("upload_reports/{patientId}") {
        fun createRoute(patientId: String) = "upload_reports/$patientId"
    }
    object OcrProcessing : Screen("ocr_processing/{patientId}") {
        fun createRoute(patientId: String) = "ocr_processing/$patientId"
    }
    object OcrVerification : Screen("ocr_verification/{patientId}") {
        fun createRoute(patientId: String) = "ocr_verification/$patientId"
    }
    object AiPrediction : Screen("ai_prediction/{patientId}") {
        fun createRoute(patientId: String) = "ai_prediction/$patientId"
    }
    object ClinicalReport : Screen("clinical_report/{recordId}") {
        fun createRoute(recordId: String) = "clinical_report/$recordId"
    }
    object PatientHistory : Screen("patient_history/{patientId}") {
        fun createRoute(patientId: String) = "patient_history/$patientId"
    }
    object Settings : Screen("settings")
}
