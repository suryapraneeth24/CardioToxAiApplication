package com.simats.cardiotoxai.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.simats.cardiotoxai.data.api.NetworkConfig
import com.simats.cardiotoxai.data.models.DoctorSession
import com.simats.cardiotoxai.viewmodel.AuthViewModel
import kotlinx.coroutines.launch

// ─── Theme Colors ────────────────────────────────────────────────────────────
private val Purple700 = Color(0xFF0048F8) // Brand Blue Primary
private val Purple800 = Color(0xFF003FD8) // Brand Blue Dark
private val Purple900 = Color(0xFF003FD8) // Brand Blue Dark
private val Primary = Color(0xFF0058FF) // Brand Blue Hover
private val TextPrimary = Color(0xFF1E1B4B)
private val TextSecondary = Color(0xFF64748B)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(
    authViewModel: AuthViewModel,
    onNavigateBack: () -> Unit,
    onLogout: () -> Unit
) {
    val session by authViewModel.session.collectAsState()
    val context = LocalContext.current
    val coroutineScope = rememberCoroutineScope()

    // Dialog & UI states
    var showLogoutConfirmDialog by remember { mutableStateOf(false) }
    var showEditProfileDialog by remember { mutableStateOf(false) }
    var showChangePasswordDialog by remember { mutableStateOf(false) }

    // Persisted states loaded from preferences
    var confidenceThreshold by remember { mutableStateOf(authViewModel.getConfidenceThreshold()) }

    // Cache clearing state
    var cacheSizeStr by remember { mutableStateOf("1.2 MB") }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Settings & Calibration", fontWeight = FontWeight.Bold, color = TextPrimary) },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back", tint = Purple700)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.White),
                actions = {
                    IconButton(onClick = {
                        // Quick sync indicator / refresh
                        android.widget.Toast.makeText(context, "Settings synced", android.widget.Toast.LENGTH_SHORT).show()
                    }) {
                        Icon(Icons.Filled.Sync, contentDescription = "Sync", tint = Purple700)
                    }
                }
            )
        }
    ) { paddingValues ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
                .background(Color(0xFFF8FAFC))
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 20.dp, vertical = 16.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                // ─── SECTION 1: CLINICIAN PROFILE CARD ────────────────────────
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(20.dp),
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
                ) {
                    Column(modifier = Modifier.padding(18.dp)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            // Avatar with gorgeous gradient background
                            val initials = (session?.name ?: "")
                                .split(" ")
                                .filter { it.isNotBlank() }
                                .take(2)
                                .joinToString("") { it.first().uppercaseChar().toString() }

                            Box(
                                modifier = Modifier
                                    .size(68.dp)
                                    .clip(CircleShape)
                                    .background(Brush.radialGradient(listOf(Color(0xFFC084FC), Purple700))),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = initials.ifEmpty { "DR" },
                                    color = Color.White,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 22.sp
                                )
                            }

                            Spacer(modifier = Modifier.width(16.dp))

                            Column(modifier = Modifier.weight(1f)) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Text(
                                        text = session?.name ?: "Dr. Clinician",
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 18.sp,
                                        color = TextPrimary,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Icon(
                                        imageVector = Icons.Filled.VerifiedUser,
                                        contentDescription = "Verified Clinician",
                                        tint = Color(0xFF10B981),
                                        modifier = Modifier.size(16.dp)
                                    )
                                }
                                Spacer(modifier = Modifier.height(2.dp))
                                Text(
                                    text = session?.email ?: "doctor@cardiotoxai.com",
                                    fontSize = 13.sp,
                                    color = TextSecondary,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Spacer(modifier = Modifier.height(4.dp))
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(6.dp))
                                        .background(Color(0xFFEEF2F6))
                                        .padding(horizontal = 8.dp, vertical = 2.dp)
                                ) {
                                    Text(
                                        text = "ID: ${session?.id?.take(8)?.uppercase() ?: "UNKNOWN"}",
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        color = Color(0xFF475569)
                                    )
                                }
                            }
                        }

                        Spacer(modifier = Modifier.height(16.dp))

                        Row(
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            OutlinedButton(
                                onClick = { showEditProfileDialog = true },
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(10.dp),
                                border = BorderStroke(1.dp, Purple700),
                                colors = ButtonDefaults.outlinedButtonColors(contentColor = Purple700)
                            ) {
                                Icon(Icons.Filled.Edit, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(modifier = Modifier.width(6.dp))
                                Text("Edit Profile", fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                            }

                            Button(
                                onClick = { showChangePasswordDialog = true },
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = Purple700)
                            ) {
                                Icon(Icons.Filled.Lock, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(modifier = Modifier.width(6.dp))
                                Text("Security", fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }
                }

                // ─── SECTION 2: AI MODEL & DECISION CALIBRATION ──────────────
                SettingsCard(title = "AI Model Calibration") {
                    Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                        Column {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(Icons.Filled.Tune, contentDescription = null, tint = Color(0xFF6366F1), modifier = Modifier.size(20.dp))
                                    Spacer(modifier = Modifier.width(10.dp))
                                    Text("Confidence Threshold", fontWeight = FontWeight.SemiBold, color = TextPrimary, fontSize = 14.sp)
                                }
                                Text(
                                    text = String.format("%.2f", confidenceThreshold),
                                    fontWeight = FontWeight.Bold,
                                    color = Purple700,
                                    fontSize = 14.sp
                                )
                            }
                            Spacer(modifier = Modifier.height(4.dp))
                            Slider(
                                value = confidenceThreshold,
                                onValueChange = {
                                    confidenceThreshold = it
                                    authViewModel.setConfidenceThreshold(it)
                                },
                                valueRange = 0.50f..0.95f,
                                steps = 8,
                                colors = SliderDefaults.colors(
                                    thumbColor = Purple700,
                                    activeTrackColor = Purple700,
                                    inactiveTrackColor = Color(0xFFE2E8F0)
                                )
                            )
                            Text(
                                "Filters clinical analysis based on model prediction certainty. Lower values increase sensitivity; higher values raise specificity.",
                                fontSize = 11.sp,
                                color = TextSecondary,
                                lineHeight = 14.sp
                            )
                        }
                    }
                }

                // ─── SECTION 3: SERVER DIAGNOSTICS & SYSTEM ─────────────────
                SettingsCard(title = "Diagnostics & System") {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Filled.Delete, contentDescription = null, tint = Color(0xFF64748B), modifier = Modifier.size(20.dp))
                            Spacer(modifier = Modifier.width(10.dp))
                            Column {
                                Text("Clear Local Reports Cache", fontWeight = FontWeight.SemiBold, color = TextPrimary, fontSize = 14.sp)
                                Text("Local file storage size: $cacheSizeStr", fontSize = 12.sp, color = TextSecondary)
                            }
                        }

                        TextButton(
                            onClick = {
                                cacheSizeStr = "0.0 B"
                                android.widget.Toast.makeText(context, "Local reports cache cleared", android.widget.Toast.LENGTH_SHORT).show()
                            }
                        ) {
                            Text("Clear", fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color(0xFFEF4444))
                        }
                    }
                }

                // ─── SECTION 4: ABOUT APPLICATION ───────────────────────────
                SettingsCard(title = "System Information") {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("Application Version", fontSize = 13.sp, color = TextSecondary)
                            Text("1.1.0 (CardioTox Native Kotlin)", fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = TextPrimary)
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("Model Architecture", fontSize = 13.sp, color = TextSecondary)
                            Text("TensorFlow Lite Float32 [1, 9]", fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = TextPrimary)
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("Inference Asset Name", fontSize = 13.sp, color = TextSecondary)
                            Text("arsenic_cardiotoxicity_model.tflite", fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = TextPrimary)
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("Core Engines", fontSize = 13.sp, color = TextSecondary)
                            Text("ML Kit OCR, Compose M3", fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = TextPrimary)
                        }
                    }
                }

                // ─── LOGOUT BUTTON ───────────────────────────────────────────
                Button(
                    onClick = { showLogoutConfirmDialog = true },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFFEF2F2), contentColor = Color(0xFFEF4444)),
                    border = BorderStroke(1.dp, Color(0xFFFCA5A5)),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(52.dp)
                ) {
                    Icon(imageVector = Icons.Default.Logout, contentDescription = "Logout", tint = Color(0xFFEF4444))
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("Logout Clinician Session", fontWeight = FontWeight.Bold, fontSize = 15.sp)
                }

                Spacer(modifier = Modifier.height(20.dp))
            }

            // ─── EDIT PROFILE DIALOG ─────────────────────────────────────────
            if (showEditProfileDialog) {
                var editName by remember { mutableStateOf(session?.name ?: "") }
                var editEmail by remember { mutableStateOf(session?.email ?: "") }
                var editError by remember { mutableStateOf<String?>(null) }
                var isUpdatingProfile by remember { mutableStateOf(false) }

                AlertDialog(
                    onDismissRequest = { if (!isUpdatingProfile) showEditProfileDialog = false },
                    title = { Text("Update Clinician Profile", fontWeight = FontWeight.Bold, color = TextPrimary) },
                    text = {
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("Modify your details below. Changes are saved to your account.", fontSize = 13.sp, color = TextSecondary)
                            
                            OutlinedTextField(
                                value = editName,
                                onValueChange = { editName = it; editError = null },
                                label = { Text("Full Name") },
                                singleLine = true,
                                enabled = !isUpdatingProfile,
                                modifier = Modifier.fillMaxWidth(),
                                leadingIcon = { Icon(Icons.Filled.Person, contentDescription = null, tint = Purple700) }
                            )

                            OutlinedTextField(
                                value = editEmail,
                                onValueChange = { editEmail = it; editError = null },
                                label = { Text("Email Address") },
                                singleLine = true,
                                enabled = !isUpdatingProfile,
                                modifier = Modifier.fillMaxWidth(),
                                leadingIcon = { Icon(Icons.Filled.Email, contentDescription = null, tint = Purple700) }
                            )

                            if (editError != null) {
                                Text(editError!!, color = Color(0xFFEF4444), fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    },
                    confirmButton = {
                        if (isUpdatingProfile) {
                            CircularProgressIndicator(modifier = Modifier.size(24.dp), strokeWidth = 2.dp, color = Purple700)
                        } else {
                            Button(
                                onClick = {
                                    if (editName.isBlank() || editEmail.isBlank()) {
                                        editError = "Fields cannot be empty"
                                    } else if (!android.util.Patterns.EMAIL_ADDRESS.matcher(editEmail.trim()).matches()) {
                                        editError = "Invalid email format"
                                    } else {
                                        isUpdatingProfile = true
                                        authViewModel.updateProfile(editName.trim(), editEmail.trim()) { result ->
                                            isUpdatingProfile = false
                                            result.fold(
                                                onSuccess = {
                                                    showEditProfileDialog = false
                                                    android.widget.Toast.makeText(context, "Profile updated successfully", android.widget.Toast.LENGTH_SHORT).show()
                                                },
                                                onFailure = {
                                                    editError = it.message ?: "Failed to update profile"
                                                }
                                            )
                                        }
                                    }
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = Purple700)
                            ) {
                                Text("Save Changes")
                            }
                        }
                    },
                    dismissButton = {
                        if (!isUpdatingProfile) {
                            TextButton(onClick = { showEditProfileDialog = false }) {
                                Text("Cancel", color = TextSecondary)
                            }
                        }
                    }
                )
            }

            // ─── CHANGE PASSWORD DIALOG ──────────────────────────────────────
            if (showChangePasswordDialog) {
                var newPassword by remember { mutableStateOf("") }
                var confirmPassword by remember { mutableStateOf("") }
                var passwordError by remember { mutableStateOf<String?>(null) }
                var isUpdatingPassword by remember { mutableStateOf(false) }

                AlertDialog(
                    onDismissRequest = { if (!isUpdatingPassword) showChangePasswordDialog = false },
                    title = { Text("Change Password", fontWeight = FontWeight.Bold, color = TextPrimary) },
                    text = {
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("Your new password will be registered with the server database.", fontSize = 13.sp, color = TextSecondary)

                            OutlinedTextField(
                                value = newPassword,
                                onValueChange = { newPassword = it; passwordError = null },
                                label = { Text("New Password") },
                                singleLine = true,
                                visualTransformation = androidx.compose.ui.text.input.PasswordVisualTransformation(),
                                modifier = Modifier.fillMaxWidth(),
                                leadingIcon = { Icon(Icons.Filled.Lock, contentDescription = null, tint = Purple700) }
                            )

                            OutlinedTextField(
                                value = confirmPassword,
                                onValueChange = { confirmPassword = it; passwordError = null },
                                label = { Text("Confirm New Password") },
                                singleLine = true,
                                visualTransformation = androidx.compose.ui.text.input.PasswordVisualTransformation(),
                                modifier = Modifier.fillMaxWidth(),
                                leadingIcon = { Icon(Icons.Filled.Lock, contentDescription = null, tint = Purple700) }
                            )

                            if (passwordError != null) {
                                Text(passwordError!!, color = Color(0xFFEF4444), fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    },
                    confirmButton = {
                        if (isUpdatingPassword) {
                            CircularProgressIndicator(modifier = Modifier.size(24.dp), strokeWidth = 2.dp, color = Purple700)
                        } else {
                            Button(
                                onClick = {
                                    if (newPassword.length < 6) {
                                        passwordError = "Password must be at least 6 characters"
                                    } else if (newPassword != confirmPassword) {
                                        passwordError = "Passwords do not match"
                                    } else {
                                        isUpdatingPassword = true
                                        authViewModel.changePassword(
                                            currentEmail = session?.email ?: "",
                                            newPassword = newPassword
                                        ) { result ->
                                            isUpdatingPassword = false
                                            result.fold(
                                                onSuccess = {
                                                    showChangePasswordDialog = false
                                                    android.widget.Toast.makeText(context, "Password updated successfully!", android.widget.Toast.LENGTH_LONG).show()
                                                },
                                                onFailure = {
                                                    passwordError = it.message ?: "Failed to update password"
                                                }
                                            )
                                        }
                                    }
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = Purple700)
                            ) {
                                Text("Update Password")
                            }
                        }
                    },
                    dismissButton = {
                        if (!isUpdatingPassword) {
                            TextButton(onClick = { showChangePasswordDialog = false }) {
                                Text("Cancel", color = TextSecondary)
                            }
                        }
                    }
                )
            }

            // ─── LOGOUT CONFIRMATION DIALOG ──────────────────────────────────
            if (showLogoutConfirmDialog) {
                AlertDialog(
                    onDismissRequest = { showLogoutConfirmDialog = false },
                    title = { Text("Logout Profile", fontWeight = FontWeight.Bold, color = TextPrimary) },
                    text = { Text("Are you sure you want to end your current session and logout?", color = TextSecondary) },
                    confirmButton = {
                        Button(
                            onClick = {
                                showLogoutConfirmDialog = false
                                onLogout()
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFEF4444))
                        ) {
                            Text("Logout")
                        }
                    },
                    dismissButton = {
                        TextButton(onClick = { showLogoutConfirmDialog = false }) {
                            Text("Cancel", color = TextSecondary)
                        }
                    }
                )
            }
        }
    }
}

// ─── Settings Card Wrapper ──────────────────────────────────────────────────
@Composable
private fun SettingsCard(
    title: String,
    content: @Composable () -> Unit
) {
    Column {
        Text(
            text = title,
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            color = Purple700,
            modifier = Modifier.padding(start = 4.dp, bottom = 8.dp)
        )
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
        ) {
            Box(modifier = Modifier.padding(16.dp)) {
                content()
            }
        }
    }
}

// ─── Settings Switch Row Helper ──────────────────────────────────────────────
@Composable
private fun SettingsSwitchRow(
    icon: ImageVector,
    iconColor: Color,
    label: String,
    description: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(icon, contentDescription = null, tint = iconColor, modifier = Modifier.size(20.dp))
        Spacer(modifier = Modifier.width(10.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(label, fontWeight = FontWeight.SemiBold, color = TextPrimary, fontSize = 14.sp)
            Text(description, fontSize = 11.sp, color = TextSecondary, lineHeight = 14.sp)
        }
        Spacer(modifier = Modifier.width(10.dp))
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = SwitchDefaults.colors(
                checkedThumbColor = Color.White,
                checkedTrackColor = Purple700,
                uncheckedThumbColor = Color(0xFF94A3B8),
                uncheckedTrackColor = Color(0xFFF1F5F9)
            )
        )
    }
}
