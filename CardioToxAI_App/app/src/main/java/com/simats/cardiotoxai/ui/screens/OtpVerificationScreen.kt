package com.simats.cardiotoxai.ui.screens

import androidx.compose.runtime.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.runtime.collectAsState
import com.simats.cardiotoxai.viewmodel.AuthViewModel
import com.simats.cardiotoxai.viewmodel.AuthState
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OtpVerificationScreen(
    email: String,
    purpose: String,            // "register" or "reset"
    authViewModel: AuthViewModel,
    onNavigateToResetPassword: (String, String) -> Unit,
    onNavigateToLogin: () -> Unit
) {
    // 6-digit OTP state per box
    val otpValues = remember { mutableStateListOf("", "", "", "", "", "") }
    val focusRequesters = remember { List(6) { FocusRequester() } }
    val scrollState = rememberScrollState()

    val authState by authViewModel.authState.collectAsState()
    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()

    val isLoading = authState is AuthState.Loading

    val fullOtp = otpValues.joinToString("")

    LaunchedEffect(authState) {
        when (val state = authState) {
            is AuthState.OtpVerified -> {
                if (purpose == "register") {
                    onNavigateToLogin()
                } else {
                    onNavigateToResetPassword(email, fullOtp)
                }
                authViewModel.resetState()
            }
            is AuthState.Error -> {
                scope.launch {
                    snackbarHostState.showSnackbar(
                        message = state.message,
                        duration = SnackbarDuration.Short
                    )
                }
                authViewModel.resetState()
            }
            else -> Unit
        }
    }

    fun verifyOtp() {
        val otp = fullOtp
        if (otp.length < 6) {
            scope.launch {
                snackbarHostState.showSnackbar("Please enter the complete 6-digit OTP")
            }
            return
        }
        if (purpose == "register") {
            authViewModel.verifyOtp(
                email = email,
                otp = otp,
                purpose = "register",
                name = authViewModel.pendingName,
                password = authViewModel.pendingPassword
            )
        } else {
            authViewModel.verifyOtp(
                email = email,
                otp = otp,
                purpose = "reset"
            )
        }
    }

    fun resendOtp() {
        if (purpose == "register") {
            authViewModel.sendOtpForRegistration(email)
        } else {
            authViewModel.sendOtpForPasswordReset(email)
        }
    }

    Scaffold(
        snackbarHost = { SnackbarHost(hostState = snackbarHostState) },
        containerColor = MaterialTheme.colorScheme.primaryContainer
    ) { paddingValues ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(0.dp)
                .verticalScroll(scrollState)
        ) {
            // Blue gradient header
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(220.dp)
                    .background(
                        brush = Brush.verticalGradient(
                            colors = listOf(
                                Color(0xFF003FD8),
                                Color(0xFF0048F8),
                                Color(0xFF0058FF)
                            )
                        )
                    )
            ) {
                // Back button
                IconButton(
                    onClick = onNavigateToLogin,
                    modifier = Modifier
                        .align(Alignment.TopStart)
                        .padding(8.dp)
                ) {
                    Icon(Icons.Filled.ArrowBack, contentDescription = "Back", tint = Color.White)
                }

                Column(
                    modifier = Modifier.fillMaxSize(),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center
                ) {
                    Box(
                        modifier = Modifier
                            .size(72.dp)
                            .background(
                                color = Color.White.copy(alpha = 0.15f),
                                shape = RoundedCornerShape(50)
                            ),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = Icons.Filled.MarkEmailRead,
                            contentDescription = "OTP",
                            tint = Color.White,
                            modifier = Modifier.size(40.dp)
                        )
                    }
                    Spacer(modifier = Modifier.height(12.dp))
                    Text(
                        text = "Verify OTP",
                        fontSize = 24.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Code sent to $email",
                        fontSize = 13.sp,
                        color = Color.White.copy(alpha = 0.85f),
                        textAlign = TextAlign.Center,
                        modifier = Modifier.padding(horizontal = 32.dp)
                    )
                }
            }

            // OTP Card
            Card(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp)
                    .offset(y = (-24).dp),
                shape = RoundedCornerShape(20.dp),
                elevation = CardDefaults.cardElevation(defaultElevation = 8.dp),
                colors = CardDefaults.cardColors(containerColor = Color.White)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 24.dp, vertical = 28.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        text = "Enter the 6-digit code sent to your email address",
                        fontSize = 13.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.padding(bottom = 24.dp)
                    )

                    // 6-box OTP input row
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        otpValues.forEachIndexed { index, value ->
                            OutlinedTextField(
                                value = value,
                                onValueChange = { newVal ->
                                    val filtered = newVal.filter { it.isDigit() }
                                    if (filtered.length <= 1) {
                                        otpValues[index] = filtered
                                        if (filtered.isNotEmpty() && index < 5) {
                                            focusRequesters[index + 1].requestFocus()
                                        }
                                    } else if (filtered.length > 1) {
                                        // Handle paste: distribute across boxes
                                        val chars = filtered.take(6 - index)
                                        chars.forEachIndexed { offset, ch ->
                                            if (index + offset < 6) {
                                                otpValues[index + offset] = ch.toString()
                                            }
                                        }
                                        val nextFocus = (index + chars.length).coerceAtMost(5)
                                        focusRequesters[nextFocus].requestFocus()
                                    }
                                    // Backspace: move focus back
                                    if (filtered.isEmpty() && index > 0 && newVal.isEmpty()) {
                                        focusRequesters[index - 1].requestFocus()
                                    }
                                },
                                modifier = Modifier
                                    .weight(1f)
                                    .height(60.dp)
                                    .focusRequester(focusRequesters[index]),
                                textStyle = LocalTextStyle.current.copy(
                                    textAlign = TextAlign.Center,
                                    fontSize = 18.sp,
                                    fontWeight = FontWeight.Bold
                                ),
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                singleLine = true,
                                shape = RoundedCornerShape(12.dp),
                                colors = OutlinedTextFieldDefaults.colors(
                                    focusedBorderColor = MaterialTheme.colorScheme.primary,
                                    unfocusedBorderColor = if (value.isNotEmpty()) MaterialTheme.colorScheme.primary else Color(0xFFD1D5DB)
                                ),
                                enabled = !isLoading
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(28.dp))

                    // Verify button
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(52.dp)
                            .background(
                                brush = if (!isLoading) Brush.horizontalGradient(
                                    colors = listOf(Color(0xFF003FD8), Color(0xFF0048F8))
                                ) else Brush.horizontalGradient(
                                    colors = listOf(Color(0xFF90B0FF), Color(0xFF90B0FF))
                                ),
                                shape = RoundedCornerShape(14.dp)
                            )
                            .clickable(enabled = !isLoading) { verifyOtp() },
                        contentAlignment = Alignment.Center
                    ) {
                        if (isLoading) {
                            CircularProgressIndicator(
                                color = Color.White,
                                strokeWidth = 2.5.dp,
                                modifier = Modifier.size(24.dp)
                            )
                        } else {
                            Text(
                                text = "Verify OTP",
                                color = Color.White,
                                fontSize = 16.sp,
                                fontWeight = FontWeight.SemiBold,
                                letterSpacing = 0.5.sp
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(20.dp))

                    // Resend OTP
                    Row(
                        horizontalArrangement = Arrangement.Center,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "Didn't receive the code? ",
                            fontSize = 14.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Text(
                            text = "Resend OTP",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.clickable(enabled = !isLoading) { resendOtp() }
                        )
                    }
                }
            }
        }
    }
}
