package com.simats.cardiotoxai.ui.screens

import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.foundation.Image
import androidx.compose.ui.res.painterResource
import com.simats.cardiotoxai.data.models.DoctorSession
import com.simats.cardiotoxai.viewmodel.AnalysisViewModel
import kotlinx.coroutines.delay

@Composable
fun AiPredictionScreen(
    patientId: String,
    session: DoctorSession?,
    analysisViewModel: AnalysisViewModel,
    onNavigateToReport: (String) -> Unit
) {
    val state by analysisViewModel.state.collectAsState()
    var currentStep by remember { mutableStateOf(0) }
    val steps = listOf(
        "Preparing clinical features...",
        "Running TFLite model...",
        "Computing section scores...",
        "Generating report...",
        "Saving to database..."
    )

    // Logo bump/pulse animation
    val infiniteTransition = rememberInfiniteTransition(label = "pulse")
    val pulseScale by infiniteTransition.animateFloat(
        initialValue = 1.0f,
        targetValue = 1.15f,
        animationSpec = infiniteRepeatable(
            animation = tween(800, easing = EaseInOut),
            repeatMode = RepeatMode.Reverse
        ),
        label = "logo_pulse"
    )

    // Progress bar value
    val progress by animateFloatAsState(
        targetValue = (currentStep.toFloat() / steps.size),
        animationSpec = tween(500, easing = FastOutSlowInEasing),
        label = "progress"
    )

    LaunchedEffect(Unit) {
        analysisViewModel.runAiPrediction(patientId, session?.id ?: "", state.extractedValues)
        // Animate processing steps
        for (i in 0 until steps.size) {
            currentStep = i
            delay(800)
        }
        currentStep = steps.size
    }

    LaunchedEffect(state.savedRecord) {
        state.savedRecord?.let { record ->
            // Auto navigate once completed and saved
            delay(1000)
            onNavigateToReport(record.id)
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(
                        Color(0xFF003FD8), // slightly darker blue
                        Color(0xFF0048F8), // primary brand blue
                        Color(0xFF0058FF)  // hover/active blue
                    )
                )
            ),
        contentAlignment = Alignment.Center
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(32.dp)
                .verticalScroll(rememberScrollState()),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(24.dp)
        ) {
            // Animated scanner logo
            Box(
                modifier = Modifier
                    .size(120.dp)
                    .background(Color.White, CircleShape)
                    .clip(CircleShape)
                    .scale(pulseScale),
                contentAlignment = Alignment.Center
            ) {
                Image(
                    painter = painterResource(id = com.simats.cardiotoxai.R.drawable.logo),
                    contentDescription = "Scanning Logo",
                    modifier = Modifier.size(72.dp)
                )
                Icon(
                    imageVector = Icons.Default.AutoAwesome,
                    contentDescription = "Sparkles",
                    tint = Color(0xFFFCD34D),
                    modifier = Modifier
                        .size(24.dp)
                        .align(Alignment.TopEnd)
                        .padding(top = 16.dp, end = 16.dp)
                )
            }

            Text(
                "Running AI Analysis",
                fontSize = 24.sp,
                fontWeight = FontWeight.Bold,
                color = Color.White,
                textAlign = TextAlign.Center
            )

            Text(
                "Analyzing cardiac toxicity risk using arsenic cardiotoxicity model",
                fontSize = 14.sp,
                color = Color.White.copy(alpha = 0.7f),
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(horizontal = 16.dp)
            )

            // Card container for steps
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = Color.White.copy(alpha = 0.95f))
            ) {
                Column(
                    modifier = Modifier.padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    LinearProgressIndicator(
                        progress = { progress },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(8.dp)
                            .clip(RoundedCornerShape(4.dp)),
                        color = Color(0xFF0048F8),
                        trackColor = Color(0xFFEAF2FF)
                    )

                    steps.forEachIndexed { index, step ->
                        val isDone = index < currentStep
                        val isActive = index == currentStep
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            if (isDone) {
                                Icon(
                                    imageVector = Icons.Default.CheckCircle,
                                    contentDescription = "Completed",
                                    tint = Color(0xFF10B981),
                                    modifier = Modifier.size(20.dp)
                                )
                            } else if (isActive) {
                                CircularProgressIndicator(
                                    color = Color(0xFF0048F8),
                                    modifier = Modifier.size(20.dp),
                                    strokeWidth = 2.dp
                                )
                            } else {
                                Box(
                                    modifier = Modifier
                                        .size(20.dp)
                                        .background(Color(0xFFE2E8F0), CircleShape)
                                )
                            }
                            Spacer(modifier = Modifier.width(12.dp))
                            Text(
                                text = step,
                                fontSize = 14.sp,
                                fontWeight = if (isActive) FontWeight.Bold else FontWeight.Normal,
                                color = if (isActive || isDone) Color(0xFF1E1B4B) else Color(0xFF94A3B8)
                            )
                        }
                    }
                }
            }

            if (state.error != null) {
                Text(
                    text = state.error!!,
                    color = Color(0xFFFECACA),
                    fontSize = 14.sp,
                    textAlign = TextAlign.Center,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(top = 16.dp)
                )
                Button(
                    onClick = { analysisViewModel.runAiPrediction(patientId, session?.id ?: "", state.extractedValues) },
                    colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = Color(0xFF0048F8)),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Text("Retry Prediction")
                }
            }
        }
    }
}
