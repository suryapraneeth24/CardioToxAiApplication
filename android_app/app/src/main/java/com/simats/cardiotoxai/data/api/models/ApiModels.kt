package com.simats.cardiotoxai.data.api.models

import com.google.gson.annotations.SerializedName
import com.simats.cardiotoxai.data.models.PatientRecord

// ─── Auth ──────────────────────────────────────────────────────────────────

data class LoginRequest(
    val email: String,
    @SerializedName("password_hash") val passwordHash: String
)

data class LoginResponse(
    val success: Boolean,
    val message: String,
    val user: UserDto?
)

data class UserDto(
    val id: String,
    val name: String,
    val email: String
)

data class RegisterRequest(
    val id: String,
    val name: String,
    val email: String,
    @SerializedName("password_hash") val passwordHash: String
)

data class SendOtpRequest(
    val email: String,
    val purpose: String  // "register" or "reset"
)

data class VerifyOtpRequest(
    val email: String,
    @SerializedName("otp") val otpCode: String,
    val purpose: String
)

data class UpdatePasswordRequest(
    val email: String,
    @SerializedName("new_password_hash") val newPasswordHash: String
)

data class UpdateProfileRequest(
    @SerializedName("user_id") val userId: String,
    val name: String,
    val email: String
)

// ─── Records ───────────────────────────────────────────────────────────────

data class SaveRecordRequest(
    @SerializedName("user_id") val userId: String,
    @SerializedName("record_id") val recordId: String,
    @SerializedName("record_data") val recordData: String  // full JSON blob
)

data class GetRecordsResponse(
    val success: Boolean,
    val message: String,
    val records: List<PatientRecord>?
)

data class RecordDto(
    val id: String,
    @SerializedName("user_id") val userId: String,
    @SerializedName("record_data") val recordData: String,
    @SerializedName("created_at") val createdAt: String
)

data class DeleteRecordRequest(
    @SerializedName("record_id") val recordId: String,
    @SerializedName("user_id") val userId: String
)

// ─── Patients ──────────────────────────────────────────────────────────────

data class PatientRequest(
    val id: String,
    @SerializedName("doctor_id") val doctorId: String,
    @SerializedName("patient_name") val patientName: String,
    @SerializedName("patient_code") val patientCode: String?,
    val age: Int?,
    val gender: String?,
    val occupation: String?,
    @SerializedName("smoking_status") val smokingStatus: String?,
    @SerializedName("alcohol_status") val alcoholStatus: String?,
    val diabetes: Int,
    val hypertension: Int,
    @SerializedName("exposure_duration_years") val exposureDurationYears: Float?,
    val symptoms: String?,
    val notes: String?
)

data class SavePatientResponse(
    val success: Boolean,
    val message: String,
    @SerializedName("patient_id") val patientId: String?
)

data class GetPatientsResponse(
    val success: Boolean,
    val message: String,
    val patients: List<PatientDto>?
)

data class PatientDto(
    val id: String,
    @SerializedName("doctor_id") val doctorId: String,
    @SerializedName("patient_name") val patientName: String,
    @SerializedName("patient_code") val patientCode: String?,
    val age: Int?,
    val gender: String?,
    val occupation: String?,
    @SerializedName("smoking_status") val smokingStatus: String?,
    @SerializedName("alcohol_status") val alcoholStatus: String?,
    val diabetes: String?,
    val hypertension: String?,
    @SerializedName("exposure_duration_years") val exposureDurationYears: String?,
    val symptoms: String?,
    val notes: String?,
    @SerializedName("created_at") val createdAt: String,
    @SerializedName("report_count") val reportCount: String?,
    @SerializedName("last_visit") val lastVisit: String?
)

data class DeletePatientRequest(
    @SerializedName("patient_id") val patientId: String,
    @SerializedName("doctor_id") val doctorId: String
)

// ─── Generic ───────────────────────────────────────────────────────────────

data class BaseResponse(
    val success: Boolean,
    val message: String
)

data class UploadDocumentResponse(
    val success: Boolean,
    val message: String,
    @SerializedName("file_path") val filePath: String?,
    @SerializedName("file_name") val fileName: String?,
    @SerializedName("patient_id") val patientId: String?,
    @SerializedName("record_id") val recordId: String?,
    @SerializedName("doc_type") val docType: String?
)
