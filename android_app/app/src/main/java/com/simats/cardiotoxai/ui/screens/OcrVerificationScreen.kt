package com.simats.cardiotoxai.ui.screens

import androidx.compose.animation.animateColorAsState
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.simats.cardiotoxai.data.models.OcrExtractedValues
import com.simats.cardiotoxai.ui.theme.*
import com.simats.cardiotoxai.viewmodel.AnalysisViewModel

// ─── Field descriptor model ───────────────────────────────────────────────────

private enum class FieldType { NUMERIC, TEXT }

private data class FieldDescriptor(
    val key: String,
    val label: String,
    val unit: String,
    val referenceRange: String?,
    val section: VerificationSection,
    val fieldType: FieldType = FieldType.NUMERIC,
    val placeholder: String = ""
)

private enum class VerificationSection(val displayName: String, val icon: androidx.compose.ui.graphics.vector.ImageVector) {
    ECG("ECG", Icons.Filled.Favorite),
    ARSENIC("Arsenic", Icons.Filled.Science),
    BIOMARKERS("Biomarkers", Icons.Filled.Biotech),
    ECHO("Echo", Icons.Filled.MonitorHeart)
}

private val allFields = listOf(
    // ECG
    FieldDescriptor("heartRate",   "Heart Rate",    "BPM",   "60–100",  VerificationSection.ECG),
    FieldDescriptor("prInterval",  "PR Interval",   "ms",    "120–200", VerificationSection.ECG),
    FieldDescriptor("qrsDuration", "QRS Duration",  "ms",    "70–120",  VerificationSection.ECG),
    FieldDescriptor("qtInterval",  "QT Interval",   "ms",    null,      VerificationSection.ECG),
    FieldDescriptor("qtc",         "QTc",           "ms",    "<440",    VerificationSection.ECG),
    FieldDescriptor("rhythm",      "Rhythm",        "",      null,      VerificationSection.ECG,   FieldType.TEXT, "e.g. Sinus Rhythm"),
    // Arsenic
    FieldDescriptor("bloodArsenic",  "Blood Arsenic",  "µg/L", "<10",   VerificationSection.ARSENIC),
    FieldDescriptor("urineArsenic",  "Urine Arsenic",  "µg/L", null,    VerificationSection.ARSENIC),
    // Biomarkers
    FieldDescriptor("troponinI", "Troponin I", "ng/mL", "<0.04", VerificationSection.BIOMARKERS),
    FieldDescriptor("ckMb",      "CK-MB",      "U/L",   "<25",   VerificationSection.BIOMARKERS),
    FieldDescriptor("bnp",       "BNP",        "pg/mL", null,    VerificationSection.BIOMARKERS),
    // Echo
    FieldDescriptor("lvef",        "LVEF",         "%",  "55–70", VerificationSection.ECHO),
    FieldDescriptor("wallMotion",  "Wall Motion",  "",   null,    VerificationSection.ECHO,  FieldType.TEXT, "e.g. Normal"),
    FieldDescriptor("valveStatus", "Valve Status", "",   null,    VerificationSection.ECHO,  FieldType.TEXT, "e.g. No regurgitation")
)

// ─── Screen ──────────────────────────────────────────────────────────────────

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OcrVerificationScreen(
    patientId: String,
    analysisViewModel: AnalysisViewModel,
    onNavigateToAiPrediction: (String) -> Unit,
    onNavigateBack: () -> Unit
) {
    val state by analysisViewModel.state.collectAsState()
    val extracted = state.extractedValues

    // Mutable field map: key → String representation of value (or "")
    val fieldValues = remember(extracted) {
        mutableStateMapOf<String, String>().apply {
            put("heartRate",    extracted.heartRate?.toString() ?: "")
            put("prInterval",   extracted.prInterval?.toString() ?: "")
            put("qrsDuration",  extracted.qrsDuration?.toString() ?: "")
            put("qtInterval",   extracted.qtInterval?.toString() ?: "")
            put("qtc",          extracted.qtc?.toString() ?: "")
            put("rhythm",       extracted.rhythm ?: "")
            put("bloodArsenic", extracted.bloodArsenic?.toString() ?: "")
            put("urineArsenic", extracted.urineArsenic?.toString() ?: "")
            put("troponinI",    extracted.troponinI?.toString() ?: "")
            put("ckMb",         extracted.ckMb?.toString() ?: "")
            put("bnp",          extracted.bnp?.toString() ?: "")
            put("lvef",         extracted.lvef?.toString() ?: "")
            put("wallMotion",   extracted.wallMotion ?: "")
            put("valveStatus",  extracted.valveStatus ?: "")
        }
    }

    // Active tab
    var selectedSection by remember { mutableStateOf(VerificationSection.ECG) }

    // Confirm button state
    val isRunningAi = state.isRunningAi

    // Missing required fields dialog
    var missingFieldsToShow by remember { mutableStateOf<List<String>>(emptyList()) }  

    if (missingFieldsToShow.isNotEmpty()) {
        AlertDialog(
            onDismissRequest = { missingFieldsToShow = emptyList() },
            icon = {
                Icon(
                    Icons.Filled.Warning,
                    contentDescription = null,
                    tint = Color(0xFFF59E0B),
                    modifier = Modifier.size(32.dp)
                )
            },
            title = {
                Text("Required Fields Missing", fontWeight = FontWeight.Bold)
            },
            text = {
                Column {
                    Text(
                        "The following required values are missing. Please enter them manually before running the AI analysis:",
                        fontSize = 14.sp,
                        lineHeight = 20.sp
                    )
                    Spacer(Modifier.height(12.dp))
                    missingFieldsToShow.forEach { field ->
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(vertical = 2.dp)
                        ) {
                            Icon(
                                Icons.Filled.Circle,
                                contentDescription = null,
                                tint = Color(0xFFDC2626),
                                modifier = Modifier.size(8.dp)
                            )
                            Text(field, fontSize = 14.sp, fontWeight = FontWeight.Medium)
                        }
                    }
                }
            },
            confirmButton = {
                Button(onClick = { missingFieldsToShow = emptyList() }) {
                    Text("Fill In Values")
                }
            }
        )
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text(
                            text = "Review Extracted Values",
                            fontWeight = FontWeight.Bold,
                            color = TextPrimary,
                            fontSize = 18.sp
                        )
                        Text(
                            text = "Doctor verification required",
                            fontSize = 12.sp,
                            color = TextSecondary
                        )
                    }
                },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(
                            imageVector = Icons.Filled.ArrowBack,
                            contentDescription = "Back",
                            tint = TextPrimary
                        )
                    }
                },
                actions = {
                    // Completeness badge
                    val filledCount = fieldValues.values.count { it.isNotBlank() }
                    val totalCount = fieldValues.size
                    Surface(
                        shape = RoundedCornerShape(20.dp),
                        color = if (filledCount == totalCount) Color(0xFFD1FAE5) else PrimaryContainer,
                        modifier = Modifier.padding(end = 12.dp)
                    ) {
                        Text(
                            text = "$filledCount/$totalCount",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = if (filledCount == totalCount) Color(0xFF10B981) else Primary,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.White)
            )
        },
        containerColor = Background
    ) { paddingValues ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
        ) {
            // ── Section tabs ───────────────────────────────────────────────
            SectionTabRow(
                selectedSection = selectedSection,
                onSectionSelected = { selectedSection = it },
                fieldValues = fieldValues
            )

            // ── Fields for selected section ────────────────────────────────
            val sectionFields = allFields.filter { it.section == selectedSection }

            Column(
                modifier = Modifier
                    .weight(1f)
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                // Section header
                SectionHeader(section = selectedSection)

                // Info card
                VerificationInfoBanner()

                // Field cards
                sectionFields.forEach { descriptor ->
                    val currentValue = fieldValues[descriptor.key] ?: ""
                    FieldVerificationCard(
                        descriptor = descriptor,
                        value = currentValue,
                        onValueChange = { fieldValues[descriptor.key] = it }
                    )
                }

                Spacer(modifier = Modifier.height(8.dp))
            }

            // ── Bottom action bar ──────────────────────────────────────────
            Surface(
                color = Color.White,
                shadowElevation = 8.dp
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    // Section navigation row
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        val sections = VerificationSection.values()
                        val currentIndex = sections.indexOf(selectedSection)

                        if (currentIndex > 0) {
                            OutlinedButton(
                                onClick = { selectedSection = sections[currentIndex - 1] },
                                modifier = Modifier.weight(1f).height(44.dp),
                                shape = RoundedCornerShape(10.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Filled.ChevronLeft,
                                    contentDescription = null,
                                    modifier = Modifier.size(18.dp)
                                )
                                Text(
                                    text = sections[currentIndex - 1].displayName,
                                    fontSize = 13.sp
                                )
                            }
                        } else {
                            Spacer(modifier = Modifier.weight(1f))
                        }

                        if (currentIndex < sections.lastIndex) {
                            Button(
                                onClick = { selectedSection = sections[currentIndex + 1] },
                                modifier = Modifier.weight(1f).height(44.dp),
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = PrimaryLight)
                            ) {
                                Text(
                                    text = sections[currentIndex + 1].displayName,
                                    fontSize = 13.sp
                                )
                                Icon(
                                    imageVector = Icons.Filled.ChevronRight,
                                    contentDescription = null,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }
                    }

                    // Confirm button
                    Button(
                        onClick = {
                            // Validate required fields before running AI
                            val missing = mutableListOf<String>()
                            if (fieldValues["heartRate"].isNullOrBlank()) missing.add("Heart Rate (ECG)")
                            if (fieldValues["qtc"].isNullOrBlank() && fieldValues["qtInterval"].isNullOrBlank()) missing.add("QTc or QT Interval (ECG)")
                            if (fieldValues["bloodArsenic"].isNullOrBlank()) missing.add("Blood Arsenic (Arsenic)")
                            if (fieldValues["troponinI"].isNullOrBlank()) missing.add("Troponin I (Biomarkers)")
                            if (fieldValues["ckMb"].isNullOrBlank()) missing.add("CK-MB (Biomarkers)")
                            if (fieldValues["lvef"].isNullOrBlank()) missing.add("LVEF (Echo)")

                            if (missing.isNotEmpty()) {
                                missingFieldsToShow = missing
                            } else {
                                val verifiedValues = buildVerifiedValues(fieldValues)
                                analysisViewModel.updateVerifiedValues(verifiedValues)
                                onNavigateToAiPrediction(patientId)
                            }
                        },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(52.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = Primary),
                        enabled = !isRunningAi
                    ) {
                        if (isRunningAi) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(20.dp),
                                color = Color.White,
                                strokeWidth = 2.dp
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("Running AI Analysis…", fontWeight = FontWeight.SemiBold, fontSize = 15.sp)
                        } else {
                            Icon(
                                imageVector = Icons.Filled.Psychology,
                                contentDescription = null,
                                modifier = Modifier.size(20.dp)
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "Confirm & Run AI Analysis",
                                fontWeight = FontWeight.SemiBold,
                                fontSize = 15.sp
                            )
                        }
                    }
                }
            }
        }
    }
}

// ─── Section Tab Row ─────────────────────────────────────────────────────────

@Composable
private fun SectionTabRow(
    selectedSection: VerificationSection,
    onSectionSelected: (VerificationSection) -> Unit,
    fieldValues: Map<String, String>
) {
    Surface(color = Color.White, shadowElevation = 2.dp) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 4.dp),
            horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            VerificationSection.values().forEach { section ->
                val isSelected = section == selectedSection
                val sectionFields = allFields.filter { it.section == section }
                val filledInSection = sectionFields.count { (fieldValues[it.key] ?: "").isNotBlank() }
                val allFilled = filledInSection == sectionFields.size

                val tabContainerColor by animateColorAsState(
                    targetValue = if (isSelected) Primary else Color.Transparent,
                    label = "tabColor"
                )
                val tabContentColor by animateColorAsState(
                    targetValue = if (isSelected) Color.White else TextSecondary,
                    label = "tabContentColor"
                )

                FilterChip(
                    selected = isSelected,
                    onClick = { onSectionSelected(section) },
                    label = {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Icon(
                                imageVector = section.icon,
                                contentDescription = null,
                                modifier = Modifier.size(14.dp)
                            )
                            Text(
                                text = section.displayName,
                                fontSize = 12.sp,
                                fontWeight = if (isSelected) FontWeight.SemiBold else FontWeight.Normal
                            )
                            if (allFilled) {
                                Icon(
                                    imageVector = Icons.Filled.CheckCircle,
                                    contentDescription = "Complete",
                                    modifier = Modifier.size(12.dp),
                                    tint = if (isSelected) Color.White else Color(0xFF10B981)
                                )
                            }
                        }
                    },
                    modifier = Modifier.weight(1f),
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = Primary,
                        selectedLabelColor = Color.White,
                        selectedLeadingIconColor = Color.White
                    )
                )
            }
        }
    }
}

// ─── Section Header ───────────────────────────────────────────────────────────

@Composable
private fun SectionHeader(section: VerificationSection) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Surface(
            shape = RoundedCornerShape(10.dp),
            color = PrimaryContainer
        ) {
            Icon(
                imageVector = section.icon,
                contentDescription = null,
                tint = Primary,
                modifier = Modifier
                    .padding(8.dp)
                    .size(20.dp)
            )
        }
        Column {
            Text(
                text = when (section) {
                    VerificationSection.ECG -> "ECG Report Values"
                    VerificationSection.ARSENIC -> "Blood & Urine Arsenic Levels"
                    VerificationSection.BIOMARKERS -> "Cardiac Biomarker Panel"
                    VerificationSection.ECHO -> "Echocardiography Measurements"
                },
                fontWeight = FontWeight.Bold,
                fontSize = 15.sp,
                color = TextPrimary
            )
            Text(
                text = "Review and correct any extracted values below",
                fontSize = 12.sp,
                color = TextSecondary
            )
        }
    }
}

// ─── Verification Info Banner ─────────────────────────────────────────────────

@Composable
private fun VerificationInfoBanner() {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(10.dp),
        colors = CardDefaults.cardColors(containerColor = Color(0xFFFFF7ED))
    ) {
        Row(
            modifier = Modifier.padding(10.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                imageVector = Icons.Filled.Warning,
                contentDescription = null,
                tint = Color(0xFFF59E0B),
                modifier = Modifier.size(18.dp)
            )
            Text(
                text = "OCR may have errors. Please verify all values before running AI analysis. Empty fields will use default clinical values.",
                fontSize = 11.sp,
                color = Color(0xFF92400E),
                lineHeight = 16.sp
            )
        }
    }
}

// ─── Field Verification Card ──────────────────────────────────────────────────

@Composable
private fun FieldVerificationCard(
    descriptor: FieldDescriptor,
    value: String,
    onValueChange: (String) -> Unit
) {
    val hasValue = value.isNotBlank()

    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            // Label row
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = descriptor.label,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 13.sp,
                        color = TextPrimary
                    )
                    if (descriptor.unit.isNotEmpty()) {
                        Surface(
                            shape = RoundedCornerShape(4.dp),
                            color = SurfaceVariant
                        ) {
                            Text(
                                text = descriptor.unit,
                                fontSize = 11.sp,
                                color = TextSecondary,
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                            )
                        }
                    }
                }

                // OCR status
                if (hasValue) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(3.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Filled.AutoAwesome,
                            contentDescription = null,
                            tint = Primary,
                            modifier = Modifier.size(12.dp)
                        )
                        Text(
                            text = "OCR extracted",
                            fontSize = 10.sp,
                            color = Primary
                        )
                    }
                } else {
                    Text(
                        text = "Enter manually",
                        fontSize = 10.sp,
                        color = TextMuted
                    )
                }
            }

            Spacer(modifier = Modifier.height(8.dp))

            // Input field
            OutlinedTextField(
                value = value,
                onValueChange = onValueChange,
                modifier = Modifier.fillMaxWidth(),
                placeholder = {
                    Text(
                        text = descriptor.placeholder.ifEmpty {
                            if (descriptor.fieldType == FieldType.NUMERIC)
                                "Enter ${descriptor.label.lowercase()}"
                            else
                                "Enter value"
                        },
                        fontSize = 13.sp,
                        color = TextMuted
                    )
                },
                keyboardOptions = KeyboardOptions(
                    keyboardType = if (descriptor.fieldType == FieldType.NUMERIC)
                        KeyboardType.Decimal
                    else
                        KeyboardType.Text
                ),
                singleLine = true,
                shape = RoundedCornerShape(10.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = Primary,
                    unfocusedBorderColor = if (hasValue) Primary.copy(alpha = 0.3f) else CardBorder,
                    focusedContainerColor = Color.White,
                    unfocusedContainerColor = if (hasValue) PrimaryContainer.copy(alpha = 0.3f) else Color.White
                ),
                textStyle = LocalTextStyle.current.copy(
                    fontSize = 14.sp,
                    fontWeight = if (hasValue) FontWeight.Medium else FontWeight.Normal,
                    color = TextPrimary
                ),
                trailingIcon = if (hasValue) {
                    {
                        IconButton(
                            onClick = { onValueChange("") },
                            modifier = Modifier.size(20.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Filled.Close,
                                contentDescription = "Clear",
                                tint = TextMuted,
                                modifier = Modifier.size(16.dp)
                            )
                        }
                    }
                } else null
            )

            // Reference range
            descriptor.referenceRange?.let { range ->
                Spacer(modifier = Modifier.height(6.dp))
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Icon(
                        imageVector = Icons.Filled.Info,
                        contentDescription = null,
                        tint = Color(0xFF10B981),
                        modifier = Modifier.size(12.dp)
                    )
                    Text(
                        text = "Normal range: $range ${descriptor.unit}",
                        fontSize = 11.sp,
                        color = Color(0xFF10B981)
                    )
                }
            }

            // Out-of-range warning (only for numeric fields with a reference range)
            if (hasValue && descriptor.fieldType == FieldType.NUMERIC && descriptor.referenceRange != null) {
                val numericValue = value.toFloatOrNull()
                if (numericValue != null) {
                    val isOutOfRange = checkOutOfRange(descriptor.key, numericValue)
                    if (isOutOfRange) {
                        Spacer(modifier = Modifier.height(4.dp))
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Filled.Warning,
                                contentDescription = null,
                                tint = Color(0xFFF59E0B),
                                modifier = Modifier.size(12.dp)
                            )
                            Text(
                                text = "Value outside normal range — please verify",
                                fontSize = 11.sp,
                                color = Color(0xFFF59E0B)
                            )
                        }
                    }
                }
            }
        }
    }
}

// ─── Helper functions ─────────────────────────────────────────────────────────

/**
 * Returns true if the value is considered clinically out of range for the given field.
 */
private fun checkOutOfRange(key: String, value: Float): Boolean {
    return when (key) {
        "heartRate"   -> value < 60f || value > 100f
        "prInterval"  -> value < 120f || value > 200f
        "qrsDuration" -> value < 70f || value > 120f
        "qtc"         -> value >= 440f
        "bloodArsenic"-> value >= 10f
        "troponinI"   -> value >= 0.04f
        "ckMb"        -> value >= 25f
        "lvef"        -> value < 55f || value > 70f
        else          -> false
    }
}

/**
 * Build an [OcrExtractedValues] from the mutable field state map.
 */
private fun buildVerifiedValues(fieldValues: Map<String, String>): OcrExtractedValues {
    fun float(key: String) = fieldValues[key]?.toFloatOrNull()
    fun str(key: String) = fieldValues[key]?.takeIf { it.isNotBlank() }

    val hr = float("heartRate")
    val qt = float("qtInterval")
    val qtc = float("qtc") ?: if (qt != null && hr != null && hr > 0f) {
        val rr = 60f / hr
        (qt / kotlin.math.sqrt(rr.toDouble())).toFloat()
    } else null

    return OcrExtractedValues(
        heartRate    = hr,
        prInterval   = float("prInterval"),
        qrsDuration  = float("qrsDuration"),
        qtInterval   = qt,
        qtc          = qtc,
        rhythm       = str("rhythm"),
        bloodArsenic = float("bloodArsenic"),
        urineArsenic = float("urineArsenic"),
        troponinI    = float("troponinI"),
        ckMb         = float("ckMb"),
        bnp          = float("bnp"),
        lvef         = float("lvef"),
        wallMotion   = str("wallMotion"),
        valveStatus  = str("valveStatus")
    )
}
