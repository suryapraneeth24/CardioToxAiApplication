package com.simats.cardiotoxai.data.local

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import com.google.gson.Gson
import com.simats.cardiotoxai.data.models.DoctorSession

class SessionManager(context: Context) {

    private val masterKey = MasterKey.Builder(context)
        .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
        .build()

    private val prefs: SharedPreferences = try {
        EncryptedSharedPreferences.create(
            context,
            "cardiotox_session",
            masterKey,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
        )
    } catch (e: Exception) {
        // Fallback to regular prefs if encryption fails (e.g. on some devices)
        context.getSharedPreferences("cardiotox_session_fallback", Context.MODE_PRIVATE)
    }

    private val gson = Gson()

    companion object {
        private const val KEY_SESSION = "session"
        private const val KEY_REMEMBER = "remember_me"
        private const val KEY_SAVED_EMAIL = "saved_email"
    }

    fun saveSession(session: DoctorSession, rememberMe: Boolean = false) {
        prefs.edit()
            .putString(KEY_SESSION, gson.toJson(session))
            .putBoolean(KEY_REMEMBER, rememberMe)
            .apply()
        if (rememberMe) {
            prefs.edit().putString(KEY_SAVED_EMAIL, session.email).apply()
        }
    }

    fun getSession(): DoctorSession? {
        val json = prefs.getString(KEY_SESSION, null) ?: return null
        return try {
            gson.fromJson(json, DoctorSession::class.java)
        } catch (e: Exception) {
            null
        }
    }

    fun isLoggedIn(): Boolean = getSession() != null

    fun clearSession() {
        prefs.edit().remove(KEY_SESSION).apply()
    }

    fun getSavedEmail(): String? = prefs.getString(KEY_SAVED_EMAIL, null)

    fun isRememberMe(): Boolean = prefs.getBoolean(KEY_REMEMBER, false)

    fun setRememberMe(enabled: Boolean) {
        prefs.edit().putBoolean(KEY_REMEMBER, enabled).apply()
    }

    fun getConfidenceThreshold(): Float = prefs.getFloat("confidence_threshold", 0.70f)
    fun setConfidenceThreshold(value: Float) = prefs.edit().putFloat("confidence_threshold", value).apply()

    fun getEcgAlertsEnabled(): Boolean = prefs.getBoolean("ecg_alerts", true)
    fun setEcgAlertsEnabled(enabled: Boolean) = prefs.edit().putBoolean("ecg_alerts", enabled).apply()

    fun getCriticalWarningsEnabled(): Boolean = prefs.getBoolean("critical_warnings", true)
    fun setCriticalWarningsEnabled(enabled: Boolean) = prefs.edit().putBoolean("critical_warnings", enabled).apply()
}
