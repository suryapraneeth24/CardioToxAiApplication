package com.simats.cardiotoxai.data.repository

import com.simats.cardiotoxai.data.api.ApiClient
import com.simats.cardiotoxai.data.api.models.*
import com.simats.cardiotoxai.data.local.SessionManager
import com.simats.cardiotoxai.data.models.DoctorSession
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.security.MessageDigest

import android.util.Log

class AuthRepository(private val sessionManager: SessionManager) {
    private val api = ApiClient.apiService
    private val TAG = "AuthRepository"

    private fun hashPassword(password: String): String {
        val bytes = MessageDigest.getInstance("SHA-256").digest(password.toByteArray())
        return bytes.joinToString("") { "%02x".format(it) }
    }

    suspend fun login(email: String, password: String, rememberMe: Boolean): Result<DoctorSession> =
        withContext(Dispatchers.IO) {
            try {
                Log.d(TAG, "login called: email=$email, rememberMe=$rememberMe")
                val response = api.login(LoginRequest(email.trim(), hashPassword(password)))
                if (response.isSuccessful && response.body()?.success == true) {
                    val user = response.body()!!.user!!
                    val session = DoctorSession(user.id, user.name, user.email)
                    Log.i(TAG, "login: Success! userId=${user.id}, userName=${user.name}")
                    sessionManager.saveSession(session, rememberMe)
                    Result.success(session)
                } else {
                    val errorMsg = response.body()?.message ?: "Login failed"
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
                Log.d(TAG, "register called: name=$name, email=$email")
                val id = java.util.UUID.randomUUID().toString()
                val response = api.register(RegisterRequest(id, name.trim(), email.trim(), hashPassword(password)))
                if (response.isSuccessful && response.body()?.success == true) {
                    Log.i(TAG, "register: Success! generatedId=$id")
                    Result.success(Unit)
                } else {
                    val errorMsg = response.body()?.message ?: "Registration failed"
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
                Log.d(TAG, "sendOtp called: email=$email, purpose=$purpose")
                val response = api.sendOtp(SendOtpRequest(email.trim(), purpose))
                if (response.isSuccessful && response.body()?.success == true) {
                    Log.i(TAG, "sendOtp: Success!")
                    Result.success(Unit)
                } else {
                    val errorMsg = response.body()?.message ?: "Failed to send OTP"
                    Log.e(TAG, "sendOtp: Failed! API msg: $errorMsg")
                    Result.failure(Exception(errorMsg))
                }
            } catch (e: Exception) {
                Log.e(TAG, "sendOtp exception: ${e.message}", e)
                Result.failure(Exception("Network error: ${e.message}"))
            }
        }

    suspend fun verifyOtp(email: String, otp: String, purpose: String): Result<Unit> =
        withContext(Dispatchers.IO) {
            try {
                Log.d(TAG, "verifyOtp called: email=$email, otp=$otp, purpose=$purpose")
                val response = api.verifyOtp(VerifyOtpRequest(email.trim(), otp.trim(), purpose))
                if (response.isSuccessful && response.body()?.success == true) {
                    Log.i(TAG, "verifyOtp: Success!")
                    Result.success(Unit)
                } else {
                    val errorMsg = response.body()?.message ?: "Invalid OTP"
                    Log.e(TAG, "verifyOtp: Failed! API msg: $errorMsg")
                    Result.failure(Exception(errorMsg))
                }
            } catch (e: Exception) {
                Log.e(TAG, "verifyOtp exception: ${e.message}", e)
                Result.failure(Exception("Network error: ${e.message}"))
            }
        }

    suspend fun updatePassword(email: String, newPassword: String): Result<Unit> =
        withContext(Dispatchers.IO) {
            try {
                Log.d(TAG, "updatePassword called: email=$email")
                val response = api.updatePassword(UpdatePasswordRequest(email.trim(), hashPassword(newPassword)))
                if (response.isSuccessful && response.body()?.success == true) {
                    Log.i(TAG, "updatePassword: Success!")
                    Result.success(Unit)
                } else {
                    val errorMsg = response.body()?.message ?: "Password update failed"
                    Log.e(TAG, "updatePassword: Failed! API msg: $errorMsg")
                    Result.failure(Exception(errorMsg))
                }
            } catch (e: Exception) {
                Log.e(TAG, "updatePassword exception: ${e.message}", e)
                Result.failure(Exception("Network error: ${e.message}"))
            }
        }

    fun getCurrentSession(): DoctorSession? = sessionManager.getSession()
    fun logout() = sessionManager.clearSession()
    fun getSavedEmail(): String? = sessionManager.getSavedEmail()
    fun isRememberMe(): Boolean = sessionManager.isRememberMe()
}
