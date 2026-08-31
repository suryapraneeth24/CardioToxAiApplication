package com.simats.cardiotoxai.ui.screens

import androidx.compose.animation.core.*
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.simats.cardiotoxai.data.models.*
import com.simats.cardiotoxai.viewmodel.AnalysisViewModel
import com.simats.cardiotoxai.data.api.NetworkConfig
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.core.content.FileProvider
import androidx.core.net.toUri
import java.io.File
import androidx.compose.foundation.Canvas
import androidx.compose.material.icons.automirrored.filled.*
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ClinicalReportScreen(
    recordId: String,
    analysisViewModel: AnalysisViewModel,
    onNavigateBack: () -> Unit,
    onNavigateToDashboard: () -> Unit,
) {
    val state by analysisViewModel.state.collectAsState()
    val records by analysisViewModel.recordsList.collectAsState()
    val record = records.find { it.id == recordId } ?: state.savedRecord
    val report = record?.report ?: state.report
    val patient = record?.patient ?: analysisViewModel.currentPatient
    val input = record?.clinicalInput ?: state.clinicalInput

    if ((report == null) || (patient == null)) {
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                CircularProgressIndicator(color = MaterialTheme.colorScheme.primary)
                Spacer(Modifier.height(16.dp))
                Text("Loading report...", color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.height(24.dp))
                TextButton(onClick = onNavigateBack) { Text("Go Back") }
            }
        }
        return
    }

    val context = LocalContext.current

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text(
                            "Clinical Report",
                            fontWeight = FontWeight.W800,
                            color = Color(0xFF1E1B4B)
                        )
                        Text(
                            "Arsenic Cardiotoxicity Assessment",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Box(
                            Modifier
                                .size(36.dp)
                                .background(Color(0xFFF5F3FF), RoundedCornerShape(8.dp)),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                Icons.AutoMirrored.Filled.ArrowBackIos,
                                contentDescription = "Back",
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(16.dp)
                            )
                        }
                    }
                },
                actions = {
                    IconButton(onClick = onNavigateToDashboard) {
                        Icon(
                            Icons.Default.Home,
                            contentDescription = "Dashboard",
                            tint = MaterialTheme.colorScheme.primary
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.White)
            )
        },
        containerColor = Color(0xFFF8FAFC)
    ) { padding ->
        Column(
            Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState())
        ) {
            // ── Section 1: Report Header ─────────────────────────────────
            ReportHeaderCard(report = report, patient = patient)

            Spacer(Modifier.height(12.dp))

            // ── Section 2: Patient Info ──────────────────────────────────
            PatientInfoCard(patient = patient)

            Spacer(Modifier.height(12.dp))

            // ── Section 3: Uploaded Reports Checklist ────────────────────
            val uploadedFiles = record?.uploadedFiles ?: emptyMap()
            if (uploadedFiles.isNotEmpty()) {
                UploadedFilesCard(uploadedFiles = uploadedFiles)
                Spacer(Modifier.height(12.dp))
            }

            // ── Section 4: Extracted Clinical Parameters ─────────────────
            if (input != null) {
                ClinicalParametersCard(input = input)
                Spacer(Modifier.height(12.dp))
            }

            // ── Section 5: AI Risk Assessment ───────────────────────────
            OverallRiskCard(report = report)

            Spacer(Modifier.height(12.dp))

            // ── Section 6: Section-wise Risk Analysis ────────────────────
            SectionRiskCard(report = report)

            Spacer(Modifier.height(12.dp))

            // ── Section 7: AI Interpretation ────────────────────────────
            AiInterpretationCard(report = report)

            Spacer(Modifier.height(12.dp))

            // ── Section 8: Recommendations ──────────────────────────────
            RecommendationsCard(report = report)

            Spacer(Modifier.height(12.dp))

            // ── Section 9: Historical Risk Trend Chart ────────────────────
            val patientHistory = records.asSequence()
                .filter { it.patient.id == patient.id }
                .sortedBy { it.createdAt }
                .toList()
            if (patientHistory.size >= 2) {
                HistoricalRiskChartCard(
                    records = patientHistory,
                    currentRecordId = record?.id ?: recordId
                )
                Spacer(Modifier.height(12.dp))
            }

            // ── Section 10: AI Model Details ──────────────────────────────
            AiModelDetailsCard(report = report)

            Spacer(Modifier.height(12.dp))

            // ── Section 10: Disclaimer Footer ────────────────────────────
            DisclaimerCard()

            Spacer(Modifier.height(24.dp))

            // ── Action Buttons ───────────────────────────────────────────
            Row(
                Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                OutlinedButton(
                    onClick = onNavigateToDashboard,
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.primary)
                ) {
                    Icon(Icons.Default.Home, null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Dashboard")
                }
                Button(
                    onClick = {
                        val shareIntent = Intent(Intent.ACTION_SEND).apply {
                            type = "text/plain"
                            putExtra(Intent.EXTRA_SUBJECT, "Clinical CardioTox AI Report - ${patient.patientName}")
                            putExtra(Intent.EXTRA_TEXT, buildString {
                                appendLine("=== CardioTox AI Clinical Report ===")
                                appendLine("Patient Name: ${patient.patientName}")
                                appendLine("Patient ID/Code: ${patient.patientCode.ifEmpty { "N/A" }}")
                                appendLine("Age / Gender: ${patient.age} / ${patient.gender}")
                                appendLine("-----------------------------------")
                                appendLine("OVERALL RISK: ${report.overallRiskCategory.uppercase()} (${report.overallRiskScore}/100)")
                                appendLine("-----------------------------------")
                                appendLine("SECTION SCORES:")
                                appendLine("- Arsenic Exposure: ${report.sectionScores.arsenicExposure.riskLevel} (Score: ${report.sectionScores.arsenicExposure.score})")
                                appendLine("  Basis: ${report.sectionScores.arsenicExposure.basis}")
                                appendLine("- Cardiac Electrical (ECG): ${report.sectionScores.cardiacElectrical.riskLevel} (Score: ${report.sectionScores.cardiacElectrical.score})")
                                appendLine("  Basis: ${report.sectionScores.cardiacElectrical.basis}")
                                appendLine("- Cardiac Biomarkers: ${report.sectionScores.cardiacBiomarkers.riskLevel} (Score: ${report.sectionScores.cardiacBiomarkers.score})")
                                appendLine("  Basis: ${report.sectionScores.cardiacBiomarkers.basis}")
                                appendLine("- Structural Cardiac (Echo): ${report.sectionScores.structuralCardiac.riskLevel} (Score: ${report.sectionScores.structuralCardiac.score})")
                                appendLine("  Basis: ${report.sectionScores.structuralCardiac.basis}")
                                appendLine("-----------------------------------")
                                appendLine("RECOMMENDATIONS:")
                                appendLine(report.recommendation)
                                appendLine("-----------------------------------")
                                appendLine("Generated At: ${report.generatedAt}")
                                appendLine("Model Version: ${report.modelVersion}")
                            })
                        }
                        context.startActivity(Intent.createChooser(shareIntent, "Share Clinical Report"))
                    },
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary)
                ) {
                    Icon(Icons.Default.Share, null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Share Report")
                }
            }
            Spacer(Modifier.height(24.dp))
        }
    }
}

// ─── Sub-composables ──────────────────────────────────────────────────────────

@Composable
private fun ReportHeaderCard(report: ClinicalReport, patient: Patient) {
    Box(
        Modifier
            .fillMaxWidth()
            .background(
                Brush.horizontalGradient(listOf(Color(0xFF0048F8), Color(0xFF0058FF))),
            )
            .padding(20.dp)
    ) {
        Column {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier
                        .size(48.dp)
                        .background(Color.White.copy(alpha = 0.2f), CircleShape),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(Icons.Default.Favorite, null, tint = Color.White, modifier = Modifier.size(28.dp))
                }
                Spacer(Modifier.width(12.dp))
                Column {
                    Text("CardioTox AI", color = Color.White, fontWeight = FontWeight.W900, fontSize = 18.sp)
                    Text("Cardiotoxicity Risk Report", color = Color.White.copy(0.8f), fontSize = 12.sp)
                }
                Spacer(Modifier.weight(1f))
                Column(horizontalAlignment = Alignment.End) {
                    Text(report.modelVersion, color = Color.White.copy(0.9f), fontSize = 11.sp, fontWeight = FontWeight.W600)
                    Text("Model Version", color = Color.White.copy(0.7f), fontSize = 10.sp)
                }
            }
            Spacer(Modifier.height(16.dp))
            HorizontalDivider(color = Color.White.copy(0.3f))
            Spacer(Modifier.height(12.dp))
            Row {
                Column(Modifier.weight(1f)) {
                    Text("Report ID", color = Color.White.copy(0.7f), fontSize = 10.sp)
                    Text(report.patientId.take(8).uppercase(), color = Color.White, fontWeight = FontWeight.W600, fontSize = 13.sp)
                }
                Column(Modifier.weight(1f)) {
                    Text("Generated At", color = Color.White.copy(0.7f), fontSize = 10.sp)
                    val formatted = try {
                        Instant.parse(report.generatedAt)
                            .atZone(ZoneId.systemDefault())
                            .format(DateTimeFormatter.ofPattern("dd MMM yyyy HH:mm"))
                    } catch (_: Exception) { report.generatedAt.take(16) }
                    Text(formatted, color = Color.White, fontWeight = FontWeight.W600, fontSize = 13.sp)
                }
                Column(Modifier.weight(1f)) {
                    Text("Patient", color = Color.White.copy(0.7f), fontSize = 10.sp)
                    Text((patient.patientName ?: "").take(12), color = Color.White, fontWeight = FontWeight.W600, fontSize = 13.sp)
                }
            }
        }
    }
}

@Composable
private fun PatientInfoCard(patient: Patient) {
    ReportCard(title = "Patient Information", icon = Icons.Default.Person) {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row {
                InfoChip("${patient.age} yrs", Icons.Default.Cake)
                Spacer(Modifier.width(8.dp))
                InfoChip(patient.gender, Icons.Default.Person)
                Spacer(Modifier.width(8.dp))
                if (patient.occupation.isNotEmpty()) InfoChip(patient.occupation, Icons.Default.Work)
            }
            HorizontalDivider(color = Color(0xFFF3F4F6))
            Row(Modifier.fillMaxWidth()) {
                InfoRow("Smoking", patient.smokingStatus, Modifier.weight(1f))
                InfoRow("Alcohol", patient.alcoholStatus, Modifier.weight(1f))
            }
            Row(Modifier.fillMaxWidth()) {
                InfoRow("Diabetes", if (patient.diabetes) "Yes" else "No", Modifier.weight(1f))
                InfoRow("Hypertension", if (patient.hypertension) "Yes" else "No", Modifier.weight(1f))
            }
            if (patient.exposureDurationYears > 0) {
                Row {
                    Box(
                        Modifier
                            .background(Color(0xFFFEF3C7), RoundedCornerShape(8.dp))
                            .padding(horizontal = 10.dp, vertical = 6.dp)
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.Warning, null, tint = Color(0xFFF59E0B), modifier = Modifier.size(14.dp))
                            Spacer(Modifier.width(6.dp))
                            Text(
                                "Arsenic exposure: ${patient.exposureDurationYears.toInt()} years",
                                color = Color(0xFFB45309),
                                fontSize = 12.sp,
                                fontWeight = FontWeight.W600
                            )
                        }
                    }
                }
            }
            if (patient.symptoms.isNotEmpty()) {
                Text("Symptoms", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(patient.symptoms, style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}

@Composable
private fun UploadedFilesCard(uploadedFiles: Map<String, String>) {
    val context = LocalContext.current
    ReportCard(title = "Uploaded Reports", icon = Icons.Default.AttachFile) {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            uploadedFiles.entries.forEachIndexed { _, (type, name) ->
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { openDocument(context, name) }
                        .padding(vertical = 4.dp)
                ) {
                    Box(
                        Modifier
                            .size(32.dp)
                            .background(Color(0xFFD1FAE5), CircleShape),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(Icons.Default.CheckCircle, null, tint = Color(0xFF10B981), modifier = Modifier.size(18.dp))
                    }
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(type.replace("_", " "), fontSize = 13.sp, fontWeight = FontWeight.W600, color = Color(0xFF1E1B4B))
                        Text((name ?: "").take(40), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Icon(
                        Icons.AutoMirrored.Filled.OpenInNew,
                        contentDescription = "Open",
                        tint = Color(0xFF64748B),
                        modifier = Modifier.size(16.dp)
                    )
                }
            }
        }
    }
}

@Composable
private fun ClinicalParametersCard(input: ClinicalInput) {
    ReportCard(title = "Extracted Clinical Parameters", icon = Icons.Default.BarChart) {
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            ParameterHeaderRow()
            HorizontalDivider(color = Color(0xFFF3F4F6))
            ParameterRow("Heart Rate", input.heartRateBpm.toInt().toString(), "bpm", "60–100",
                normalizeStatus(input.heartRateBpm, 60f, 100f))
            ParameterRow("QTc Interval", input.qtcMs.toInt().toString(), "ms", "< 440",
                if (input.qtcMs < 440) "Normal" else if (input.qtcMs < 470) "Elevated" else "High")
            ParameterRow("Blood Arsenic", String.format(Locale.US, "%.1f", input.bloodArsenicUgL), "µg/L", "< 10",
                if (input.bloodArsenicUgL < 10) "Normal" else if (input.bloodArsenicUgL < 35) "Elevated" else "High")
            ParameterRow("Troponin I", String.format(Locale.US, "%.3f", input.troponinIngML), "ng/mL", "< 0.04",
                if (input.troponinIngML < 0.04f) "Normal" else if (input.troponinIngML < 0.10f) "Elevated" else "High")
            ParameterRow("CK-MB", "${input.ckMbUL.toInt()}", "U/L", "< 25",
                if (input.ckMbUL < 25) "Normal" else if (input.ckMbUL < 50) "Elevated" else "High")
            ParameterRow("LVEF", "${input.lvefPercent.toInt()}", "%", "55–70",
                if (input.lvefPercent >= 55) "Normal" else if (input.lvefPercent >= 45) "Elevated" else "High")
            ParameterRow("Exposure", String.format(Locale.US, "%.1f", input.exposureDurationYears), "years", "0",
                if (input.exposureDurationYears < 2) "Normal" else if (input.exposureDurationYears < 10) "Elevated" else "High")
        }
    }
}

private fun normalizeStatus(value: Float, min: Float, max: Float): String {
    return if (value in min..max) "Normal" else if (value < min * 0.85f || value > max * 1.15f) "High" else "Elevated"
}

@Composable
private fun ParameterHeaderRow() {
    Row(Modifier.fillMaxWidth()) {
        Text("Parameter", Modifier.weight(1.6f), fontSize = 11.sp, fontWeight = FontWeight.W700, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text("Value", Modifier.weight(0.8f), fontSize = 11.sp, fontWeight = FontWeight.W700, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text("Unit", Modifier.weight(0.7f), fontSize = 11.sp, fontWeight = FontWeight.W700, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text("Reference", Modifier.weight(1f), fontSize = 11.sp, fontWeight = FontWeight.W700, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text("Status", Modifier.weight(0.9f), fontSize = 11.sp, fontWeight = FontWeight.W700, color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = TextAlign.End)
    }
}

@Composable
private fun ParameterRow(label: String, value: String, unit: String, reference: String, status: String) {
    val statusColor = when (status) {
        "Normal" -> Color(0xFF10B981)
        "Elevated" -> Color(0xFFF59E0B)
        else -> Color(0xFFEF4444)
    }
    Row(
        Modifier
            .fillMaxWidth()
            .background(
                if (status != "Normal") statusColor.copy(0.04f) else Color.Transparent,
                RoundedCornerShape(6.dp)
            )
            .padding(vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(label, Modifier.weight(1.6f), fontSize = 12.sp, fontWeight = FontWeight.W500, color = Color(0xFF1E1B4B))
        Text(value, Modifier.weight(0.8f), fontSize = 12.sp, fontWeight = FontWeight.W700, color = Color(0xFF1E1B4B))
        Text(unit, Modifier.weight(0.7f), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(reference, Modifier.weight(1f), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Box(
            Modifier.weight(0.9f),
            contentAlignment = Alignment.CenterEnd
        ) {
            Box(
                Modifier
                    .background(statusColor.copy(0.15f), RoundedCornerShape(20.dp))
                    .padding(horizontal = 6.dp, vertical = 2.dp)
            ) {
                Text(status, fontSize = 10.sp, fontWeight = FontWeight.W700, color = statusColor)
            }
        }
    }
}

@Composable
private fun OverallRiskCard(report: ClinicalReport) {
    ReportCard(title = "Overall AI Risk Assessment", icon = Icons.Default.Psychology) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            // Circular gauge
            RiskGauge(score = report.overallRiskScore, category = report.overallRiskCategory)

            Spacer(Modifier.height(16.dp))

            // Risk category badge
            val (riskColor, riskBg) = riskColors(report.overallRiskCategory)
            Box(
                Modifier
                    .background(riskBg, RoundedCornerShape(20.dp))
                    .padding(horizontal = 20.dp, vertical = 8.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(8.dp).background(riskColor, CircleShape))
                    Spacer(Modifier.width(8.dp))
                    Text(report.overallRiskCategory, color = riskColor, fontWeight = FontWeight.W700, fontSize = 14.sp)
                    Text(" Risk", color = riskColor, fontWeight = FontWeight.W600, fontSize = 14.sp)
                }
            }

            Spacer(Modifier.height(16.dp))

            // Confidence bar
            Column(Modifier.fillMaxWidth()) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Model Confidence", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text("${(report.confidence * 100).toInt()}%", fontSize = 12.sp, fontWeight = FontWeight.W700, color = MaterialTheme.colorScheme.primary)
                }
                Spacer(Modifier.height(4.dp))
                LinearProgressIndicator(
                    progress = { report.confidence.toFloat() },
                    modifier = Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(4.dp)),
                    color = MaterialTheme.colorScheme.primary,
                    trackColor = Color(0xFFEAF2FF),
                    strokeCap = StrokeCap.Round
                )
            }
        }
    }
}

@Composable
private fun RiskGauge(score: Int, category: String) {
    val animatedScore by animateFloatAsState(
        targetValue = score / 100f,
        animationSpec = tween(1500, easing = EaseOut),
        label = "risk_score"
    )
    val (riskColor, _) = riskColors(category)

    Box(
        modifier = Modifier.size(160.dp),
        contentAlignment = Alignment.Center
    ) {
        Canvas(Modifier.fillMaxSize()) {
            val strokeWidth = 18.dp.toPx()
            val radius = (size.minDimension - strokeWidth) / 2
            val center = Offset(size.width / 2, size.height / 2)
            val startAngle = 150f
            val sweepAngle = 240f

            // Background arc
            drawArc(
                color = Color(0xFFEAF2FF),
                startAngle = startAngle,
                sweepAngle = sweepAngle,
                useCenter = false,
                topLeft = Offset(center.x - radius, center.y - radius),
                size = Size(radius * 2, radius * 2),
                style = Stroke(width = strokeWidth, cap = StrokeCap.Round)
            )
            // Filled arc
            drawArc(
                color = riskColor,
                startAngle = startAngle,
                sweepAngle = sweepAngle * animatedScore,
                useCenter = false,
                topLeft = Offset(center.x - radius, center.y - radius),
                size = Size(radius * 2, radius * 2),
                style = Stroke(width = strokeWidth, cap = StrokeCap.Round)
            )
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                text = "$score",
                fontSize = 40.sp,
                fontWeight = FontWeight.W900,
                color = riskColor
            )
            Text(
                text = "/ 100",
                fontSize = 14.sp,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                fontWeight = FontWeight.W500
            )
        }
    }
}

@Composable
private fun SectionRiskCard(report: ClinicalReport) {
    ReportCard(title = "Section-wise Risk Analysis", icon = Icons.Default.Analytics) {
        Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
            val sections = listOf(
                Triple("🧪 Arsenic Exposure", report.sectionScores.arsenicExposure, Icons.Default.Science),
                Triple("⚡ Cardiac Electrical (ECG)", report.sectionScores.cardiacElectrical, Icons.Default.ElectricBolt),
                Triple("💉 Cardiac Biomarkers", report.sectionScores.cardiacBiomarkers, Icons.Default.Bloodtype),
                Triple("❤️ Structural Cardiac (Echo)", report.sectionScores.structuralCardiac, Icons.Default.FavoriteBorder)
            )
            sections.forEach { (title, section, _) ->
                SectionScoreRow(title = title, section = section)
            }
        }
    }
}

@Composable
private fun SectionScoreRow(title: String, section: SectionScore) {
    val (riskColor, riskBg) = riskColors(section.riskLevel)
    val animatedProgress by animateFloatAsState(
        targetValue = section.score / 100f,
        animationSpec = tween(1200, easing = EaseOut),
        label = "section_score"
    )

    Column {
        Row(
            Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(title, fontSize = 13.sp, fontWeight = FontWeight.W600, color = Color(0xFF1E1B4B), modifier = Modifier.weight(1f))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("${section.score}", fontSize = 16.sp, fontWeight = FontWeight.W800, color = riskColor)
                Text("/100", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.width(8.dp))
                Box(
                    Modifier
                        .background(riskBg, RoundedCornerShape(20.dp))
                        .padding(horizontal = 8.dp, vertical = 2.dp)
                ) {
                    Text(section.riskLevel, fontSize = 10.sp, fontWeight = FontWeight.W700, color = riskColor)
                }
            }
        }
        Spacer(Modifier.height(6.dp))
        LinearProgressIndicator(
            progress = { animatedProgress },
            modifier = Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(4.dp)),
            color = riskColor,
            trackColor = riskBg,
            strokeCap = StrokeCap.Round
        )
        Spacer(Modifier.height(4.dp))
        Text(section.basis, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, lineHeight = 15.sp)
    }
}

@Composable
private fun AiInterpretationCard(report: ClinicalReport) {
    val (riskColor, riskBg) = riskColors(report.overallRiskCategory)
    ReportCard(title = "AI Interpretation", icon = Icons.Default.AutoAwesome) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            // Summary box
            Box(
                Modifier
                    .fillMaxWidth()
                    .background(riskBg, RoundedCornerShape(12.dp))
                    .border(1.dp, riskColor.copy(0.3f), RoundedCornerShape(12.dp))
                    .padding(14.dp)
            ) {
                Row(verticalAlignment = Alignment.Top) {
                    Icon(Icons.Default.Info, null, tint = riskColor, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(10.dp))
                    Text(
                        "This patient shows a ${report.overallRiskCategory} risk (${report.overallRiskScore}/100) " +
                        "of arsenic-induced cardiotoxicity based on ${report.modelVersion} analysis. " +
                        "Model confidence: ${(report.confidence * 100).toInt()}%.",
                        fontSize = 13.sp,
                        color = Color(0xFF1E1B4B),
                        lineHeight = 18.sp
                    )
                }
            }

            // Detailed interpretation
            val interpretation = generateInterpretation(report)
            Text(interpretation, fontSize = 13.sp, color = Color(0xFF374151), lineHeight = 20.sp)
        }
    }
}

private fun generateInterpretation(report: ClinicalReport): String {
    val sb = StringBuilder()
    val s = report.sectionScores

    if (s.arsenicExposure.score >= 60) {
        sb.append("Arsenic exposure analysis reveals significantly elevated levels consistent with toxic cardiotoxicity risk. ")
    } else {
        sb.append("Arsenic exposure is within manageable limits with ongoing monitoring advised. ")
    }

    if (s.cardiacElectrical.score >= 30) {
        sb.append("ECG parameters show electrical abnormalities that may predispose to arrhythmias. ")
    } else {
        sb.append("Cardiac electrical activity (ECG) is within acceptable parameters. ")
    }

    if (s.cardiacBiomarkers.score >= 30) {
        sb.append("Elevated cardiac biomarkers indicate possible myocardial stress or subclinical injury. ")
    } else {
        sb.append("Cardiac biomarkers are within normal limits, suggesting no acute myocardial damage. ")
    }

    if (s.structuralCardiac.score >= 30) {
        sb.append("Structural cardiac assessment reveals functional compromise warranting echocardiographic follow-up.")
    } else {
        sb.append("Echocardiographic assessment indicates preserved cardiac structure and function.")
    }
    return sb.toString()
}

@Composable
private fun RecommendationsCard(report: ClinicalReport) {
    ReportCard(title = "Clinical Recommendations", icon = Icons.Default.Task) {
        val recommendations = report.recommendation.split(";").map { it.trim() }.filter { it.isNotEmpty() }
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            recommendations.forEachIndexed { index, rec ->
                val priority = when {
                    index == 0 && report.overallRiskScore >= 60 -> "Urgent"
                    index <= 1 -> "High"
                    else -> "Routine"
                }
                val (prioColor, prioBg) = when (priority) {
                    "Urgent" -> Pair(Color(0xFFEF4444), Color(0xFFFEE2E2))
                    "High" -> Pair(Color(0xFFF59E0B), Color(0xFFFEF3C7))
                    else -> Pair(Color(0xFF10B981), Color(0xFFD1FAE5))
                }
                Row(
                    Modifier
                        .fillMaxWidth()
                        .background(prioBg, RoundedCornerShape(10.dp))
                        .padding(12.dp),
                    verticalAlignment = Alignment.Top
                ) {
                    Box(
                        Modifier
                            .background(prioColor, RoundedCornerShape(6.dp))
                            .padding(horizontal = 6.dp, vertical = 2.dp)
                    ) {
                        Text(priority, fontSize = 9.sp, fontWeight = FontWeight.W700, color = Color.White)
                    }
                    Spacer(Modifier.width(10.dp))
                    Text(rec, fontSize = 12.sp, color = Color(0xFF1E1B4B), lineHeight = 17.sp, modifier = Modifier.weight(1f))
                }
            }
        }
    }
}

@Composable
private fun AiModelDetailsCard(report: ClinicalReport) {
    ReportCard(title = "AI Prediction Details", icon = Icons.Default.Memory) {
        Row(Modifier.fillMaxWidth()) {
            ModelDetailItem("Model", report.modelVersion, Modifier.weight(1f))
            ModelDetailItem("Inference", "${report.inferenceTimeMs}ms", Modifier.weight(1f))
            ModelDetailItem("Confidence", "${(report.confidence * 100).toInt()}%", Modifier.weight(1f))
            ModelDetailItem("Score", "${report.overallRiskScore}/100", Modifier.weight(1f))
        }
    }
}

@Composable
private fun ModelDetailItem(label: String, value: String, modifier: Modifier) {
    Column(modifier.padding(4.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, fontSize = 15.sp, fontWeight = FontWeight.W800, color = MaterialTheme.colorScheme.primary)
        Text(label, fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = TextAlign.Center)
    }
}

@Composable
private fun DisclaimerCard() {
    Box(
        Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp)
            .background(Color(0xFFEAF2FF), RoundedCornerShape(12.dp))
            .border(1.dp, Color(0xFFD0E1FF), RoundedCornerShape(12.dp))
            .padding(14.dp)
    ) {
        Column {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.Info, null, tint = Color(0xFF0048F8), modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(8.dp))
                Text("Clinical Disclaimer", fontSize = 13.sp, fontWeight = FontWeight.W700, color = Color(0xFF1E1B4B))
            }
            Spacer(Modifier.height(8.dp))
            Text(
                "This AI-generated report is intended to assist qualified medical professionals and should NOT replace clinical judgment. " +
                "All findings must be correlated with full clinical history, physical examination, and additional investigations as deemed appropriate by the treating physician. " +
                "This system is not approved as a standalone diagnostic tool.",
                fontSize = 11.sp,
                color = Color(0xFF64748B),
                lineHeight = 16.sp
            )
        }
    }
}

// ─── Reusable components ─────────────────────────────────────────────────────

@Composable
private fun ReportCard(
    title: String,
    icon: ImageVector,
    content: @Composable ColumnScope.() -> Unit
) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp)
            .shadow(4.dp, RoundedCornerShape(16.dp)),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White)
    ) {
        Column(Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier
                        .size(32.dp)
                        .background(Color(0xFFF5F3FF), RoundedCornerShape(8.dp)),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(icon, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                }
                Spacer(Modifier.width(10.dp))
                Text(title, fontSize = 14.sp, fontWeight = FontWeight.W700, color = Color(0xFF1E1B4B))
            }
            Spacer(Modifier.height(14.dp))
            content()
        }
    }
}

@Composable
private fun InfoChip(text: String, icon: ImageVector) {
    Box(
        Modifier
            .background(Color(0xFFF5F3FF), RoundedCornerShape(20.dp))
            .padding(horizontal = 10.dp, vertical = 4.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(icon, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(12.dp))
            Spacer(Modifier.width(4.dp))
            Text(text, fontSize = 11.sp, fontWeight = FontWeight.W600, color = Color(0xFF1E1B4B))
        }
    }
}

@Composable
private fun InfoRow(label: String, value: String, modifier: Modifier = Modifier) {
    Column(modifier.padding(vertical = 2.dp)) {
        Text(label, fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, fontWeight = FontWeight.W500)
        Text(value, fontSize = 13.sp, fontWeight = FontWeight.W600, color = Color(0xFF1E1B4B))
    }
}

private fun riskColors(riskLevel: String): Pair<Color, Color> = when (riskLevel.lowercase()) {
    "low" -> Pair(Color(0xFF10B981), Color(0xFFD1FAE5))
    "moderate" -> Pair(Color(0xFFF59E0B), Color(0xFFFEF3C7))
    "moderate-high" -> Pair(Color(0xFFF97316), Color(0xFFFEDCB4))
    "high" -> Pair(Color(0xFFEF4444), Color(0xFFFEE2E2))
    "critical" -> Pair(Color(0xFF7F1D1D), Color(0xFFFEE2E2))
    else -> Pair(Color(0xFF0048F8), Color(0xFFEAF2FF))
}

// ─── Historical Risk Trend Bar Chart ─────────────────────────────────────────

@Composable
private fun HistoricalRiskChartCard(
    records: List<PatientRecord>,
    currentRecordId: String
) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            // Header
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(36.dp)
                        .background(Color(0xFFEAF2FF), RoundedCornerShape(8.dp)),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = Icons.Default.Timeline,
                        contentDescription = null,
                        tint = Color(0xFF0048F8),
                        modifier = Modifier.size(18.dp)
                    )
                }
                Column {
                    Text(
                        "Risk Score History",
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                        color = Color(0xFF1E1B4B)
                    )
                    Text(
                        "Trend across ${records.size} analysis sessions",
                        fontSize = 12.sp,
                        color = Color(0xFF6B7280)
                    )
                }
            }

            Spacer(Modifier.height(16.dp))

            // Bar chart
            val dateFormatter = DateTimeFormatter.ofPattern("dd MMM")
                .withZone(ZoneId.systemDefault())

            val barData = records.mapIndexed { i, rec ->
                val label = try {
                    dateFormatter.format(Instant.parse(rec.createdAt))
                } catch (_: Exception) { "Visit ${i+1}" }
                Triple(label, rec.overallRiskScore, rec.id == currentRecordId)
            }

            val maxScore = barData.maxOf { it.second }.coerceAtLeast(100)
            val chartHeight = 140.dp
            val currentBarColor = Color(0xFFEF4444)
            val lowColor = Color(0xFF10B981)
            val moderateColor = Color(0xFFF59E0B)
            val highColor = Color(0xFFEF4444)
            val criticalColor = Color(0xFF7F1D1D)

            fun scoreColor(score: Int) = when {
                score < 30  -> lowColor
                score < 60  -> moderateColor
                score < 80  -> highColor
                else        -> criticalColor
            }

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(chartHeight),
                horizontalArrangement = Arrangement.SpaceEvenly,
                verticalAlignment = Alignment.Bottom
            ) {
                barData.forEach { (_, score, isCurrent) ->
                    val barFraction = score.toFloat() / maxScore.toFloat()
                    val color = if (isCurrent) currentBarColor else scoreColor(score)

                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier.weight(1f)
                    ) {
                        // Score label on top of bar
                        Text(
                            text = "$score",
                            fontSize = 9.sp,
                            fontWeight = if (isCurrent) FontWeight.Bold else FontWeight.Normal,
                            color = color
                        )
                        Spacer(Modifier.height(2.dp))
                        // Bar
                        Box(
                            modifier = Modifier
                                .fillMaxWidth(0.7f)
                                .fillMaxHeight(barFraction.coerceAtLeast(0.03f))
                                .clip(RoundedCornerShape(topStart = 4.dp, topEnd = 4.dp))
                                .background(if (isCurrent) color else color.copy(alpha = 0.75f))
                        )
                    }
                }
            }

            // X-axis labels
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceEvenly
            ) {
                barData.forEach { (label, _, isCurrent) ->
                    Text(
                        text = label,
                        fontSize = 9.sp,
                        fontWeight = if (isCurrent) FontWeight.Bold else FontWeight.Normal,
                        color = if (isCurrent) Color(0xFFEF4444) else Color(0xFF9CA3AF),
                        textAlign = TextAlign.Center,
                        modifier = Modifier.weight(1f),
                        maxLines = 1
                    )
                }
            }

            Spacer(Modifier.height(8.dp))

            // Legend
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                listOf<Pair<Color, String>>(
                    Pair(Color(0xFF10B981), "Low (<30)"),
                    Pair(Color(0xFFF59E0B), "Moderate (30-59)"),
                    Pair(Color(0xFFEF4444), "High (60-79)"),
                    Pair(Color(0xFF7F1D1D), "Critical (\u226580)")
                ).forEach { (color, label) ->
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(8.dp)
                                .background(color, CircleShape)
                        )
                        Text(label, fontSize = 8.sp, color = Color(0xFF6B7280), maxLines = 1)
                    }
                }
            }

            // Current visit note
            Spacer(Modifier.height(6.dp))
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(8.dp)
                        .background(Color(0xFFEF4444), CircleShape)
                )
                Text(
                    "Red bar = current visit",
                    fontSize = 10.sp,
                    color = Color(0xFF6B7280)
                )
            }
        }
    }
}

// Convenience extension for PatientRecord
private val PatientRecord.overallRiskScore: Int
    get() = report.overallRiskScore

private fun openDocument(context: Context, fileName: String) {
    try {
        if (fileName.startsWith("http://") || fileName.startsWith("https://")) {
            val intent = Intent(Intent.ACTION_VIEW, fileName.toUri())
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(intent)
            return
        }

        val actualFileName = if (fileName.startsWith("local:")) {
            fileName.substring(6)
        } else {
            fileName
        }

        val file = File(context.filesDir, "patient_documents/$actualFileName")
        if (!file.exists()) {
            // If it's a relative path from server, try opening as URL
            if (!fileName.startsWith("local:") && (fileName.contains("/") || fileName.contains("."))) {
                val fullUrl = if (fileName.startsWith("/")) {
                    NetworkConfig.BASE_URL.removeSuffix("/") + fileName
                } else {
                    NetworkConfig.BASE_URL + fileName
                }
                val intent = Intent(Intent.ACTION_VIEW, fullUrl.toUri())
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(intent)
            } else {
                Toast.makeText(context, "File not found locally.", Toast.LENGTH_SHORT).show()
            }
            return
        }
        val authority = "${context.packageName}.fileprovider"
        val uri = FileProvider.getUriForFile(context, authority, file)

        val mime = context.contentResolver.getType(uri) ?: when {
            file.name.endsWith(".pdf", ignoreCase = true) -> "application/pdf"
            file.name.endsWith(".jpg", ignoreCase = true) || file.name.endsWith(".jpeg", ignoreCase = true) -> "image/jpeg"
            file.name.endsWith(".png", ignoreCase = true) -> "image/png"
            else -> "*/*"
        }

        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, mime)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
    } catch (e: Exception) {
        Toast.makeText(context, "Cannot open file: ${e.message}", Toast.LENGTH_SHORT).show()
    }
}
