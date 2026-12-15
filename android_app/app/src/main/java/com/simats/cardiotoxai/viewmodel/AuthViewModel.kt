package com.simats.cardiotoxai.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.simats.cardiotoxai.data.local.SessionManager
import com.simats.cardiotoxai.data.models.DoctorSession
import com.simats.cardiotoxai.data.repository.AuthRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

sealed class AuthState {
    object Idle : AuthState()
    object Loading : AuthState()
    data class Success(val session: DoctorSession) : AuthState()
    object Registered : AuthState()
    data class Error(val message: String) : AuthState()
    object OtpSent : AuthState()
    object OtpVerified : AuthState()
    object PasswordUpdated : AuthState()
}

class AuthViewModel(app: Application) : AndroidViewModel(app) {
    private val sessionManager = SessionManager(app)
    private val repository = AuthRepository(sessionManager)

    private val _state = MutableStateFlow<AuthState>(AuthState.Idle)
    val state: StateFlow<AuthState> = _state
    val authState: StateFlow<AuthState> = _state

    private val _session = MutableStateFlow<DoctorSession?>(null)
    val session: StateFlow<DoctorSession?> = _session

    // Temp storage for OTP flow
    var pendingEmail: String = ""
    var pendingOtp: String = ""
    var pendingName: String = ""
    var pendingPassword: String = ""

    init {
        _session.value = repository.getCurrentSession()
    }

    fun login(email: String, password: String, rememberMe: Boolean = false) {
        if (email.isBlank() || password.isBlank()) {
            _state.value = AuthState.Error("Email and password are required")
            return
        }
        viewModelScope.launch {
            _state.value = AuthState.Loading
            val result = repository.login(email, password, rememberMe)
            result.fold(
                onSuccess = { session ->
                    _session.value = session
                    _state.value = AuthState.Success(session)
                },
                onFailure = { _state.value = AuthState.Error(it.message ?: "Login failed") }
            )
        }
    }

    fun register(name: String, email: String, password: String) {
        if (name.isBlank() || email.isBlank() || password.isBlank()) {
            _state.value = AuthState.Error("All fields are required")
            return
        }
        viewModelScope.launch {
            _state.value = AuthState.Loading
            val result = repository.register(name, email, password)
            result.fold(
                onSuccess = { _state.value = AuthState.Registered },
                onFailure = { _state.value = AuthState.Error(it.message ?: "Registration failed") }
            )
        }
    }

    fun sendOtpForRegistration(email: String) {
        viewModelScope.launch {
            _state.value = AuthState.Loading
            pendingEmail = email
            val result = repository.sendOtp(email, "register")
            result.fold(
                onSuccess = { _state.value = AuthState.OtpSent },
                onFailure = { _state.value = AuthState.Error(it.message ?: "Failed to send OTP") }
            )
        }
    }

    fun sendOtpForReset(email: String) {
        viewModelScope.launch {
            _state.value = AuthState.Loading
            pendingEmail = email
            val result = repository.sendOtp(email, "reset")
            result.fold(
                onSuccess = { _state.value = AuthState.OtpSent },
                onFailure = { _state.value = AuthState.Error(it.message ?: "Failed to send OTP") }
            )
        }
    }

    fun verifyOtp(email: String, otp: String, purpose: String, name: String = "", password: String = "") {
        viewModelScope.launch {
            _state.value = AuthState.Loading
            val result = repository.verifyOtp(email, otp, purpose)
            result.fold(
                onSuccess = {
                    pendingOtp = otp
                    if (purpose == "register") {
                        // Now register the user
                        val regResult = repository.register(name, email, password)
                        regResult.fold(
                            onSuccess = { _state.value = AuthState.OtpVerified },
                            onFailure = { _state.value = AuthState.Error(it.message ?: "Registration failed") }
                        )
                    } else {
                        _state.value = AuthState.OtpVerified
                    }
                },
                onFailure = { _state.value = AuthState.Error(it.message ?: "Invalid OTP") }
            )
        }
    }

    fun updatePassword(email: String, newPassword: String) {
        viewModelScope.launch {
            _state.value = AuthState.Loading
            val result = repository.updatePassword(email, newPassword)
            result.fold(
                onSuccess = { _state.value = AuthState.PasswordUpdated },
                onFailure = { _state.value = AuthState.Error(it.message ?: "Password update failed") }
            )
        }
    }

    fun sendOtpForPasswordReset(email: String) {
        sendOtpForReset(email)
    }

    fun resetPassword(email: String, otp: String, newPassword: String) {
        updatePassword(email, newPassword)
    }

    fun logout() {
        repository.logout()
        _session.value = null
        _state.value = AuthState.Idle
    }

    fun updateProfile(newName: String, newEmail: String, onResult: (Result<DoctorSession>) -> Unit = {}) {
        val current = _session.value ?: return
        viewModelScope.launch {
            val result = repository.updateProfile(current.id, newName, newEmail)
            result.onSuccess { updated ->
                _session.value = updated
            }
            onResult(result)
        }
    }

    fun changePassword(currentEmail: String, newPassword: String, onResult: (Result<Unit>) -> Unit) {
        viewModelScope.launch {
            val result = repository.updatePassword(currentEmail, newPassword)
            onResult(result)
        }
    }

    fun getConfidenceThreshold(): Float = sessionManager.getConfidenceThreshold()
    fun setConfidenceThreshold(value: Float) = sessionManager.setConfidenceThreshold(value)

    fun getEcgAlertsEnabled(): Boolean = sessionManager.getEcgAlertsEnabled()
    fun setEcgAlertsEnabled(enabled: Boolean) = sessionManager.setEcgAlertsEnabled(enabled)

    fun getCriticalWarningsEnabled(): Boolean = sessionManager.getCriticalWarningsEnabled()
    fun setCriticalWarningsEnabled(enabled: Boolean) = sessionManager.setCriticalWarningsEnabled(enabled)

    fun setRememberMe(enabled: Boolean) = sessionManager.setRememberMe(enabled)

    fun resetState() { _state.value = AuthState.Idle }
    fun getSavedEmail(): String? = repository.getSavedEmail()
    fun isRememberMe(): Boolean = repository.isRememberMe()
}
