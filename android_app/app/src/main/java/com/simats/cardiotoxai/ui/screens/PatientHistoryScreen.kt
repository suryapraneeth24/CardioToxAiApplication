package com.simats.cardiotoxai.ui.screens

import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.*
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.Assignment
import androidx.compose.material.icons.outlined.CalendarToday
import androidx.compose.material.icons.outlined.Science
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.simats.cardiotoxai.data.models.DoctorSession
import com.simats.cardiotoxai.data.models.Patient
import com.simats.cardiotoxai.data.models.PatientRecord
import com.simats.cardiotoxai.viewmodel.AnalysisViewModel
import android.content.Context
import android.content.Intent
import android.widget.Toast
import android.util.Log
import androidx.compose.ui.platform.LocalContext
import androidx.core.content.FileProvider
import androidx.core.net.toUri
import java.io.File
import java.io.FileOutputStream
import java.net.URL
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun PatientHistoryScreen(
    patientId: String,
    session: DoctorSession?,
    analysisViewModel: AnalysisViewModel,
    onNavigateToReport: (String) -> Unit,
    onEditPatient: (String) -> Unit,
    onNavigateBack: () -> Unit,
) {
    val records by analysisViewModel.recordsList.collectAsState()
    val patients by analysisViewModel.patientListState.collectAsState()
    var showDeleteConfirmDialog by remember { mutableStateOf(value = false) }
    var recordToDelete by remember { mutableStateOf<PatientRecord?>(value = null) }

    LaunchedEffect(session?.id) {
        val docId = session?.id ?: ""
        if (docId.isNotBlank()) {
            analysisViewModel.loadPatients(docId)
            analysisViewModel.loadRecords(docId)
        }
    }

    // Filter records: if patientId matches doctorId, show all. Otherwise filter by patientId
    val filteredRecords = remember(records, patientId, session) {
        if (patientId == session?.id) {
            records
        } else {
            records.filter { it.patient.id == patientId }
        }
    }

    val isGeneralHistory = patientId == session?.id

    val patient = remember(patients, patientId, isGeneralHistory) {
        if (isGeneralHistory) null else patients.find { it.id == patientId }
    }

    val patientName = remember(filteredRecords, patient, isGeneralHistory) {
        if (isGeneralHistory) {
            "All Patients"
        } else {
            patient?.patientName ?: filteredRecords.firstOrNull()?.patient?.patientName ?: "Patient History"
        }
    }

    // Extract all unique documents uploaded by this patient across their analyses
    val uploadedDocuments = remember(filteredRecords, patientId) {
        val docs = mutableListOf<Triple<String, String, String>>() // Triple(ReportType, LocalFileName, DisplayName)
        filteredRecords.forEach { record ->
            record.uploadedFiles.forEach { (type, name) ->
                val prefix = "${patientId}_${record.id}_${type}_"
                val displayName = if (name.startsWith(prefix)) name.substring(prefix.length) else name
                if (docs.none { it.second == name }) {
                    docs.add(Triple(type, name, displayName))
                }
            }
        }
        docs
    }

    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text(if (isGeneralHistory) "General History" else "Patient File & History", fontWeight = FontWeight.Bold, color = Color(0xFF1E1B4B))
                        Text(patientName, style = MaterialTheme.typography.labelSmall, color = Color(0xFF64748B))
                    }
                },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = Color(0xFF0048F8))
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.White)
            )
        }
    ) { paddingValues ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
                .background(Color(0xFFF8FAFC))
        ) {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                // ─── Patient Profile Header Card (Only for specific patient views) ───
                if ((!isGeneralHistory) && (patient != null)) {
                    item {
                        PatientProfileCard(
                            patient = patient,
                            onEditClick = { onEditPatient(patient.id) }
                        )
                    }

                    // ─── Patient's Uploaded Documents list ───
                    if (uploadedDocuments.isNotEmpty()) {
                        item {
                            Text(
                                text = "Uploaded Documents",
                                fontWeight = FontWeight.Bold,
                                fontSize = 15.sp,
                                color = Color(0xFF1E1B4B),
                                modifier = Modifier.padding(top = 8.dp, bottom = 4.dp)
                            )
                        }
                        item {
                            LazyRow(
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                items(uploadedDocuments) { doc ->
                                    DocumentCard(
                                        type = doc.first,
                                        name = doc.third,
                                        onClick = { openDocument(context, scope, doc.second) }
                                    )
                                }
                            }
                        }
                    }

                    // ─── Section title for reports list ───
                    item {
                        Text(
                            text = "Analysis Reports Timeline",
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp,
                            color = Color(0xFF1E1B4B),
                            modifier = Modifier.padding(top = 8.dp, bottom = 4.dp)
                        )
                    }
                }

                // ─── Timeline Analysis Cards ───
                if (filteredRecords.isEmpty()) {
                    item {
                        Card(
                            colors = CardDefaults.cardColors(containerColor = Color.White),
                            elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 12.dp)
                        ) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(24.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.Center
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(72.dp)
                                        .background(Color(0xFFEAF2FF), CircleShape),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(
                                        imageVector = Icons.Outlined.History,
                                        contentDescription = "No Reports",
                                        tint = Color(0xFF0048F8),
                                        modifier = Modifier.size(36.dp)
                                    )
                                }
                                Spacer(modifier = Modifier.height(16.dp))
                                Text(
                                    "No Reports Generated",
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = Color(0xFF1E1B4B)
                                )
                                Spacer(modifier = Modifier.height(4.dp))
                                Text(
                                    "This patient has no registered cardiotoxicity analysis reports.",
                                    color = Color(0xFF64748B),
                                    fontSize = 12.sp,
                                    textAlign = TextAlign.Center
                                )
                            }
                        }
                    }
                } else {
                    items(filteredRecords) { record ->
                        HistoryRecordCard(
                            record = record,
                            onCardClick = { onNavigateToReport(record.id) },
                            onDeleteClick = {
                                recordToDelete = record
                                showDeleteConfirmDialog = true
                            }
                        )
                    }
                }
            }

            if (showDeleteConfirmDialog) {
                AlertDialog(
                    onDismissRequest = { showDeleteConfirmDialog = false },
                    title = { Text("Delete Record", fontWeight = FontWeight.Bold) },
                    text = { Text("Are you sure you want to delete this analysis record? This action cannot be undone.") },
                    confirmButton = {
                        Button(
                            onClick = {
                                recordToDelete?.let {
                                    analysisViewModel.deleteRecord(it.id, session?.id ?: "")
                                }
                                showDeleteConfirmDialog = false
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFEF4444))
                        ) {
                            Text("Delete")
                        }
                    },
                    dismissButton = {
                        TextButton(onClick = { showDeleteConfirmDialog = false }) {
                            Text("Cancel", color = Color(0xFF64748B))
                        }
                    }
                )
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PatientProfileCard(
    patient: Patient,
    onEditClick: () -> Unit
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            // Header Row
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        modifier = Modifier
                            .size(44.dp)
                            .background(Color(0xFFEAF2FF), CircleShape),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            Icons.Default.Person,
                            contentDescription = null,
                            tint = Color(0xFF0048F8),
                            modifier = Modifier.size(24.dp)
                        )
                    }
                    Spacer(Modifier.width(12.dp))
                    Column {
                        Text(
                            text = patient.patientName,
                            fontWeight = FontWeight.Bold,
                            fontSize = 16.sp,
                            color = Color(0xFF1E1B4B)
                        )
                        Text(
                            text = if (patient.patientCode.isNotBlank()) "Code: #${patient.patientCode}" else "System Patient",
                            fontSize = 12.sp,
                            color = Color(0xFF64748B)
                        )
                    }
                }
                IconButton(
                    onClick = onEditClick,
                    modifier = Modifier.background(Color(0xFFEAF2FF), CircleShape)
                ) {
                    Icon(
                        Icons.Default.Edit,
                        contentDescription = "Edit Profile",
                        tint = Color(0xFF0048F8),
                        modifier = Modifier.size(16.dp)
                    )
                }
            }

            Spacer(Modifier.height(16.dp))
            HorizontalDivider(color = Color(0xFFF1F5F9))
            Spacer(Modifier.height(12.dp))

            // Details Section
            Text(
                "Personal & Lifestyle Details",
                fontWeight = FontWeight.Bold,
                fontSize = 12.sp,
                color = Color(0xFF0058FF),
                modifier = Modifier.padding(bottom = 10.dp)
            )

            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(modifier = Modifier.fillMaxWidth()) {
                    ProfileField(Modifier.weight(1f), "Age", "${patient.age} years")
                    ProfileField(Modifier.weight(1f), "Gender", patient.gender)
                }
                Row(modifier = Modifier.fillMaxWidth()) {
                    ProfileField(Modifier.weight(1f), "Occupation", patient.occupation.ifEmpty { "Not specified" })
                    ProfileField(Modifier.weight(1f), "Exposure", "${patient.exposureDurationYears.toInt()} years")
                }
                Row(modifier = Modifier.fillMaxWidth()) {
                    ProfileField(Modifier.weight(1f), "Smoking Status", patient.smokingStatus)
                    ProfileField(Modifier.weight(1f), "Alcohol Intake", patient.alcoholStatus)
                }
                Row(modifier = Modifier.fillMaxWidth()) {
                    ProfileField(Modifier.weight(1f), "Diabetes Mellitus", if (patient.diabetes) "Yes" else "No")
                    ProfileField(Modifier.weight(1f), "Hypertension", if (patient.hypertension) "Yes" else "No")
                }
            }

            Spacer(Modifier.height(16.dp))
            HorizontalDivider(color = Color(0xFFF1F5F9))
            Spacer(Modifier.height(12.dp))

            // Symptoms
            Text(
                "Intake Symptoms",
                fontWeight = FontWeight.Bold,
                fontSize = 12.sp,
                color = Color(0xFF0058FF),
                modifier = Modifier.padding(bottom = 8.dp)
            )
            val symptomList = remember(patient.symptoms) {
                patient.symptoms.split(",").asSequence().map { it.trim() }.filter { it.isNotEmpty() }.toList()
            }
            if (symptomList.isEmpty() || (symptomList.size == 1 && symptomList[0].equals("None", ignoreCase = true))) {
                Text("No active symptoms reported", fontSize = 13.sp, color = Color(0xFF64748B))
            } else {
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    symptomList.forEach { sym ->
                        Box(
                            modifier = Modifier
                                .background(Color(0xFFEAF2FF), RoundedCornerShape(20.dp))
                                .padding(horizontal = 10.dp, vertical = 4.dp)
                        ) {
                            Text(
                                text = sym,
                                color = Color(0xFF0048F8),
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }
            }

            if (patient.notes.isNotBlank()) {
                Spacer(Modifier.height(16.dp))
                HorizontalDivider(color = Color(0xFFF1F5F9))
                Spacer(Modifier.height(12.dp))

                Text(
                    "Clinical Observations",
                    fontWeight = FontWeight.Bold,
                    fontSize = 12.sp,
                    color = Color(0xFF0058FF),
                    modifier = Modifier.padding(bottom = 6.dp)
                )
                Text(
                    text = patient.notes,
                    fontSize = 13.sp,
                    color = Color(0xFF334155),
                    lineHeight = 18.sp
                )
            }
        }
    }
}

@Composable
fun ProfileField(modifier: Modifier = Modifier, label: String, value: String) {
    Column(modifier = modifier) {
        Text(label, fontSize = 11.sp, color = Color(0xFF64748B))
        Spacer(modifier = Modifier.height(2.dp))
        Text(value, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = Color(0xFF1E1B4B))
    }
}

@Composable
fun DocumentCard(type: String, name: String, onClick: () -> Unit) {
    Card(
        modifier = Modifier
            .width(200.dp)
            .padding(vertical = 4.dp)
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(36.dp)
                    .background(Color(0xFFEFF6FF), RoundedCornerShape(8.dp)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Filled.Article,
                    contentDescription = null,
                    tint = Color(0xFF2563EB),
                    modifier = Modifier.size(20.dp)
                )
            }
            Spacer(Modifier.width(10.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = type,
                    fontWeight = FontWeight.Bold,
                    fontSize = 12.sp,
                    color = Color(0xFF1E1B4B),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = name,
                    fontSize = 10.sp,
                    color = Color(0xFF64748B),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }
}

@Composable
fun HistoryRecordCard(
    record: PatientRecord,
    onCardClick: () -> Unit,
    onDeleteClick: () -> Unit
) {
    val report = record.report
    val input = record.clinicalInput
    val formattedDate = try {
        Instant.parse(report.generatedAt)
            .atZone(ZoneId.systemDefault())
            .format(DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a"))
    } catch (_: Exception) { record.createdAt }

    val (riskColor, riskBg) = when ((report.overallRiskCategory).lowercase()) {
        "low" -> Pair(Color(0xFF10B981), Color(0xFFD1FAE5))
        "moderate" -> Pair(Color(0xFFF59E0B), Color(0xFFFEF3C7))
        "moderate-high" -> Pair(Color(0xFFF97316), Color(0xFFFEDCB4))
        "high", "critical" -> Pair(Color(0xFFEF4444), Color(0xFFFEE2E2))
        else -> Pair(Color(0xFF0048F8), Color(0xFFEAF2FF))
    }

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onCardClick() },
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            // Header Row
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        modifier = Modifier
                            .size(36.dp)
                            .background(riskBg, CircleShape),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = report.overallRiskScore.toString(),
                            fontWeight = FontWeight.Bold,
                            color = riskColor,
                            fontSize = 14.sp
                        )
                    }
                    Spacer(modifier = Modifier.width(12.dp))
                    Column {
                        Text(
                            text = record.patient.patientName,
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFF1E1B4B),
                            fontSize = 15.sp
                        )
                        Text(
                            text = formattedDate,
                            color = Color(0xFF64748B),
                            fontSize = 11.sp
                        )
                    }
                }

                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        modifier = Modifier
                            .background(riskBg, RoundedCornerShape(20.dp))
                            .padding(horizontal = 8.dp, vertical = 2.dp)
                    ) {
                        Text(
                            text = report.overallRiskCategory,
                            color = riskColor,
                            fontWeight = FontWeight.Bold,
                            fontSize = 10.sp
                        )
                    }
                    Spacer(modifier = Modifier.width(8.dp))
                    IconButton(onClick = onDeleteClick, modifier = Modifier.size(24.dp)) {
                        Icon(
                            imageVector = Icons.Default.Delete,
                            contentDescription = "Delete",
                            tint = Color(0xFFEF4444),
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(12.dp))
            HorizontalDivider(color = Color(0xFFF1F5F9))
            Spacer(modifier = Modifier.height(12.dp))

            // Clinical parameters row
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                ClinicalParamItem("QTc", "${input.qtcMs.toInt()} ms", input.qtcMs >= 440)
                ClinicalParamItem("As", "${String.format(Locale.US, "%.1f", input.bloodArsenicUgL)} µg/L", input.bloodArsenicUgL >= 10)
                ClinicalParamItem("Trop I", String.format(Locale.US, "%.3f", input.troponinIngML), input.troponinIngML >= 0.04)
                ClinicalParamItem("LVEF", "${input.lvefPercent.toInt()}%", input.lvefPercent < 55)
            }
        }
    }
}

@Composable
fun ClinicalParamItem(label: String, value: String, isAbnormal: Boolean) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(label, style = MaterialTheme.typography.labelSmall, color = Color(0xFF64748B))
        Spacer(modifier = Modifier.height(2.dp))
        Text(
            text = value,
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.Bold,
            color = if (isAbnormal) Color(0xFFEF4444) else Color(0xFF1E1B4B)
        )
    }
}

private fun openLocalFile(context: Context, localFileName: String) {
    val file = File(context.filesDir, "patient_documents/$localFileName")
    if (!file.exists()) {
        Toast.makeText(context, "File not found locally.", Toast.LENGTH_SHORT).show()
        return
    }
    viewLocalFile(context, file)
}

private fun openDocument(
    context: Context,
    scope: CoroutineScope,
    filePath: String
) {
    Log.d("PatientHistoryScreen", "openDocument called: filePath=$filePath")
    // 1. If it starts with local: it's stored in filesDir/patient_documents
    if (filePath.startsWith("local:")) {
        val localFileName = filePath.substringAfter("local:")
        openLocalFile(context, localFileName)
        return
    }

    // 2. If it's a remote file
    val relativePath = if (filePath.startsWith("uploads/")) filePath else "uploads/$filePath"
    val fullUrl = "${com.simats.cardiotoxai.data.api.NetworkConfig.BASE_URL}$relativePath"
    
    // Create a local safe filename inside patient_documents so FileProvider can access it
    val localFileName = relativePath.replace("/", "_")
    val localFile = File(context.filesDir, "patient_documents/$localFileName")

    if (localFile.exists()) {
        viewLocalFile(context, localFile)
        return
    }

    // Show download Toast
    Toast.makeText(context, "Downloading document from server...", Toast.LENGTH_SHORT).show()
    
    scope.launch {
        val success = withContext(Dispatchers.IO) {
            try {
                localFile.parentFile?.mkdirs()
                URL(fullUrl).openStream().use { input ->
                    FileOutputStream(localFile).use { output ->
                        input.copyTo(output)
                    }
                }
                true
            } catch (e: Exception) {
                Log.e("PatientHistoryScreen", "Failed to download: $fullUrl", e)
                false
            }
        }
        
        if (success && localFile.exists()) {
            withContext(Dispatchers.Main) {
                viewLocalFile(context, localFile)
            }
        } else {
            withContext(Dispatchers.Main) {
                Toast.makeText(context, "Failed to load document from server.", Toast.LENGTH_LONG).show()
            }
        }
    }
}

private fun viewLocalFile(context: Context, file: File) {
    try {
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
