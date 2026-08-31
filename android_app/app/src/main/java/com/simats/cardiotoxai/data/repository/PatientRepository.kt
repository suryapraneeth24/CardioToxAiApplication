package com.simats.cardiotoxai.data.repository

import com.simats.cardiotoxai.data.api.ApiClient
import com.simats.cardiotoxai.data.api.models.*
import com.simats.cardiotoxai.data.models.Patient
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

import android.util.Log

class PatientRepository {
    private val api = ApiClient.apiService
    private val TAG = "PatientRepository"

    suspend fun savePatient(patient: Patient): Result<Unit> = withContext(Dispatchers.IO) {
        try {
            Log.d(TAG, "savePatient called: name=${patient.patientName}, doctorId=${patient.doctorId}")
            val request = PatientRequest(
                id = patient.id,
                doctorId = patient.doctorId,
                patientName = patient.patientName,
                patientCode = patient.patientCode.ifEmpty { null },
                age = patient.age,
                gender = patient.gender,
                occupation = patient.occupation.ifEmpty { null },
                smokingStatus = patient.smokingStatus,
                alcoholStatus = patient.alcoholStatus,
                diabetes = if (patient.diabetes) 1 else 0,
                hypertension = if (patient.hypertension) 1 else 0,
                exposureDurationYears = patient.exposureDurationYears,
                symptoms = patient.symptoms.ifEmpty { null },
                notes = patient.notes.ifEmpty { null }
            )
            val response = api.savePatient(request)
            if (response.isSuccessful && response.body()?.success == true) {
                Log.i(TAG, "savePatient: Success! patientId=${patient.id}")
                Result.success(Unit)
            } else {
                val errorMsg = response.body()?.message ?: "Failed to save patient"
                Log.e(TAG, "savePatient: API failed with msg: $errorMsg")
                Result.failure(Exception(errorMsg))
            }
        } catch (e: Exception) {
            Log.e(TAG, "savePatient exception: ${e.message}", e)
            Result.failure(Exception("Network error: ${e.message}"))
        }
    }

    suspend fun getPatients(doctorId: String): Result<List<Patient>> = withContext(Dispatchers.IO) {
        try {
            Log.d(TAG, "getPatients called: doctorId=$doctorId")
            val response = api.getPatients(doctorId)
            if (response.isSuccessful && response.body()?.success == true) {
                val patients = response.body()!!.patients?.map { dto ->
                    Patient(
                        id = dto.id,
                        doctorId = dto.doctorId,
                        patientName = dto.patientName,
                        patientCode = dto.patientCode ?: "",
                        age = dto.age ?: 0,
                        gender = dto.gender ?: "",
                        occupation = dto.occupation ?: "",
                        smokingStatus = dto.smokingStatus ?: "Never",
                        alcoholStatus = dto.alcoholStatus ?: "Never",
                        diabetes = dto.diabetes == "1",
                        hypertension = dto.hypertension == "1",
                        exposureDurationYears = dto.exposureDurationYears?.toFloatOrNull() ?: 0f,
                        symptoms = dto.symptoms ?: "",
                        notes = dto.notes ?: "",
                        createdAt = dto.createdAt,
                        reportCount = dto.reportCount?.toIntOrNull() ?: 0,
                        lastVisit = dto.lastVisit
                    )
                } ?: emptyList()
                Log.i(TAG, "getPatients: Success! Loaded ${patients.size} patients")
                Result.success(patients)
            } else {
                val errorMsg = response.body()?.message ?: "Failed to load patients"
                Log.e(TAG, "getPatients: API failed with msg: $errorMsg")
                Result.failure(Exception(errorMsg))
            }
        } catch (e: Exception) {
            Log.e(TAG, "getPatients exception: ${e.message}", e)
            Result.failure(Exception("Network error: ${e.message}"))
        }
    }

    suspend fun deletePatient(patientId: String, doctorId: String): Result<Unit> = withContext(Dispatchers.IO) {
        try {
            Log.d(TAG, "deletePatient called: patientId=$patientId, doctorId=$doctorId")
            val response = api.deletePatient(DeletePatientRequest(patientId, doctorId))
            if (response.isSuccessful && response.body()?.success == true) {
                Log.i(TAG, "deletePatient: Success!")
                Result.success(Unit)
            } else {
                val errorMsg = response.body()?.message ?: "Failed to delete patient"
                Log.e(TAG, "deletePatient: API failed with msg: $errorMsg")
                Result.failure(Exception(errorMsg))
            }
        } catch (e: Exception) {
            Log.e(TAG, "deletePatient exception: ${e.message}", e)
            Result.failure(Exception("Network error: ${e.message}"))
        }
    }
}
