package com.simats.cardiotoxai.ui.screens

import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.simats.cardiotoxai.ui.theme.*
import com.simats.cardiotoxai.viewmodel.AnalysisViewModel
import kotlinx.coroutines.delay

// ─── Step model ──────────────────────────────────────────────────────────────

private data class OcrStep(
    val label: String,
    val description: String,
    val icon: ImageVector
)

private val ocrSteps = listOf(
    OcrStep("Reading Files", "Loading and parsing uploaded documents", Icons.Filled.FolderOpen),
    OcrStep("Running OCR", "Extracting text from images and PDFs", Icons.Filled.DocumentScanner),
    OcrStep("Extracting Values", "Identifying clinical measurements", Icons.Filled.ManageSearch),
    OcrStep("Done", "All values extracted successfully", Icons.Filled.TaskAlt)
)

// ─── Screen ──────────────────────────────────────────────────────────────────

@Composable
fun OcrProcessingScreen(
    patientId: String,
    analysisViewModel: AnalysisViewModel,
    onNavigateToVerification: (String) -> Unit
) {
    val state by analysisViewModel.state.collectAsState()
    val ocrProgress = state.ocrProgress
    val isProcessing = state.isOcrProcessing

    // Track whether we've already launched OCR
    var ocrLaunched by remember { mutableStateOf(false) }

    // Launch OCR once
    LaunchedEffect(Unit) {
        if (!ocrLaunched) {
            ocrLaunched = true
            analysisViewModel.runOcrOnUploadedFiles()
        }
    }

    // Navigate when done
    LaunchedEffect(isProcessing, ocrProgress) {
        if (!isProcessing && ocrProgress >= 1f && ocrLaunched) {
            delay(800) // brief pause to show completion
            onNavigateToVerification(patientId)
        }
    }

    // Current active step index derived from progress
    val activeStepIndex = when {
        ocrProgress < 0.25f -> 0
        ocrProgress < 0.55f -> 1
        ocrProgress < 0.85f -> 2
        else -> 3
    }

    // Spinning animation for the main progress ring
    val infiniteTransition = rememberInfiniteTransition(label = "spinner")
    val spinAngle by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(1200, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "spinAngle"
    )

    // Pulse animation for the center icon
    val pulseScale by infiniteTransition.animateFloat(
        initialValue = 0.92f,
        targetValue = 1.08f,
        animationSpec = infiniteRepeatable(
            animation = tween(800, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "pulseScale"
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Background),
        contentAlignment = Alignment.Center
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(24.dp)
        ) {
            Spacer(modifier = Modifier.height(16.dp))

            // ── Title ──────────────────────────────────────────────────────
            Text(
                text = if (isProcessing) "Processing Reports" else "Processing Complete",
                fontWeight = FontWeight.Bold,
                fontSize = 22.sp,
                color = TextPrimary
            )
            Text(
                text = if (isProcessing)
                    "Please wait while we extract clinical values from your files"
                else
                    "Clinical values have been successfully extracted",
                fontSize = 14.sp,
                color = TextSecondary,
                textAlign = TextAlign.Center,
                lineHeight = 20.sp
            )

            Spacer(modifier = Modifier.height(8.dp))

            // ── Main circular progress ring ────────────────────────────────
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier.size(180.dp)
            ) {
                // Outer spinning arc (only while processing)
                if (isProcessing) {
                    CircularProgressIndicator(
                        modifier = Modifier
                            .size(180.dp)
                            .rotate(spinAngle),
                        color = PrimaryLight.copy(alpha = 0.3f),
                        strokeWidth = 6.dp,
                        strokeCap = StrokeCap.Round
                    )
                }

                // Main progress circle
                CircularProgressIndicator(
                    progress = { ocrProgress },
                    modifier = Modifier.size(160.dp),
                    color = Primary,
                    trackColor = CardBorder,
                    strokeWidth = 10.dp,
                    strokeCap = StrokeCap.Round
                )

                // Center content
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center
                ) {
                    if (!isProcessing && ocrProgress >= 1f) {
                        Icon(
                            imageVector = Icons.Filled.CheckCircle,
                            contentDescription = "Done",
                            tint = Color(0xFF10B981),
                            modifier = Modifier.size(48.dp)
                        )
                    } else {
                        Icon(
                            imageVector = Icons.Filled.DocumentScanner,
                            contentDescription = "Processing",
                            tint = Primary,
                            modifier = Modifier.size(40.dp)
                        )
                    }
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "${(ocrProgress * 100).toInt()}%",
                        fontWeight = FontWeight.Bold,
                        fontSize = 20.sp,
                        color = if (!isProcessing && ocrProgress >= 1f) Color(0xFF10B981) else Primary
                    )
                }
            }

            // ── Linear progress bar ────────────────────────────────────────
            Column(
                modifier = Modifier.fillMaxWidth(),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        text = state.ocrStatus.ifEmpty { "Initializing…" },
                        fontSize = 12.sp,
                        color = TextSecondary
                    )
                    Text(
                        text = "${(ocrProgress * 100).toInt()}%",
                        fontSize = 12.sp,
                        color = Primary,
                        fontWeight = FontWeight.Medium
                    )
                }
                LinearProgressIndicator(
                    progress = { ocrProgress },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(6.dp)
                        .clip(RoundedCornerShape(3.dp)),
                    color = Primary,
                    trackColor = CardBorder,
                    strokeCap = StrokeCap.Round
                )
            }

            Spacer(modifier = Modifier.height(4.dp))

            // ── Step list ──────────────────────────────────────────────────
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = Color.White),
                elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(0.dp)
                ) {
                    ocrSteps.forEachIndexed { index, step ->
                        OcrStepRow(
                            step = step,
                            stepIndex = index,
                            activeIndex = activeStepIndex,
                            isLastStep = index == ocrSteps.lastIndex
                        )
                    }
                }
            }

            // ── Error display ──────────────────────────────────────────────
            state.error?.let { errorMessage ->
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp),
                    colors = CardDefaults.cardColors(containerColor = Color(0xFFFEE2E2))
                ) {
                    Row(
                        modifier = Modifier.padding(12.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = Icons.Filled.ErrorOutline,
                            contentDescription = null,
                            tint = Color(0xFFEF4444),
                            modifier = Modifier.size(20.dp)
                        )
                        Text(
                            text = errorMessage,
                            fontSize = 13.sp,
                            color = Color(0xFFEF4444)
                        )
                    }
                }
            }

            // ── Success CTA ────────────────────────────────────────────────
            if (!isProcessing && ocrProgress >= 1f) {
                Button(
                    onClick = { onNavigateToVerification(patientId) },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(52.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = Primary)
                ) {
                    Icon(
                        imageVector = Icons.Filled.FactCheck,
                        contentDescription = null,
                        modifier = Modifier.size(20.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "Review Extracted Values",
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 15.sp
                    )
                }
            }

            Spacer(modifier = Modifier.height(16.dp))
        }
    }
}

// ─── OCR Step Row ─────────────────────────────────────────────────────────────

@Composable
private fun OcrStepRow(
    step: OcrStep,
    stepIndex: Int,
    activeIndex: Int,
    isLastStep: Boolean
) {
    val isDone = stepIndex < activeIndex || (stepIndex == activeIndex && activeIndex == ocrSteps.lastIndex)
    val isActive = stepIndex == activeIndex && activeIndex < ocrSteps.lastIndex
    val isPending = stepIndex > activeIndex

    val iconTint = when {
        isDone -> Color(0xFF10B981)
        isActive -> Primary
        else -> TextMuted
    }
    val labelColor = when {
        isPending -> TextMuted
        else -> TextPrimary
    }

    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalAlignment = Alignment.Top
    ) {
        // Left column: step indicator + connector line
        Column(
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Box(
                modifier = Modifier
                    .size(36.dp)
                    .clip(CircleShape)
                    .background(
                        when {
                            isDone -> Color(0xFFD1FAE5)
                            isActive -> PrimaryContainer
                            else -> Color(0xFFF1F5F9)
                        }
                    ),
                contentAlignment = Alignment.Center
            ) {
                if (isActive) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(20.dp),
                        color = Primary,
                        strokeWidth = 2.dp
                    )
                } else {
                    Icon(
                        imageVector = when {
                            isDone -> Icons.Filled.CheckCircle
                            else -> step.icon
                        },
                        contentDescription = null,
                        tint = iconTint,
                        modifier = Modifier.size(18.dp)
                    )
                }
            }

            // Connector line
            if (!isLastStep) {
                Box(
                    modifier = Modifier
                        .width(2.dp)
                        .height(24.dp)
                        .background(
                            if (isDone) Color(0xFF10B981).copy(alpha = 0.4f)
                            else CardBorder
                        )
                )
            }
        }

        // Right column: label + description
        Column(
            modifier = Modifier
                .weight(1f)
                .padding(top = 6.dp, bottom = if (!isLastStep) 24.dp else 6.dp)
        ) {
            Text(
                text = step.label,
                fontWeight = if (isActive) FontWeight.SemiBold else FontWeight.Medium,
                fontSize = 14.sp,
                color = labelColor
            )
            Text(
                text = step.description,
                fontSize = 12.sp,
                color = TextMuted,
                lineHeight = 16.sp
            )
        }

        // Right: status chip
        if (isDone) {
            Surface(
                shape = RoundedCornerShape(6.dp),
                color = Color(0xFFD1FAE5),
                modifier = Modifier.padding(top = 6.dp)
            ) {
                Text(
                    text = "Done",
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Medium,
                    color = Color(0xFF10B981),
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                )
            }
        } else if (isActive) {
            Surface(
                shape = RoundedCornerShape(6.dp),
                color = PrimaryContainer,
                modifier = Modifier.padding(top = 6.dp)
            ) {
                Text(
                    text = "Active",
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Medium,
                    color = Primary,
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                )
            }
        }
    }
}
