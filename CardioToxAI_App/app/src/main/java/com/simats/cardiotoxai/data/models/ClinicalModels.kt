package com.simats.cardiotoxai.data.models

import com.google.gson.annotations.SerializedName

// ─── Session / Auth ─────────────────────────────────────────────────────────

data class DoctorSession(
    val id: String,
    val name: String,
    val email: String
)

// ─── Patient ─────────────────────────────────────────────────────────────────

data class Patient(
    val id: String,
    val doctorId: String,
    val patientName: String,
    val patientCode: String = "",
    val age: Int = 0,
    val gender: String = "",
    val occupation: String = "",
    val smokingStatus: String = "Never",
    val alcoholStatus: String = "Never",
    val diabetes: Boolean = false,
    val hypertension: Boolean = false,
    val exposureDurationYears: Float = 0f,
    val symptoms: String = "",
    val notes: String = "",
    val createdAt: String = "",
    val reportCount: Int = 0,
    val lastVisit: String? = null
)

// ─── Clinical Input (TFLite model) ──────────────────────────────────────────

data class ClinicalInput(
    val patientId: String,
    val age: Int,
    val gender: String,           // "Male" / "Female"
    val exposureDurationYears: Float,
    val bloodArsenicUgL: Float,
    val heartRateBpm: Float,
    val qtcMs: Float,
    val troponinIngML: Float,
    val ckMbUL: Float,
    val lvefPercent: Float
) {
    /** Convert to float array for TFLite input tensor [1, 9] */
    fun toFloatArray(): FloatArray = floatArrayOf(
        age.toFloat(),
        if (gender.equals("Male", ignoreCase = true)) 1f else 0f,
        exposureDurationYears,
        bloodArsenicUgL,
        heartRateBpm,
        qtcMs,
        troponinIngML,
        ckMbUL,
        lvefPercent
    )
}

// ─── Clinical Report Output ─────────────────────────────────────────────────

data class SectionScore(
    val score: Int,
    val riskLevel: String,   // "Low" / "Moderate" / "High" / "Critical"
    val basis: String
)

data class ClinicalReport(
    val patientId: String,
    val sectionScores: SectionScores,
    val overallRiskScore: Int,
    val overallRiskCategory: String,
    val confidence: Double,
    val recommendation: String,
    val modelVersion: String = "v1.0",
    val generatedAt: String,
    val inferenceTimeMs: Long = 0L
)

data class SectionScores(
    val arsenicExposure: SectionScore,
    val cardiacElectrical: SectionScore,
    val cardiacBiomarkers: SectionScore,
    val structuralCardiac: SectionScore
)

// ─── Full Patient Record (stored in DB) ─────────────────────────────────────

data class PatientRecord(
    val id: String,
    val userId: String,
    val patient: Patient,
    val clinicalInput: ClinicalInput,
    val report: ClinicalReport,
    val uploadedFiles: Map<String, String>,  // type → filename
    val createdAt: String
)

// ─── OCR Extracted Values ────────────────────────────────────────────────────

data class OcrExtractedValues(
    // ECG
    var heartRate: Float? = null,
    var prInterval: Float? = null,
    var qrsDuration: Float? = null,
    var qtInterval: Float? = null,
    var qtc: Float? = null,
    var rhythm: String? = null,
    // Arsenic
    var bloodArsenic: Float? = null,
    var urineArsenic: Float? = null,
    // Biomarkers
    var troponinI: Float? = null,
    var troponinT: Float? = null,
    var ckMb: Float? = null,
    var bnp: Float? = null,
    // Echo
    var lvef: Float? = null,
    var wallMotion: String? = null,
    var valveStatus: String? = null
)

// ─── Upload Info ─────────────────────────────────────────────────────────────

enum class ReportType(val displayName: String, val description: String) {
    ECG("ECG Report", "Electrocardiogram reading"),
    BLOOD_ARSENIC("Blood Arsenic Report", "Arsenic level measurement"),
    CARDIAC_BIOMARKER("Cardiac Biomarker Report", "Troponin, CK-MB, BNP"),
    ECHOCARDIOGRAPHY("Echocardiography Report", "Structural cardiac assessment")
}

data class UploadedFile(
    val type: ReportType,
    val name: String,
    val uri: android.net.Uri,
    val sizeBytes: Long
)
