package com.simats.cardiotoxai.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.simats.cardiotoxai.data.models.DoctorSession
import com.simats.cardiotoxai.data.models.Patient
import com.simats.cardiotoxai.viewmodel.AnalysisViewModel
import java.util.UUID

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun RegisterPatientScreen(
    patientId: String? = null,
    session: DoctorSession?,
    analysisViewModel: AnalysisViewModel,
    onNavigateToUpload: (String) -> Unit,
    onNavigateBack: () -> Unit
) {
    var name by remember { mutableStateOf("") }
    var ageStr by remember { mutableStateOf("") }
    var gender by remember { mutableStateOf("Male") }
    var occupation by remember { mutableStateOf("") }
    var smokingStatus by remember { mutableStateOf("Never") }
    var alcoholStatus by remember { mutableStateOf("Never") }
    var diabetes by remember { mutableStateOf(false) }
    var hypertension by remember { mutableStateOf(false) }
    var exposureDurationStr by remember { mutableStateOf("") }
    var notes by remember { mutableStateOf("") }

    // Predefined symptoms list
    val predefinedSymptoms = listOf(
        "Chest Pain", "Palpitations", "Dyspnea",
        "Fatigue", "Syncope", "Edema", "None"
    )
    val selectedSymptoms = remember { mutableStateListOf<String>() }

    // Custom symptom input
    var customSymptomInput by remember { mutableStateOf("") }
    val customSymptoms = remember { mutableStateListOf<String>() }

    var showErrorSnackbar by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf("") }
    var isLoading by remember { mutableStateOf(false) }

    LaunchedEffect(patientId) {
        if (patientId != null && patientId.isNotBlank()) {
            val patient = analysisViewModel.patients.find { it.id == patientId }
            patient?.let { p ->
                name = p.patientName
                ageStr = p.age.toString()
                gender = p.gender
                occupation = p.occupation
                smokingStatus = p.smokingStatus
                alcoholStatus = p.alcoholStatus
                diabetes = p.diabetes
                hypertension = p.hypertension
                exposureDurationStr = p.exposureDurationYears.toString()
                notes = p.notes
                
                // Parse symptoms
                selectedSymptoms.clear()
                customSymptoms.clear()
                if (p.symptoms.isNotBlank()) {
                    val list = p.symptoms.split(",").map { it.trim() }.filter { it.isNotEmpty() }
                    list.forEach { sym ->
                        if (sym in predefinedSymptoms) {
                            selectedSymptoms.add(sym)
                        } else {
                            customSymptoms.add(sym)
                        }
                    }
                }
            }
        }
    }
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(if (patientId != null) "Edit Patient Details" else "Register Patient", fontWeight = FontWeight.Bold, color = Color(0xFF1E1B4B)) },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back", tint = Color(0xFF0048F8))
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
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(24.dp),
                verticalArrangement = Arrangement.spacedBy(20.dp)
            ) {
                // ── Section 1: Demographics ──────────────────────────────────
                Card(
                    colors    = CardDefaults.cardColors(containerColor = Color.White),
                    elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(16.dp)
                    ) {
                        Text(
                            "Demographics",
                            style      = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color      = Color(0xFF1E1B4B)
                        )

                        // Patient Name
                        OutlinedTextField(
                            value         = name,
                            onValueChange = { name = it },
                            label         = { Text("Patient Name *") },
                            modifier      = Modifier.fillMaxWidth(),
                            colors        = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = Color(0xFF0048F8),
                                focusedLabelColor  = Color(0xFF0048F8)
                            ),
                            singleLine = true
                        )

                        // Age
                        OutlinedTextField(
                            value         = ageStr,
                            onValueChange = { ageStr = it },
                            label         = { Text("Age *") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            modifier      = Modifier.fillMaxWidth(),
                            colors        = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = Color(0xFF0048F8),
                                focusedLabelColor  = Color(0xFF0048F8)
                            ),
                            singleLine = true
                        )

                        // Gender — full-width row, no cramping
                        Column {
                            Text(
                                "Gender",
                                style = MaterialTheme.typography.bodySmall,
                                color = Color(0xFF64748B)
                            )
                            Spacer(Modifier.height(4.dp))
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                RadioButton(
                                    selected = gender == "Male",
                                    onClick  = { gender = "Male" },
                                    colors   = RadioButtonDefaults.colors(
                                        selectedColor = Color(0xFF0048F8)
                                    )
                                )
                                Text(
                                    "Male",
                                    style    = MaterialTheme.typography.bodyMedium,
                                    modifier = Modifier.padding(end = 24.dp)
                                )
                                RadioButton(
                                    selected = gender == "Female",
                                    onClick  = { gender = "Female" },
                                    colors   = RadioButtonDefaults.colors(
                                        selectedColor = Color(0xFF0048F8)
                                    )
                                )
                                Text("Female", style = MaterialTheme.typography.bodyMedium)
                            }
                        }

                        // Occupation
                        OutlinedTextField(
                            value         = occupation,
                            onValueChange = { occupation = it },
                            label         = { Text("Occupation") },
                            modifier      = Modifier.fillMaxWidth(),
                            colors        = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = Color(0xFF0048F8),
                                focusedLabelColor  = Color(0xFF0048F8)
                            ),
                            singleLine = true
                        )
                    }
                }

                // ── Section 2: Lifestyle & History ───────────────────────────
                Card(
                    colors    = CardDefaults.cardColors(containerColor = Color.White),
                    elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(16.dp)
                    ) {
                        Text(
                            "Lifestyle & History",
                            style      = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color      = Color(0xFF1E1B4B)
                        )

                        // Smoking Status
                        Column {
                            Text(
                                "Smoking Status",
                                style = MaterialTheme.typography.bodySmall,
                                color = Color(0xFF64748B)
                            )
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                listOf("Never", "Former", "Current").forEach { status ->
                                    val isSelected = smokingStatus == status
                                    Button(
                                        onClick = { smokingStatus = status },
                                        colors = ButtonDefaults.buttonColors(
                                            containerColor = if (isSelected) Color(0xFF0048F8) else Color(0xFFF1F5F9),
                                            contentColor   = if (isSelected) Color.White else Color(0xFF1E1B4B)
                                        ),
                                        modifier       = Modifier.weight(1f),
                                        shape          = RoundedCornerShape(8.dp),
                                        contentPadding = PaddingValues(horizontal = 4.dp, vertical = 8.dp)
                                    ) {
                                        Text(status, fontSize = 12.sp)
                                    }
                                }
                            }
                        }

                        // Alcohol Status
                        Column {
                            Text(
                                "Alcohol Consumption",
                                style = MaterialTheme.typography.bodySmall,
                                color = Color(0xFF64748B)
                            )
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                listOf("Never", "Occasional", "Regular").forEach { status ->
                                    val isSelected = alcoholStatus == status
                                    Button(
                                        onClick = { alcoholStatus = status },
                                        colors = ButtonDefaults.buttonColors(
                                            containerColor = if (isSelected) Color(0xFF0048F8) else Color(0xFFF1F5F9),
                                            contentColor   = if (isSelected) Color.White else Color(0xFF1E1B4B)
                                        ),
                                        modifier       = Modifier.weight(1f),
                                        shape          = RoundedCornerShape(8.dp),
                                        contentPadding = PaddingValues(horizontal = 4.dp, vertical = 8.dp)
                                    ) {
                                        Text(status, fontSize = 12.sp)
                                    }
                                }
                            }
                        }

                        // Diabetes toggle
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Diabetes", fontWeight = FontWeight.SemiBold, color = Color(0xFF1E1B4B))
                            Switch(
                                checked         = diabetes,
                                onCheckedChange = { diabetes = it },
                                colors          = SwitchDefaults.colors(checkedThumbColor = Color(0xFF0048F8))
                            )
                        }

                        // Hypertension toggle
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Hypertension", fontWeight = FontWeight.SemiBold, color = Color(0xFF1E1B4B))
                            Switch(
                                checked         = hypertension,
                                onCheckedChange = { hypertension = it },
                                colors          = SwitchDefaults.colors(checkedThumbColor = Color(0xFF0048F8))
                            )
                        }
                    }
                }

                // ── Section 3: Exposure ──────────────────────────────────────
                Card(
                    colors    = CardDefaults.cardColors(containerColor = Color.White),
                    elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(16.dp)
                    ) {
                        Text(
                            "Arsenic Exposure Profile",
                            style      = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color      = Color(0xFF1E1B4B)
                        )

                        OutlinedTextField(
                            value         = exposureDurationStr,
                            onValueChange = { exposureDurationStr = it },
                            label         = { Text("Exposure Duration (Years)") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            modifier      = Modifier.fillMaxWidth(),
                            colors        = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = Color(0xFF0048F8),
                                focusedLabelColor  = Color(0xFF0048F8)
                            ),
                            singleLine = true
                        )
                    }
                }

                // ── Section 4: Symptoms ──────────────────────────────────────
                Card(
                    colors    = CardDefaults.cardColors(containerColor = Color.White),
                    elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Text(
                            "Presenting Symptoms",
                            style      = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color      = Color(0xFF1E1B4B)
                        )

                        // Predefined symptom chips
                        FlowRow(
                            modifier              = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalArrangement   = Arrangement.spacedBy(8.dp)
                        ) {
                            predefinedSymptoms.forEach { symptom ->
                                val isSelected = selectedSymptoms.contains(symptom)
                                FilterChip(
                                    selected = isSelected,
                                    onClick  = {
                                        if (symptom == "None") {
                                            selectedSymptoms.clear()
                                            selectedSymptoms.add("None")
                                        } else {
                                            selectedSymptoms.remove("None")
                                            if (isSelected) selectedSymptoms.remove(symptom)
                                            else selectedSymptoms.add(symptom)
                                        }
                                    },
                                    label  = { Text(symptom) },
                                    colors = FilterChipDefaults.filterChipColors(
                                        selectedContainerColor = Color(0xFFEAF2FF),
                                        selectedLabelColor     = Color(0xFF0048F8)
                                    )
                                )
                            }

                            // Custom symptom chips (removable)
                            customSymptoms.forEach { symptom ->
                                FilterChip(
                                    selected = true,
                                    onClick  = { customSymptoms.remove(symptom) },
                                    label    = { Text(symptom) },
                                    trailingIcon = {
                                        Icon(
                                            Icons.Default.Close,
                                            contentDescription = "Remove",
                                            modifier = Modifier.size(14.dp)
                                        )
                                    },
                                    colors = FilterChipDefaults.filterChipColors(
                                        selectedContainerColor = Color(0xFFF0FDF4),
                                        selectedLabelColor     = Color(0xFF16A34A)
                                    )
                                )
                            }
                        }

                        // ── Custom Symptom Input Row ──────────────────────────
                        Row(
                            modifier          = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            OutlinedTextField(
                                value         = customSymptomInput,
                                onValueChange = { customSymptomInput = it },
                                label         = { Text("Add custom symptom") },
                                modifier      = Modifier.weight(1f),
                                colors        = OutlinedTextFieldDefaults.colors(
                                    focusedBorderColor = Color(0xFF0048F8),
                                    focusedLabelColor  = Color(0xFF0048F8)
                                ),
                                singleLine = true
                            )
                            FilledIconButton(
                                onClick = {
                                    val trimmed = customSymptomInput.trim()
                                    if (trimmed.isNotEmpty() &&
                                        !customSymptoms.contains(trimmed) &&
                                        !predefinedSymptoms.contains(trimmed)
                                    ) {
                                        customSymptoms.add(trimmed)
                                        // also auto-select it
                                        selectedSymptoms.remove("None")
                                    }
                                    customSymptomInput = ""
                                },
                                colors = IconButtonDefaults.filledIconButtonColors(
                                    containerColor = Color(0xFF0048F8),
                                    contentColor   = Color.White
                                ),
                                modifier = Modifier.size(52.dp)
                            ) {
                                Icon(Icons.Default.Add, contentDescription = "Add symptom")
                            }
                        }
                    }
                }

                // ── Section 5: Notes ─────────────────────────────────────────
                Card(
                    colors    = CardDefaults.cardColors(containerColor = Color.White),
                    elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Text(
                            "Clinical Notes",
                            style      = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color      = Color(0xFF1E1B4B)
                        )

                        OutlinedTextField(
                            value         = notes,
                            onValueChange = { notes = it },
                            label         = { Text("Clinical observation notes") },
                            modifier      = Modifier.fillMaxWidth(),
                            minLines      = 3,
                            colors        = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = Color(0xFF0048F8),
                                focusedLabelColor  = Color(0xFF0048F8)
                            )
                        )
                    }
                }

                // ── Save button ──────────────────────────────────────────────
                Button(
                    onClick = {
                        if (name.isBlank()) {
                            errorMessage = "Please enter patient name"
                            showErrorSnackbar = true
                            return@Button
                        }
                        val age = ageStr.toIntOrNull()
                        if (age == null || age <= 0) {
                            errorMessage = "Please enter a valid age"
                            showErrorSnackbar = true
                            return@Button
                        }
                        val exposure = exposureDurationStr.toFloatOrNull() ?: 0f
                        isLoading = true

                        // Combine predefined + custom symptoms
                        val allSymptoms = (selectedSymptoms + customSymptoms).joinToString(", ")

                        val pId = patientId ?: UUID.randomUUID().toString()
                        val newPatient = Patient(
                            id                   = pId,
                            doctorId             = session?.id ?: "",
                            patientName          = name,
                            patientCode          = "",
                            age                  = age,
                            gender               = gender,
                            occupation           = occupation,
                            smokingStatus        = smokingStatus,
                            alcoholStatus        = alcoholStatus,
                            diabetes             = diabetes,
                            hypertension         = hypertension,
                            exposureDurationYears = exposure,
                            symptoms             = allSymptoms,
                            notes                = notes
                        )
                        analysisViewModel.savePatient(newPatient) { success ->
                            isLoading = false
                            if (success) {
                                // Reload lists in viewmodel
                                session?.id?.let { doctorId ->
                                    analysisViewModel.loadPatients(doctorId)
                                }
                                if (patientId != null && patientId.isNotBlank()) {
                                    onNavigateBack()
                                } else {
                                    onNavigateToUpload(newPatient.id)
                                }
                            } else {
                                errorMessage = "Failed to save patient details"
                                showErrorSnackbar = true
                            }
                        }
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(56.dp)
                        .clip(RoundedCornerShape(12.dp)),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Color(0xFF0048F8),
                        contentColor   = Color.White
                    ),
                    enabled = !isLoading
                ) {
                    if (isLoading) {
                        CircularProgressIndicator(color = Color.White, modifier = Modifier.size(24.dp))
                    } else {
                        Text(
                            text = if (patientId != null) "Save Profile Details" else "Save & Continue to Upload",
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }

            if (showErrorSnackbar) {
                Snackbar(
                    action = {
                        TextButton(onClick = { showErrorSnackbar = false }) {
                            Text("Dismiss", color = Color.White)
                        }
                    },
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .padding(16.dp),
                    containerColor = Color(0xFFEF4444)
                ) {
                    Text(errorMessage, color = Color.White)
                }
            }
        }
    }
}
