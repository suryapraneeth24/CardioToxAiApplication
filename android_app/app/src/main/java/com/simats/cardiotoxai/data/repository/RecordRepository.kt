package com.simats.cardiotoxai.data.repository

import com.google.gson.Gson
import com.simats.cardiotoxai.data.api.ApiClient
import com.simats.cardiotoxai.data.api.models.*
import com.simats.cardiotoxai.data.models.PatientRecord
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

import android.util.Log

class RecordRepository {
    private val api = ApiClient.apiService
    private val gson = Gson()
    private val TAG = "RecordRepository"

    suspend fun saveRecord(record: PatientRecord): Result<Unit> = withContext(Dispatchers.IO) {
        try {
            Log.d(TAG, "saveRecord called: recordId=${record.id}, patientName=${record.patient.patientName}")
            val json = gson.toJson(record)
            Log.d(TAG, "Serialized JSON size: ${json.length} chars")
            
            val response = api.saveRecord(SaveRecordRequest(
                userId = record.userId,
                recordId = record.id,
                recordData = json
            ))
            
            if (response.isSuccessful && response.body()?.success == true) {
                Log.i(TAG, "saveRecord: Success! Response: ${response.body()?.message}")
                Result.success(Unit)
            } else {
                val errorMsg = response.body()?.message ?: "Save failed"
                Log.e(TAG, "saveRecord: API error! Message: $errorMsg, HttpCode: ${response.code()}")
                Result.failure(Exception(errorMsg))
            }
        } catch (e: Exception) {
            Log.e(TAG, "saveRecord exception: ${e.message}", e)
            Result.failure(Exception("Network error: ${e.message}"))
        }
    }

    suspend fun getRecords(userId: String): Result<List<PatientRecord>> = withContext(Dispatchers.IO) {
        try {
            val response = api.getRecords(userId)
            if (response.isSuccessful && response.body()?.success == true) {
                val records = response.body()!!.records ?: emptyList()
                Result.success(records)
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to load records"))
            }
        } catch (e: Exception) {
            Result.failure(Exception("Network error: ${e.message}"))
        }
    }

    suspend fun deleteRecord(recordId: String, userId: String): Result<Unit> = withContext(Dispatchers.IO) {
        try {
            val response = api.deleteRecord(DeleteRecordRequest(recordId, userId))
            if (response.isSuccessful && response.body()?.success == true) Result.success(Unit)
            else Result.failure(Exception(response.body()?.message ?: "Delete failed"))
        } catch (e: Exception) {
            Result.failure(Exception("Network error: ${e.message}"))
        }
    }
}
