package com.simats.cardiotoxai.ui.screens

import androidx.compose.animation.animateContentSize
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.simats.cardiotoxai.data.models.DoctorSession
import com.simats.cardiotoxai.data.models.Patient
import com.simats.cardiotoxai.data.models.PatientRecord
import com.simats.cardiotoxai.viewmodel.AnalysisViewModel
import java.time.LocalDate
import java.time.format.DateTimeFormatter

// ─── Colour tokens ───────────────────────────────────────────────────────────

private val Purple700  = Color(0xFF0048F8) // Brand Blue Primary
private val Purple800  = Color(0xFF003FD8) // Brand Blue Dark
private val Purple900  = Color(0xFF003FD8) // Brand Blue Dark
private val Purple100  = Color(0xFFEAF2FF) // Brand Blue Light
private val Purple200  = Color(0xFFD0E1FF) // Brand Blue Medium
private val Indigo600  = Color(0xFF0058FF) // Brand Blue Hover
private val GradientHeader = Brush.verticalGradient(listOf(Purple900, Purple700, Indigo600))

private val RiskLow      = Color(0xFF16A34A)
private val RiskModerate = Color(0xFFCA8A04)
private val RiskHigh     = Color(0xFFDC2626)
private val RiskCritical = Color(0xFF7F1D1D)

// ─── Main composable ─────────────────────────────────────────────────────────

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DashboardScreen(
    session: DoctorSession?,
    analysisViewModel: AnalysisViewModel,
    onNavigateToPatientList: () -> Unit,
    onNavigateToRegisterPatient: () -> Unit,
    onNavigateToAnalyze: () -> Unit,
    onNavigateToHistory: (String) -> Unit,
    onNavigateToReport: (String) -> Unit,
    onNavigateToSettings: () -> Unit,
    onLogout: () -> Unit
) {
    val patients  by analysisViewModel.patientListState.collectAsState()
    val records   by analysisViewModel.recordsList.collectAsState()
    val isLoading by analysisViewModel.patientListLoading.collectAsState()

    // Load data whenever session changes
    LaunchedEffect(session?.id) {
        session?.id?.let { doctorId ->
            analysisViewModel.loadPatients(doctorId)
            analysisViewModel.loadRecords(doctorId)
        }
    }

    // Derived stats
    val totalPatients  = patients.size
    val todayStr       = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd"))
    val todayAnalyses  = records.count { it.createdAt.startsWith(todayStr) }
    val highRiskCases  = records.count {
        it.report?.overallRiskCategory?.equals("High", ignoreCase = true) == true ||
        it.report?.overallRiskCategory?.equals("Critical", ignoreCase = true) == true
    }
    val pendingReports = patients.count { it.reportCount == 0 }
    val recentPatients = patients.sortedByDescending { it.lastVisit ?: it.createdAt }.take(5)
    val recentAnalyses = records.sortedByDescending { it.createdAt }.take(5)

    var showLogoutDialog by remember { mutableStateOf(false) }

    // ── Logout confirmation ──────────────────────────────────────────────────
    if (showLogoutDialog) {
        AlertDialog(
            onDismissRequest = { showLogoutDialog = false },
            title = { Text("Logout") },
            text  = { Text("Are you sure you want to logout?") },
            confirmButton = {
                TextButton(onClick = { showLogoutDialog = false; onLogout() }) {
                    Text("Logout", color = MaterialTheme.colorScheme.error)
                }
            },
            dismissButton = {
                TextButton(onClick = { showLogoutDialog = false }) { Text("Cancel") }
            }
        )
    }

    // Note: Scaffold removed from here — outer NavGraph Scaffold handles bottom padding
    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFFEAF2FF)),
        verticalArrangement = Arrangement.spacedBy(0.dp)
    ) {

        // ── Gradient Header ──────────────────────────────────────────────────
        item {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(GradientHeader)
                    .padding(top = 48.dp, bottom = 28.dp, start = 20.dp, end = 20.dp)
            ) {
                Column {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        // Logo + title
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                modifier = Modifier
                                    .size(44.dp)
                                    .clip(CircleShape)
                                    .background(Color.White.copy(alpha = 0.2f)),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(
                                    imageVector = Icons.Filled.Favorite,
                                    contentDescription = null,
                                    tint   = Color.White,
                                    modifier = Modifier.size(24.dp)
                                )
                            }
                            Spacer(Modifier.width(12.dp))
                            Column {
                                Text(
                                    "CardioTox AI",
                                    color      = Color.White,
                                    fontWeight = FontWeight.Bold,
                                    fontSize   = 20.sp
                                )
                                Text(
                                    "Clinical Intelligence Platform",
                                    color    = Color.White.copy(alpha = 0.75f),
                                    fontSize = 11.sp
                                )
                            }
                        }

                        // Logout button
                        IconButton(
                            onClick = { showLogoutDialog = true },
                            modifier = Modifier
                                .clip(CircleShape)
                                .background(Color.White.copy(alpha = 0.15f))
                        ) {
                            Icon(
                                Icons.Filled.Logout,
                                contentDescription = "Logout",
                                tint = Color.White
                            )
                        }
                    }

                    Spacer(Modifier.height(20.dp))

                    // Doctor greeting
                    Text(
                        text       = "Welcome back,",
                        color      = Color.White.copy(alpha = 0.8f),
                        fontSize   = 14.sp
                    )
                    Text(
                        text       = "Dr. ${session?.name ?: "Doctor"}",
                        color      = Color.White,
                        fontWeight = FontWeight.Bold,
                        fontSize   = 26.sp
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text       = "Today: ${LocalDate.now().format(DateTimeFormatter.ofPattern("MMMM d, yyyy"))}",
                        color      = Color.White.copy(alpha = 0.7f),
                        fontSize   = 12.sp
                    )
                }
            }
        }

        // ── Stat Cards 2×2 ───────────────────────────────────────────────────
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp)
                    .offset(y = (-20).dp)
            ) {
                Row(
                    modifier            = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    StatCard(
                        modifier = Modifier.weight(1f),
                        label    = "Total Patients",
                        value    = totalPatients.toString(),
                        icon     = Icons.Outlined.People,
                        tint     = Purple700,
                        bg       = Purple100
                    )
                    StatCard(
                        modifier = Modifier.weight(1f),
                        label    = "Today's Analyses",
                        value    = todayAnalyses.toString(),
                        icon     = Icons.Outlined.Analytics,
                        tint     = Color(0xFF0284C7),
                        bg       = Color(0xFFE0F2FE)
                    )
                }
                Spacer(Modifier.height(12.dp))
                Row(
                    modifier            = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    StatCard(
                        modifier = Modifier.weight(1f),
                        label    = "High Risk Cases",
                        value    = highRiskCases.toString(),
                        icon     = Icons.Outlined.Warning,
                        tint     = Color(0xFFDC2626),
                        bg       = Color(0xFFFEE2E2)
                    )
                    StatCard(
                        modifier = Modifier.weight(1f),
                        label    = "Pending Reports",
                        value    = pendingReports.toString(),
                        icon     = Icons.Outlined.PendingActions,
                        tint     = Color(0xFFCA8A04),
                        bg       = Color(0xFFFEF9C3)
                    )
                }
            }
        }

        // ── Quick Actions (3 buttons: New Patient, Analyze, History) ─────────
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp)
                    .offset(y = (-8).dp)
            ) {
                SectionTitle("Quick Actions")
                Spacer(Modifier.height(10.dp))
                Card(
                    shape  = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    elevation = CardDefaults.cardElevation(defaultElevation = 3.dp)
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 16.dp),
                        horizontalArrangement = Arrangement.SpaceEvenly
                    ) {
                        QuickActionButton(
                            label   = "New Patient",
                            icon    = Icons.Filled.PersonAdd,
                            tint    = Purple700,
                            onClick = onNavigateToRegisterPatient
                        )
                        QuickActionButton(
                            label   = "Analyze",
                            icon    = Icons.Filled.Biotech,
                            tint    = Color(0xFF0284C7),
                            onClick = onNavigateToAnalyze
                        )
                        QuickActionButton(
                            label   = "History",
                            icon    = Icons.Filled.History,
                            tint    = Color(0xFF16A34A),
                            onClick = { onNavigateToHistory(session?.id ?: "") }
                        )
                    }
                }
            }
        }

        // ── Recent Analyses header ────────────────────────────────────────────
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                SectionTitle("Recent Analyses")
                TextButton(onClick = { onNavigateToHistory(session?.id ?: "") }) {
                    Text("View All", color = Purple700, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                }
            }
        }

        if (isLoading) {
            item {
                Box(Modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = Purple700)
                }
            }
        } else if (recentAnalyses.isEmpty()) {
            item {
                Box(
                    Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 8.dp)
                ) {
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        shape  = RoundedCornerShape(12.dp),
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
                    ) {
                        Box(
                            Modifier.fillMaxWidth().padding(24.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                "No analyses yet",
                                color = Color(0xFF9CA3AF),
                                fontSize = 14.sp
                            )
                        }
                    }
                }
            }
        } else {
            items(recentAnalyses, key = { it.id }) { record ->
                RecentAnalysisCard(
                    record = record,
                    onClick = { onNavigateToReport(record.id) },
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp)
                )
            }
        }

        // ── Recent Patients header ────────────────────────────────────────────
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                SectionTitle("Recent Patients")
                TextButton(onClick = onNavigateToPatientList) {
                    Text("View All", color = Purple700, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                }
            }
        }

        // ── Loading / Empty ───────────────────────────────────────────────────
        if (!isLoading) {
            if (recentPatients.isEmpty()) {
                item { EmptyPatientsPlaceholder(onNavigateToRegisterPatient) }
            } else {
                // ── Patient cards ─────────────────────────────────────────────
                items(recentPatients, key = { it.id }) { patient ->
                    val lastRecord = records.filter { it.patient.id == patient.id }
                        .maxByOrNull { it.createdAt }
                    DashboardPatientCard(
                        patient    = patient,
                        lastRecord = lastRecord,
                        onClick    = { onNavigateToHistory(patient.id) },
                        modifier   = Modifier.padding(horizontal = 16.dp, vertical = 5.dp)
                    )
                }
            }
        }

        // Bottom spacing
        item { Spacer(Modifier.height(24.dp)) }
    }
}

// ─── Recent Analysis Card ─────────────────────────────────────────────────────

@Composable
private fun RecentAnalysisCard(
    record: PatientRecord,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val riskCategory = record.report?.overallRiskCategory ?: "Low"
    val (riskColor, riskBg) = when (riskCategory.lowercase()) {
        "low"      -> RiskLow      to Color(0xFFDCFCE7)
        "moderate" -> RiskModerate to Color(0xFFFEF9C3)
        "high"     -> RiskHigh     to Color(0xFFFEE2E2)
        "critical" -> RiskCritical to Color(0xFFFEE2E2)
        else       -> Color(0xFF6B7280) to Color(0xFFF3F4F6)
    }

    val dateFormatted = try {
        record.createdAt.take(10)
    } catch (e: Exception) { record.createdAt }

    Card(
        modifier  = modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
        shape     = RoundedCornerShape(12.dp),
        colors    = CardDefaults.cardColors(containerColor = Color.White),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
    ) {
        Row(
            modifier = Modifier.padding(12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(riskBg),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    Icons.Filled.Analytics,
                    contentDescription = null,
                    tint = riskColor,
                    modifier = Modifier.size(20.dp)
                )
            }
            Spacer(Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = record.patient.patientName,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 14.sp,
                    color = Color(0xFF111827),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = dateFormatted,
                    fontSize = 11.sp,
                    color = Color(0xFF9CA3AF)
                )
            }
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(20.dp))
                    .background(riskBg)
                    .padding(horizontal = 10.dp, vertical = 4.dp)
            ) {
                Text(
                    text = riskCategory.ifEmpty { "—" },
                    color = riskColor,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold
                )
            }
        }
    }
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

@Composable
private fun StatCard(
    modifier: Modifier = Modifier,
    label: String,
    value: String,
    icon: ImageVector,
    tint: Color,
    bg: Color
) {
    Card(
        modifier  = modifier,
        shape     = RoundedCornerShape(16.dp),
        colors    = CardDefaults.cardColors(containerColor = Color.White),
        elevation = CardDefaults.cardElevation(defaultElevation = 4.dp)
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(bg),
                contentAlignment = Alignment.Center
            ) {
                Icon(icon, contentDescription = null, tint = tint, modifier = Modifier.size(22.dp))
            }
            Text(value, fontWeight = FontWeight.Bold, fontSize = 28.sp, color = Color(0xFF1E1B4B))
            Text(label, fontSize = 11.sp, color = Color(0xFF6B7280), lineHeight = 14.sp)
        }
    }
}

// ─── Quick Action Button ──────────────────────────────────────────────────────

@Composable
private fun QuickActionButton(
    label: String,
    icon: ImageVector,
    tint: Color,
    onClick: () -> Unit
) {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier.clickable(onClick = onClick).padding(8.dp)
    ) {
        Box(
            modifier = Modifier
                .size(52.dp)
                .clip(CircleShape)
                .background(tint.copy(alpha = 0.12f)),
            contentAlignment = Alignment.Center
        ) {
            Icon(icon, contentDescription = label, tint = tint, modifier = Modifier.size(26.dp))
        }
        Spacer(Modifier.height(6.dp))
        Text(label, fontSize = 11.sp, fontWeight = FontWeight.Medium, color = Color(0xFF374151))
    }
}

// ─── Section Title ────────────────────────────────────────────────────────────

@Composable
private fun SectionTitle(text: String) {
    Text(
        text       = text,
        fontWeight = FontWeight.Bold,
        fontSize   = 17.sp,
        color      = Color(0xFF1E1B4B)
    )
}

// ─── Patient Card (Dashboard) ─────────────────────────────────────────────────

@Composable
private fun DashboardPatientCard(
    patient: Patient,
    lastRecord: PatientRecord?,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val riskCategory = lastRecord?.report?.overallRiskCategory
    val (riskColor, riskBg) = when (riskCategory?.lowercase()) {
        "low"      -> RiskLow      to Color(0xFFDCFCE7)
        "moderate" -> RiskModerate to Color(0xFFFEF9C3)
        "high"     -> RiskHigh     to Color(0xFFFEE2E2)
        "critical" -> RiskCritical to Color(0xFFFEE2E2)
        else       -> Color(0xFF6B7280) to Color(0xFFF3F4F6)
    }

    val initials = (patient.patientName ?: "")
        .split(" ")
        .filter { it.isNotBlank() }
        .take(2)
        .joinToString("") { it.first().uppercaseChar().toString() }

    Card(
        modifier  = modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
        shape     = RoundedCornerShape(14.dp),
        colors    = CardDefaults.cardColors(containerColor = Color.White),
        elevation = CardDefaults.cardElevation(defaultElevation = 3.dp)
    ) {
        Row(
            modifier = Modifier.padding(14.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            // Avatar
            Box(
                modifier = Modifier
                    .size(48.dp)
                    .clip(CircleShape)
                    .background(Purple200),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text       = initials.ifEmpty { "?" },
                    color      = Purple800,
                    fontWeight = FontWeight.Bold,
                    fontSize   = 18.sp
                )
            }

            Spacer(Modifier.width(14.dp))

            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text       = patient.patientName,
                    fontWeight = FontWeight.SemiBold,
                    fontSize   = 15.sp,
                    color      = Color(0xFF111827),
                    maxLines   = 1,
                    overflow   = TextOverflow.Ellipsis
                )
                Spacer(Modifier.height(2.dp))
                Text(
                    text     = "${patient.age} yrs • ${patient.gender.ifEmpty { "—" }}",
                    fontSize = 12.sp,
                    color    = Color(0xFF6B7280)
                )
                if (!patient.lastVisit.isNullOrBlank()) {
                    Text(
                        text     = "Last visit: ${patient.lastVisit}",
                        fontSize = 11.sp,
                        color    = Color(0xFF9CA3AF)
                    )
                }
            }

            Spacer(Modifier.width(10.dp))

            // Risk badge
            if (riskCategory != null) {
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(20.dp))
                        .background(riskBg)
                        .padding(horizontal = 10.dp, vertical = 4.dp)
                ) {
                    Text(
                        text       = riskCategory,
                        color      = riskColor,
                        fontSize   = 11.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            } else {
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(20.dp))
                        .background(Color(0xFFF3F4F6))
                        .padding(horizontal = 10.dp, vertical = 4.dp)
                ) {
                    Text("No report", color = Color(0xFF9CA3AF), fontSize = 11.sp)
                }
            }
        }
    }
}

// ─── Empty State ──────────────────────────────────────────────────────────────

@Composable
private fun EmptyPatientsPlaceholder(onRegister: () -> Unit) {
    Column(
        modifier            = Modifier.fillMaxWidth().padding(40.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Box(
            modifier = Modifier
                .size(80.dp)
                .clip(CircleShape)
                .background(Purple100),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                Icons.Filled.PersonAdd,
                contentDescription = null,
                tint     = Purple700,
                modifier = Modifier.size(40.dp)
            )
        }
        Spacer(Modifier.height(16.dp))
        Text("No patients yet", fontWeight = FontWeight.Bold, fontSize = 18.sp, color = Color(0xFF1E1B4B))
        Spacer(Modifier.height(6.dp))
        Text(
            "Register your first patient to get started",
            fontSize = 13.sp,
            color    = Color(0xFF6B7280),
            textAlign = androidx.compose.ui.text.style.TextAlign.Center
        )
        Spacer(Modifier.height(20.dp))
        Button(
            onClick = onRegister,
            colors  = ButtonDefaults.buttonColors(containerColor = Purple700),
            shape   = RoundedCornerShape(10.dp)
        ) {
            Icon(Icons.Filled.Add, contentDescription = null)
            Spacer(Modifier.width(6.dp))
            Text("Register Patient", fontWeight = FontWeight.SemiBold)
        }
    }
}
