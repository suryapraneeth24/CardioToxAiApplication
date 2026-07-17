package com.simats.cardiotoxai.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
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
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.simats.cardiotoxai.data.models.DoctorSession
import com.simats.cardiotoxai.data.models.Patient
import com.simats.cardiotoxai.data.models.PatientRecord
import com.simats.cardiotoxai.viewmodel.AnalysisViewModel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

// ─── Colour tokens ────────────────────────────────────────────────────────────

private val PLPurple700 = Color(0xFF0048F8) // Brand Blue Primary
private val PLPurple800 = Color(0xFF003FD8) // Brand Blue Dark
private val PLPurple900 = Color(0xFF003FD8) // Brand Blue Dark
private val PLPurple100 = Color(0xFFEAF2FF) // Brand Blue Light
private val PLPurple200 = Color(0xFFD0E1FF) // Brand Blue Medium
private val PLIndigo600 = Color(0xFF0058FF) // Brand Blue Hover

private val PLHeaderGradient = Brush.verticalGradient(
    listOf(PLPurple900, PLPurple700, PLIndigo600)
)

private val PLRiskLow      = Color(0xFF16A34A)
private val PLRiskModerate = Color(0xFFCA8A04)
private val PLRiskHigh     = Color(0xFFDC2626)
private val PLRiskCritical = Color(0xFF7F1D1D)

// ─── PatientListScreen ────────────────────────────────────────────────────────

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PatientListScreen(
    session: DoctorSession?,
    analysisViewModel: AnalysisViewModel,
    onNavigateToRegisterPatient: () -> Unit,
    onNavigateToUpload: (String) -> Unit,
    onNavigateToHistory: (String) -> Unit,
    onNavigateBack: () -> Unit
) {
    val patients  by analysisViewModel.patientListState.collectAsState()
    val records   by analysisViewModel.recordsList.collectAsState()
    val isLoading by analysisViewModel.patientListLoading.collectAsState()

    var searchQuery       by remember { mutableStateOf("") }
    var patientToDelete   by remember { mutableStateOf<Patient?>(null) }
    // Load on first composition
    LaunchedEffect(session?.id) {
        session?.id?.let { id ->
            analysisViewModel.loadPatients(id)
            analysisViewModel.loadRecords(id)
        }
    }

    val filtered = remember(patients, searchQuery) {
        if (searchQuery.isBlank()) patients
        else patients.filter { p ->
            p.patientName.contains(searchQuery, ignoreCase = true) ||
            p.patientCode.contains(searchQuery, ignoreCase = true) ||
            p.occupation.contains(searchQuery, ignoreCase = true)
        }
    }

    // ── Delete confirmation dialog ────────────────────────────────────────────
    patientToDelete?.let { patient ->
        var deleteRecords by remember { mutableStateOf(false) }
        AlertDialog(
            onDismissRequest = { patientToDelete = null },
            title = { Text("Delete Patient") },
            text  = {
                Column {
                    Text("Are you sure you want to delete patient \"${patient.patientName}\"?")
                    Spacer(modifier = Modifier.height(16.dp))
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { deleteRecords = !deleteRecords }
                            .padding(vertical = 4.dp)
                    ) {
                        Checkbox(
                            checked = deleteRecords,
                            onCheckedChange = { deleteRecords = it }
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "Also delete all associated analysis records",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        session?.id?.let { id ->
                            val associatedRecordIds = records
                                .filter { it.patient?.id == patient.id }
                                .map { it.id }
                            analysisViewModel.deletePatientWithRecords(patient.id, id, deleteRecords, associatedRecordIds)
                        }
                        patientToDelete = null
                    }
                ) {
                    Text("Delete", color = MaterialTheme.colorScheme.error)
                }
            },
            dismissButton = {
                TextButton(onClick = { patientToDelete = null }) { Text("Cancel") }
            }
        )
    }

    Scaffold(
        topBar = {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(PLHeaderGradient)
                    .statusBarsPadding()
            ) {
                Column(modifier = Modifier.padding(bottom = 16.dp)) {
                    // AppBar row
                    Row(
                        modifier            = Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 4.dp),
                        verticalAlignment   = Alignment.CenterVertically
                    ) {
                        IconButton(onClick = onNavigateBack) {
                            Icon(Icons.Filled.ArrowBack, contentDescription = "Back", tint = Color.White)
                        }
                        Text(
                            "Patients",
                            color      = Color.White,
                            fontWeight = FontWeight.Bold,
                            fontSize   = 20.sp,
                            modifier   = Modifier.weight(1f)
                        )
                        Text(
                            "${filtered.size} total",
                            color    = Color.White.copy(alpha = 0.75f),
                            fontSize = 13.sp,
                            modifier = Modifier.padding(end = 8.dp)
                        )
                    }
                    // Search bar
                    OutlinedTextField(
                        value         = searchQuery,
                        onValueChange = { searchQuery = it },
                        modifier      = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp),
                        placeholder   = { Text("Search patients...", color = Color.White.copy(alpha = 0.6f)) },
                        leadingIcon   = {
                            Icon(Icons.Filled.Search, contentDescription = null, tint = Color.White.copy(alpha = 0.8f))
                        },
                        trailingIcon  = {
                            if (searchQuery.isNotBlank()) {
                                IconButton(onClick = { searchQuery = "" }) {
                                    Icon(Icons.Filled.Clear, contentDescription = "Clear", tint = Color.White.copy(alpha = 0.8f))
                                }
                            }
                        },
                        singleLine    = true,
                        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                        shape         = RoundedCornerShape(12.dp),
                        colors        = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor   = Color.White.copy(alpha = 0.8f),
                            unfocusedBorderColor = Color.White.copy(alpha = 0.4f),
                            focusedTextColor     = Color.White,
                            unfocusedTextColor   = Color.White,
                            cursorColor          = Color.White,
                        )
                    )
                }
            }
        },
        floatingActionButton = {
            FloatingActionButton(
                onClick          = onNavigateToRegisterPatient,
                containerColor   = PLPurple700,
                contentColor     = Color.White,
                shape            = CircleShape,
                modifier         = Modifier.size(60.dp)
            ) {
                Icon(Icons.Filled.PersonAdd, contentDescription = "New Patient", modifier = Modifier.size(26.dp))
            }
        },
        containerColor = Color(0xFFEAF2FF)
    ) { innerPadding ->

        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            when {
                isLoading && patients.isEmpty() -> {
                    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator(color = PLPurple700)
                    }
                }
                filtered.isEmpty() && searchQuery.isNotBlank() -> {
                    PLSearchEmptyState(query = searchQuery)
                }
                patients.isEmpty() -> {
                    PLEmptyState(onRegister = onNavigateToRegisterPatient)
                }
                else -> {
                    LazyColumn(
                        modifier            = Modifier.fillMaxSize(),
                        contentPadding      = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        items(filtered, key = { it.id }) { patient ->
                            val patientRecords = records.filter { it.patient.id == patient.id }
                            val lastRecord = patientRecords.maxByOrNull { it.createdAt }

                            AnimatedVisibility(
                                visible = true,
                                enter   = fadeIn(tween(300)) + slideInHorizontally(tween(300)),
                            ) {
                                PatientListCard(
                                    patient    = patient,
                                    lastRecord = lastRecord,
                                    reportCount = patientRecords.size,
                                    onViewHistory = { onNavigateToHistory(patient.id) },
                                    onStartAnalysis = {
                                        analysisViewModel.currentPatient = patient
                                        onNavigateToUpload(patient.id)
                                    },
                                    onDelete  = { patientToDelete = patient }
                                )
                            }
                        }
                        item { Spacer(Modifier.height(80.dp)) }
                    }
                }
            }
        }
    }
}

// ─── Patient List Card ────────────────────────────────────────────────────────

@Composable
private fun PatientListCard(
    patient: Patient,
    lastRecord: PatientRecord?,
    reportCount: Int,
    onViewHistory: () -> Unit,
    onStartAnalysis: () -> Unit,
    onDelete: () -> Unit
) {
    val riskCategory = lastRecord?.report?.overallRiskCategory
    val (riskColor, riskBg) = when (riskCategory?.lowercase()) {
        "low"      -> PLRiskLow      to Color(0xFFDCFCE7)
        "moderate" -> PLRiskModerate to Color(0xFFFEF9C3)
        "high"     -> PLRiskHigh     to Color(0xFFFEE2E2)
        "critical" -> PLRiskCritical to Color(0xFFFEE2E2)
        else       -> Color(0xFF6B7280) to Color(0xFFF3F4F6)
    }

    val initials = patient.patientName
        .split(" ")
        .filter { it.isNotBlank() }
        .take(2)
        .joinToString("") { it.first().uppercaseChar().toString() }

    var expanded by remember { mutableStateOf(false) }

    Card(
        modifier  = Modifier
            .fillMaxWidth()
            .clickable(onClick = onViewHistory),
        shape     = RoundedCornerShape(16.dp),
        colors    = CardDefaults.cardColors(containerColor = Color.White),
        elevation = CardDefaults.cardElevation(defaultElevation = 3.dp)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            // ── Main row ──────────────────────────────────────────────────────
            Row(verticalAlignment = Alignment.CenterVertically) {
                // Avatar
                Box(
                    modifier = Modifier
                        .size(52.dp)
                        .clip(CircleShape)
                        .background(PLPurple200),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text       = initials.ifEmpty { "?" },
                        color      = PLPurple800,
                        fontWeight = FontWeight.Bold,
                        fontSize   = 20.sp
                    )
                }

                Spacer(Modifier.width(14.dp))

                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text       = patient.patientName,
                        fontWeight = FontWeight.Bold,
                        fontSize   = 16.sp,
                        color      = Color(0xFF111827),
                        maxLines   = 1,
                        overflow   = TextOverflow.Ellipsis
                    )
                    Spacer(Modifier.height(2.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            text     = "${patient.age} yrs • ${patient.gender.ifEmpty { "—" }}",
                            fontSize = 12.sp,
                            color    = Color(0xFF6B7280)
                        )
                        if (patient.patientCode.isNotBlank()) {
                            Text(
                                text     = " • #${patient.patientCode}",
                                fontSize = 12.sp,
                                color    = Color(0xFF9CA3AF)
                            )
                        }
                    }
                    if (patient.occupation.isNotBlank()) {
                        Text(
                            text     = patient.occupation,
                            fontSize = 11.sp,
                            color    = Color(0xFF9CA3AF)
                        )
                    }
                }

                Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    // Risk badge
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(20.dp))
                            .background(riskBg)
                            .padding(horizontal = 10.dp, vertical = 4.dp)
                    ) {
                        Text(
                            text       = riskCategory ?: "No Report",
                            color      = riskColor,
                            fontSize   = 11.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }

                    // Delete button
                    IconButton(
                        onClick  = onDelete,
                        modifier = Modifier.size(32.dp)
                    ) {
                        Icon(
                            Icons.Filled.DeleteOutline,
                            contentDescription = "Delete",
                            tint     = Color(0xFFEF4444),
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
            }

            // ── Info chips ────────────────────────────────────────────────────
            Spacer(Modifier.height(12.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                InfoChip(
                    icon  = Icons.Outlined.Science,
                    label = "Exposure: ${patient.exposureDurationYears.toInt()} yrs"
                )
                InfoChip(
                    icon  = Icons.Outlined.Assignment,
                    label = "$reportCount report${if (reportCount != 1) "s" else ""}"
                )
                if (!patient.lastVisit.isNullOrBlank()) {
                    InfoChip(
                        icon  = Icons.Outlined.CalendarToday,
                        label = patient.lastVisit
                    )
                }
            }

            // ── Action buttons ────────────────────────────────────────────────
            Spacer(Modifier.height(12.dp))
            HorizontalDivider(color = Color(0xFFF3F4F6))
            Spacer(Modifier.height(10.dp))
            Row(
                modifier            = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                OutlinedButton(
                    onClick  = onViewHistory,
                    modifier = Modifier.weight(1f),
                    shape    = RoundedCornerShape(8.dp),
                    colors   = ButtonDefaults.outlinedButtonColors(contentColor = PLPurple700),
                    border   = ButtonDefaults.outlinedButtonBorder.copy(
                        brush = Brush.linearGradient(listOf(PLPurple700, PLPurple700))
                    )
                ) {
                    Icon(Icons.Outlined.History, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("History", fontSize = 13.sp)
                }
                Button(
                    onClick  = onStartAnalysis,
                    modifier = Modifier.weight(1f),
                    shape    = RoundedCornerShape(8.dp),
                    colors   = ButtonDefaults.buttonColors(containerColor = PLPurple700)
                ) {
                    Icon(Icons.Filled.Biotech, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Analyze", fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                }
            }
        }
    }
}

// ─── Info Chip ────────────────────────────────────────────────────────────────

@Composable
private fun InfoChip(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    label: String
) {
    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(20.dp))
            .background(Color(0xFFEAF2FF))
            .padding(horizontal = 8.dp, vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(
            icon,
            contentDescription = null,
            tint     = PLPurple700,
            modifier = Modifier.size(13.dp)
        )
        Spacer(Modifier.width(4.dp))
        Text(label, fontSize = 11.sp, color = Color(0xFF4B5563), maxLines = 1)
    }
}

// ─── Empty States ─────────────────────────────────────────────────────────────

@Composable
private fun PLEmptyState(onRegister: () -> Unit) {
    Column(
        modifier            = Modifier.fillMaxSize().padding(40.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Box(
            modifier = Modifier
                .size(100.dp)
                .clip(CircleShape)
                .background(PLPurple100),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                Icons.Filled.People,
                contentDescription = null,
                tint     = PLPurple700,
                modifier = Modifier.size(50.dp)
            )
        }
        Spacer(Modifier.height(24.dp))
        Text("No Patients Registered", fontWeight = FontWeight.Bold, fontSize = 22.sp, color = Color(0xFF1E1B4B))
        Spacer(Modifier.height(8.dp))
        Text(
            "Register your first patient to start analysing cardiotoxicity risk.",
            fontSize  = 14.sp,
            color     = Color(0xFF6B7280),
            textAlign = androidx.compose.ui.text.style.TextAlign.Center,
            lineHeight = 20.sp
        )
        Spacer(Modifier.height(28.dp))
        Button(
            onClick = onRegister,
            colors  = ButtonDefaults.buttonColors(containerColor = PLPurple700),
            shape   = RoundedCornerShape(12.dp),
            contentPadding = PaddingValues(horizontal = 28.dp, vertical = 14.dp)
        ) {
            Icon(Icons.Filled.PersonAdd, contentDescription = null)
            Spacer(Modifier.width(8.dp))
            Text("Register Your First Patient", fontWeight = FontWeight.SemiBold)
        }
    }
}

@Composable
private fun PLSearchEmptyState(query: String) {
    Column(
        modifier            = Modifier.fillMaxSize().padding(40.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Icon(
            Icons.Filled.SearchOff,
            contentDescription = null,
            tint     = Color(0xFF9CA3AF),
            modifier = Modifier.size(64.dp)
        )
        Spacer(Modifier.height(16.dp))
        Text("No results for \"$query\"", fontWeight = FontWeight.SemiBold, fontSize = 18.sp, color = Color(0xFF374151))
        Spacer(Modifier.height(8.dp))
        Text(
            "Try a different name, code, or occupation.",
            fontSize = 13.sp,
            color    = Color(0xFF9CA3AF),
            textAlign = androidx.compose.ui.text.style.TextAlign.Center
        )
    }
}
