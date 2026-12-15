package com.simats.cardiotoxai.data.repository

import android.util.Log
import com.google.gson.Gson
import com.simats.cardiotoxai.data.api.ApiClient
import com.simats.cardiotoxai.data.api.models.*
import com.simats.cardiotoxai.data.local.SessionManager
import com.simats.cardiotoxai.data.models.DoctorSession
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import retrofit2.Response
import java.security.MessageDigest

class AuthRepository(private val sessionManager: SessionManager) {
    private val api = ApiClient.apiService
    private val gson = Gson()
    private val TAG = "AuthRepository"

    private fun hashPassword(password: String): String {
        val bytes = MessageDigest.getInstance("SHA-256").digest(password.toByteArray(Charsets.UTF_8))
        return bytes.joinToString("") { "%02x".format(it) }
    }

    private fun extractErrorMessage(response: Response<*>, fallback: String): String {
        return try {
            val raw = response.errorBody()?.string()
            if (!raw.isNullOrBlank()) {
                gson.fromJson(raw, BaseResponse::class.java)?.message?.takeIf { it.isNotBlank() } ?: fallback
            } else {
                fallback
            }
        } catch (_: Exception) {
            fallback
        }
    }

    suspend fun login(email: String, password: String, rememberMe: Boolean): Result<DoctorSession> =
        withContext(Dispatchers.IO) {
            try {
                val normalizedEmail = email.trim().lowercase()
                Log.d(TAG, "login called: email=$normalizedEmail, rememberMe=$rememberMe")
                val response = api.login(LoginRequest(normalizedEmail, hashPassword(password)))
                if (response.isSuccessful && response.body()?.success == true && response.body()?.user != null) {
                    val user = response.body()!!.user!!
                    val session = DoctorSession(user.id, user.name, user.email)
                    Log.i(TAG, "login: Success! userId=${user.id}, userName=${user.name}")
                    sessionManager.saveSession(session, rememberMe)
                    Result.success(session)
                } else {
                    val errorMsg = response.body()?.message ?: extractErrorMessage(response, "Invalid email or password.")
                    Log.e(TAG, "login: Failed! API msg: $errorMsg")
                    Result.failure(Exception(errorMsg))
                }
            } catch (e: Exception) {
                Log.e(TAG, "login exception: ${e.message}", e)
                Result.failure(Exception("Network error: ${e.message}"))
            }
        }

    suspend fun register(name: String, email: String, password: String): Result<Unit> =
        withContext(Dispatchers.IO) {
            try {
                val cleanName = name.trim()
                val normalizedEmail = email.trim().lowercase()
                Log.d(TAG, "register called: name=$cleanName, email=$normalizedEmail")
                val id = java.util.UUID.randomUUID().toString()
                val response = api.register(RegisterRequest(id, cleanName, normalizedEmail, hashPassword(password)))
                if (response.isSuccessful && response.body()?.success == true) {
                    Log.i(TAG, "register: Success!")
                    Result.success(Unit)
                } else {
                    val errorMsg = response.body()?.message ?: extractErrorMessage(response, "Registration failed")
                    Log.e(TAG, "register: Failed! API msg: $errorMsg")
                    Result.failure(Exception(errorMsg))
                }
            } catch (e: Exception) {
                Log.e(TAG, "register exception: ${e.message}", e)
                Result.failure(Exception("Network error: ${e.message}"))
            }
        }

    suspend fun sendOtp(email: String, purpose: String): Result<Unit> =
        withContext(Dispatchers.IO) {
            try {
                val response = api.sendOtp(SendOtpRequest(email.trim().lowercase(), purpose))
                if (response.isSuccessful && response.body()?.success == true) {
                    Result.success(Unit)
                } else {
                    Result.failure(Exception(response.body()?.message ?: extractErrorMessage(response, "Failed to send OTP")))
                }
            } catch (e: Exception) {
                Result.failure(Exception("Network error: ${e.message}"))
            }
        }

    suspend fun verifyOtp(email: String, otp: String, purpose: String): Result<Unit> =
        withContext(Dispatchers.IO) {
            try {
                val response = api.verifyOtp(VerifyOtpRequest(email.trim().lowercase(), otp.trim(), purpose))
                if (response.isSuccessful && response.body()?.success == true) {
                    Result.success(Unit)
                } else {
                    Result.failure(Exception(response.body()?.message ?: extractErrorMessage(response, "Invalid OTP")))
                }
            } catch (e: Exception) {
                Result.failure(Exception("Network error: ${e.message}"))
            }
        }

    suspend fun updatePassword(email: String, newPassword: String): Result<Unit> =
        withContext(Dispatchers.IO) {
            try {
                val normalizedEmail = email.trim().lowercase()
                Log.d(TAG, "updatePassword called: email=$normalizedEmail")
                val response = api.updatePassword(UpdatePasswordRequest(normalizedEmail, hashPassword(newPassword)))
                if (response.isSuccessful && response.body()?.success == true) {
                    Log.i(TAG, "updatePassword: Success!")
                    Result.success(Unit)
                } else {
                    val errorMsg = response.body()?.message ?: extractErrorMessage(response, "Password update failed")
                    Log.e(TAG, "updatePassword: Failed! API msg: $errorMsg")
                    Result.failure(Exception(errorMsg))
                }
            } catch (e: Exception) {
                Log.e(TAG, "updatePassword exception: ${e.message}", e)
                Result.failure(Exception("Network error: ${e.message}"))
            }
        }

    suspend fun updateProfile(userId: String, newName: String, newEmail: String): Result<DoctorSession> =
        withContext(Dispatchers.IO) {
            try {
                val cleanName = newName.trim()
                val normalizedEmail = newEmail.trim().lowercase()
                val response = api.updateProfile(UpdateProfileRequest(userId, cleanName, normalizedEmail))
                if (response.isSuccessful && response.body()?.success == true && response.body()?.user != null) {
                    val user = response.body()!!.user!!
                    val updated = DoctorSession(user.id, user.name, user.email)
                    sessionManager.saveSession(updated, isRememberMe())
                    Result.success(updated)
                } else {
                    val errorMsg = response.body()?.message ?: extractErrorMessage(response, "Profile update failed")
                    Result.failure(Exception(errorMsg))
                }
            } catch (e: Exception) {
                Result.failure(Exception("Network error: ${e.message}"))
            }
        }

    fun getCurrentSession(): DoctorSession? = sessionManager.getSession()
    fun logout() = sessionManager.clearSession()
    fun getSavedEmail(): String? = sessionManager.getSavedEmail()
    fun isRememberMe(): Boolean = sessionManager.isRememberMe()
}
