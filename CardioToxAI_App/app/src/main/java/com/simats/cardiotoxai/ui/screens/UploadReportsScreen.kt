package com.simats.cardiotoxai.ui.screens

import android.content.Context
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import com.simats.cardiotoxai.data.models.ReportType
import com.simats.cardiotoxai.data.models.UploadedFile
import com.simats.cardiotoxai.ui.theme.*
import com.simats.cardiotoxai.viewmodel.AnalysisViewModel
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.pdf.PdfRenderer
import android.os.ParcelFileDescriptor
import androidx.core.content.FileProvider
import java.io.File

// ─── Relevance keywords per report type ──────────────────────────────────────

private val reportKeywords = mapOf(
    ReportType.ECG to listOf(
        "heart rate", "qtc", "qrs", "pr interval", "rhythm", "sinus", "ecg", "ekg",
        "bpm", " ms", "p duration", "qt interval", "arrhythmia", "atrial", "ventricular",
        "waveform", "conduction", "bradycardia", "tachycardia"
    ),
    ReportType.BLOOD_ARSENIC to listOf(
        "arsenic", "ug/l", "µg/l", "mcg/l", "blood", "heavy metal", "toxicology",
        "element", "serum", "arsenic level", "blood arsenic", "trace metal"
    ),
    ReportType.CARDIAC_BIOMARKER to listOf(
        "troponin", "ck-mb", "ck mb", "bnp", "nt-probnp", "biomarker", "cardiac",
        "ng/ml", "u/l", "creatine kinase", "myoglobin", "b-type natriuretic", "infarction"
    ),
    ReportType.ECHOCARDIOGRAPHY to listOf(
        "lvef", "ejection fraction", "echo", "wall motion", "mitral", "aortic",
        "ventricle", "atrium", "systolic", "diastolic", "regurgitation", "stenosis",
        "pericardial", "left ventricular", "right ventricular"
    )
)

private const val REQUIRED_KEYWORD_MATCHES = 2

// ─── Data class to drive each upload card ────────────────────────────────────

private data class ReportCardConfig(
    val type: ReportType,
    val icon: ImageVector,
    val accentColor: Color,
    val bgColor: Color
)

private val reportCardConfigs = listOf(
    ReportCardConfig(
        type = ReportType.ECG,
        icon = Icons.Filled.Favorite,
        accentColor = Color(0xFFEF4444),
        bgColor = Color(0xFFFEE2E2)
    ),
    ReportCardConfig(
        type = ReportType.BLOOD_ARSENIC,
        icon = Icons.Filled.Science,
        accentColor = Color(0xFF0048F8),
        bgColor = Color(0xFFEAF2FF)
    ),
    ReportCardConfig(
        type = ReportType.CARDIAC_BIOMARKER,
        icon = Icons.Filled.Biotech,
        accentColor = Color(0xFF3B82F6),
        bgColor = Color(0xFFDBEAFE)
    ),
    ReportCardConfig(
        type = ReportType.ECHOCARDIOGRAPHY,
        icon = Icons.Filled.MonitorHeart,
        accentColor = Color(0xFF10B981),
        bgColor = Color(0xFFD1FAE5)
    )
)

// ─── Screen ──────────────────────────────────────────────────────────────────

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun UploadReportsScreen(
    patientId: String,
    analysisViewModel: AnalysisViewModel,
    onNavigateToOcrProcessing: (String) -> Unit,
    onNavigateBack: () -> Unit
) {
    val context = LocalContext.current

    // Reset uploaded files whenever we arrive for a different (or fresh) patient
    LaunchedEffect(patientId) {
        // Only reset if the current patient has changed
        val currentPatientId = analysisViewModel.currentPatient?.id
        if (currentPatientId != null && currentPatientId != patientId) {
            analysisViewModel.resetUploadedFiles()
        }
    }

    // Local state to trigger recomposition when uploadedFiles map changes
    var uploadedFilesState by remember { mutableStateOf(analysisViewModel.uploadedFiles.toMap()) }

    // Relevance warning dialog state
    var relevanceWarningForType by remember { mutableStateOf<ReportType?>(null) }
    var pendingUri by remember { mutableStateOf<Uri?>(null) }
    var pendingFileName by remember { mutableStateOf("") }
    var pendingFileSize by remember { mutableStateOf(0L) }

    // Upload option chooser (Gallery/Files vs Camera)
    var showUploadChooserForType by remember { mutableStateOf<ReportType?>(null) }
    var pendingCameraUri by remember { mutableStateOf<Uri?>(null) }
    var activeUploadType by remember { mutableStateOf<ReportType?>(null) }

    // Camera capture launcher
    val cameraLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.TakePicture()
    ) { success: Boolean ->
        if (success && pendingCameraUri != null && activeUploadType != null) {
            val uri = pendingCameraUri!!
            val fileName = "captured_${activeUploadType!!.name.lowercase()}_${System.currentTimeMillis()}.jpg"
            val fileSize = try {
                context.contentResolver.openInputStream(uri)?.use { it.available().toLong() } ?: 0L
            } catch (_: Exception) { 0L }

            pendingUri = uri
            pendingFileName = fileName
            pendingFileSize = if (fileSize > 0) fileSize else 1024L
            relevanceWarningForType = activeUploadType
        }
    }

    // Helper to launch camera action
    val launchCameraAction = { reportType: ReportType ->
        try {
            val docDir = File(context.filesDir, "patient_documents")
            if (!docDir.exists()) {
                docDir.mkdirs()
            }
            val tempFile = File.createTempFile("camera_capture_", ".jpg", docDir)
            val captureUri = FileProvider.getUriForFile(
                context,
                "${context.packageName}.fileprovider",
                tempFile
            )
            pendingCameraUri = captureUri
            activeUploadType = reportType
            cameraLauncher.launch(captureUri)
        } catch (e: Exception) {
            android.util.Log.e("UploadReports", "Failed to launch camera: ${e.message}", e)
        }
    }

    // Permission launcher for Camera
    val cameraPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { isGranted: Boolean ->
        if (isGranted) {
            activeUploadType?.let { launchCameraAction(it) }
        } else {
            android.widget.Toast.makeText(
                context,
                "Camera permission is required to capture photos.",
                android.widget.Toast.LENGTH_LONG
            ).show()
        }
    }

    // We need one launcher per ReportType
    val launchers = reportCardConfigs.associate { config ->
        config.type to rememberLauncherForActivityResult(
            contract = ActivityResultContracts.OpenDocument()
        ) { uri: Uri? ->
            if (uri != null) {
                // Persist read permission so we can process later
                try {
                    context.contentResolver.takePersistableUriPermission(
                        uri,
                        android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION
                    )
                } catch (_: Exception) { /* non-fatal */ }

                val fileName = resolveFileName(context, uri) ?: "file_${config.type.name.lowercase()}"
                val fileSize = resolveFileSize(context, uri)

                // Store as pending; do quick relevance check
                pendingUri = uri
                pendingFileName = fileName
                pendingFileSize = fileSize

                // Quick OCR keyword scan for relevance (runs on background thread via LaunchedEffect)
                relevanceWarningForType = config.type
            }
        }
    }

    // Relevance check effect: runs whenever a new file is pending
    if (relevanceWarningForType != null && pendingUri != null) {
        val typeForCheck = relevanceWarningForType!!
        val uriForCheck = pendingUri!!
        val nameForCheck = pendingFileName
        val sizeForCheck = pendingFileSize

        // State to hold the check result
        var checkComplete by remember { mutableStateOf(false) }
        var isRelevant by remember { mutableStateOf(true) }
        var isChecking by remember { mutableStateOf(true) }

        LaunchedEffect(uriForCheck, typeForCheck) {
            isChecking = true
            isRelevant = checkDocumentRelevance(context, uriForCheck, typeForCheck)
            isChecking = false
            checkComplete = true
        }

        if (!isChecking && checkComplete) {
            if (isRelevant) {
                // Accept the file immediately
                val uploadedFile = UploadedFile(
                    type = typeForCheck,
                    name = nameForCheck,
                    uri = uriForCheck,
                    sizeBytes = sizeForCheck
                )
                analysisViewModel.uploadedFiles[typeForCheck] = uploadedFile
                uploadedFilesState = analysisViewModel.uploadedFiles.toMap()
                relevanceWarningForType = null
                pendingUri = null
            } else {
                // Show restriction dialog
                AlertDialog(
                    onDismissRequest = {
                        relevanceWarningForType = null
                        pendingUri = null
                    },
                    icon = {
                        Icon(
                            Icons.Filled.Cancel,
                            contentDescription = null,
                            tint = Color(0xFFEF4444),
                            modifier = Modifier.size(32.dp)
                        )
                    },
                    title = {
                        Text(
                            "Document Upload Restricted",
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFFEF4444)
                        )
                    },
                    text = {
                        Text(
                            "This document does not match the requirements for a ${typeForCheck.displayName} report. " +
                            "It does not contain the expected clinical keywords.\n\n" +
                            "To ensure safety and accurate AI risk calculation, you cannot upload this file. " +
                            "Please select or capture the correct report to proceed.",
                            fontSize = 14.sp,
                            lineHeight = 20.sp
                        )
                    },
                    confirmButton = {
                        Button(
                            onClick = {
                                relevanceWarningForType = null
                                pendingUri = null
                                showUploadChooserForType = typeForCheck
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = Primary)
                        ) {
                            Text("Upload Correct File", fontWeight = FontWeight.SemiBold)
                        }
                    },
                    dismissButton = {
                        OutlinedButton(
                            onClick = {
                                relevanceWarningForType = null
                                pendingUri = null
                            }
                        ) {
                            Text("Cancel")
                        }
                    }
                )
            }
        }
    }

    // Camera vs Files Selection Dialog
    if (showUploadChooserForType != null) {
        val reportType = showUploadChooserForType!!
        AlertDialog(
            onDismissRequest = { showUploadChooserForType = null },
            title = {
                Text(
                    text = "Upload ${reportType.displayName}",
                    fontWeight = FontWeight.Bold,
                    fontSize = 18.sp
                )
            },
            text = {
                Column(
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = "Choose an option to upload the report:",
                        fontSize = 14.sp,
                        color = TextSecondary
                    )
                    
                    // Button 1: Gallery / Files
                    Button(
                        onClick = {
                            showUploadChooserForType = null
                            launchers[reportType]?.launch(arrayOf("image/*", "application/pdf"))
                        },
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = Primary)
                    ) {
                        Icon(
                            imageVector = Icons.Filled.AttachFile,
                            contentDescription = null,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text("Choose from Gallery / Files", fontWeight = FontWeight.SemiBold)
                    }

                    // Button 2: Camera Capture
                    OutlinedButton(
                        onClick = {
                            showUploadChooserForType = null
                            activeUploadType = reportType
                            
                            val hasCameraPermission = androidx.core.content.ContextCompat.checkSelfPermission(
                                context,
                                android.Manifest.permission.CAMERA
                            ) == android.content.pm.PackageManager.PERMISSION_GRANTED
                            
                            if (hasCameraPermission) {
                                launchCameraAction(reportType)
                            } else {
                                cameraPermissionLauncher.launch(android.Manifest.permission.CAMERA)
                            }
                        },
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        shape = RoundedCornerShape(10.dp),
                        border = BorderStroke(1.dp, Primary),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = Primary)
                    ) {
                        Icon(
                            imageVector = Icons.Filled.PhotoCamera,
                            contentDescription = null,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text("Capture from Camera", fontWeight = FontWeight.SemiBold)
                    }
                }
            },
            confirmButton = {},
            dismissButton = {
                TextButton(onClick = { showUploadChooserForType = null }) {
                    Text("Cancel", color = TextSecondary)
                }
            }
        )
    }

    // ALL 4 reports are now mandatory
    val allFourUploaded = ReportType.values().all { uploadedFilesState.containsKey(it) }
    val uploadCount = uploadedFilesState.size
    val totalCount = reportCardConfigs.size

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text(
                            text = "Upload Reports",
                            fontWeight = FontWeight.Bold,
                            color = TextPrimary,
                            fontSize = 18.sp
                        )
                        Text(
                            text = "All 4 reports required for analysis",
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
                    // Progress badge
                    Surface(
                        shape = RoundedCornerShape(20.dp),
                        color = if (allFourUploaded) Color(0xFFD1FAE5) else PrimaryContainer,
                        modifier = Modifier.padding(end = 12.dp)
                    ) {
                        Text(
                            text = "$uploadCount / $totalCount",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = if (allFourUploaded) Color(0xFF10B981) else Primary,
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
            // ── Upload progress indicator ──────────────────────────────────
            LinearProgressIndicator(
                progress = { uploadCount.toFloat() / totalCount.toFloat() },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(4.dp),
                color = if (allFourUploaded) Color(0xFF10B981) else Primary,
                trackColor = CardBorder
            )

            // ── Scrollable content ─────────────────────────────────────────
            Column(
                modifier = Modifier
                    .weight(1f)
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                // Info banner
                InfoBanner(uploadCount = uploadCount, allDone = allFourUploaded)

                Spacer(modifier = Modifier.height(4.dp))

                // Report cards
                reportCardConfigs.forEach { config ->
                    val uploadedFile = uploadedFilesState[config.type]
                    ReportUploadCard(
                        config = config,
                        uploadedFile = uploadedFile,
                        onSelectFile = {
                            showUploadChooserForType = config.type
                        },
                        onRemoveFile = {
                            analysisViewModel.uploadedFiles.remove(config.type)
                            uploadedFilesState = analysisViewModel.uploadedFiles.toMap()
                        }
                    )
                }

                Spacer(modifier = Modifier.height(8.dp))
            }

            // ── Bottom CTA ─────────────────────────────────────────────────
            Surface(
                color = Color.White,
                shadowElevation = 8.dp
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    when {
                        allFourUploaded -> Text(
                            text = "✓ All 4 reports uploaded — ready to analyse",
                            fontSize = 12.sp,
                            color = Color(0xFF10B981),
                            fontWeight = FontWeight.Medium
                        )
                        uploadCount == 0 -> Text(
                            text = "Upload all 4 reports to proceed with AI analysis",
                            fontSize = 12.sp,
                            color = TextMuted
                        )
                        else -> Text(
                            text = "$uploadCount of $totalCount reports selected — ${totalCount - uploadCount} remaining",
                            fontSize = 12.sp,
                            color = Color(0xFFF59E0B),
                            fontWeight = FontWeight.Medium
                        )
                    }

                    Button(
                        onClick = { onNavigateToOcrProcessing(patientId) },
                        enabled = allFourUploaded,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(52.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = Primary,
                            disabledContainerColor = CardBorder
                        )
                    ) {
                        Icon(
                            imageVector = Icons.Filled.DocumentScanner,
                            contentDescription = null,
                            modifier = Modifier.size(20.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = if (allFourUploaded) "Continue to OCR Processing" else "Upload All 4 Reports to Continue",
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 15.sp
                        )
                    }
                }
            }
        }
    }
}

// ─── Document Relevance Check (suspend) ───────────────────────────────────────

private suspend fun checkDocumentRelevance(
    context: Context,
    uri: Uri,
    reportType: ReportType
): Boolean {
    return try {
        val mimeType = context.contentResolver.getType(uri) ?: ""
        var ocrText = ""

        if (mimeType.startsWith("image/") || mimeType.equals("image/jpeg", ignoreCase = true) || mimeType.equals("image/png", ignoreCase = true)) {
            val image = InputImage.fromFilePath(context, uri)
            val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
            ocrText = suspendCancellableCoroutine { cont ->
                recognizer.process(image)
                    .addOnSuccessListener { result -> 
                        recognizer.close()
                        cont.resume(result.text.lowercase()) 
                    }
                    .addOnFailureListener { 
                        recognizer.close()
                        cont.resume("") 
                    }
            }
        } else if (mimeType.contains("pdf", ignoreCase = true) || uri.path?.endsWith(".pdf", ignoreCase = true) == true) {
            // For PDFs: Render the first page to a bitmap and run ML Kit OCR on it
            var fileDescriptor: ParcelFileDescriptor? = null
            var renderer: PdfRenderer? = null
            try {
                fileDescriptor = context.contentResolver.openFileDescriptor(uri, "r")
                if (fileDescriptor != null) {
                    renderer = PdfRenderer(fileDescriptor)
                    if (renderer.pageCount > 0) {
                        val page = renderer.openPage(0) // Check first page
                        val scale = 2.0f
                        val width = (page.width * scale).toInt()
                        val height = (page.height * scale).toInt()
                        
                        val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
                        val canvas = Canvas(bitmap)
                        canvas.drawColor(android.graphics.Color.WHITE)
                        
                        page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                        
                        val image = InputImage.fromBitmap(bitmap, 0)
                        val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
                        ocrText = suspendCancellableCoroutine { cont ->
                            recognizer.process(image)
                                .addOnSuccessListener { result -> 
                                    recognizer.close()
                                    cont.resume(result.text.lowercase()) 
                                }
                                .addOnFailureListener { 
                                    recognizer.close()
                                    cont.resume("") 
                                }
                        }
                        page.close()
                    }
                }
            } finally {
                try { renderer?.close() } catch (_: Exception) {}
                try { fileDescriptor?.close() } catch (_: Exception) {}
            }
        }

        // If OCR didn't extract any text, fallback to filename keyword check
        if (ocrText.isBlank()) {
            val fileName = resolveFileName(context, uri) ?: ""
            ocrText = fileName.lowercase()
        }

        val keywords = reportKeywords[reportType] ?: return true
        val matchCount = keywords.count { keyword -> ocrText.contains(keyword.lowercase()) }
        matchCount >= REQUIRED_KEYWORD_MATCHES
    } catch (e: Exception) {
        // If relevance check fails, allow the file (don't block on technical error)
        true
    }
}

// ─── Info Banner ─────────────────────────────────────────────────────────────

@Composable
private fun InfoBanner(uploadCount: Int, allDone: Boolean) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(
            containerColor = if (allDone) Color(0xFFD1FAE5) else Color(0xFFEAF2FF)
        ),
        border = BorderStroke(1.dp, if (allDone) Color(0xFF6EE7B7) else Color(0xFFD0E1FF))
    ) {
        Row(
            modifier = Modifier.padding(12.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                imageVector = if (allDone) Icons.Filled.CheckCircle else Icons.Filled.Info,
                contentDescription = null,
                tint = if (allDone) Color(0xFF10B981) else Primary,
                modifier = Modifier.size(20.dp)
            )
            Column {
                Text(
                    text = if (allDone) "All Reports Ready" else "All 4 Reports Required",
                    fontWeight = FontWeight.SemiBold,
                    color = if (allDone) Color(0xFF065F46) else Primary,
                    fontSize = 13.sp
                )
                Text(
                    text = if (allDone)
                        "All documents uploaded. Each file will be checked for document type relevance."
                    else
                        "Upload ECG, Blood Arsenic, Cardiac Biomarker, and Echo reports. Each file is validated for category relevance.",
                    fontSize = 12.sp,
                    color = if (allDone) Color(0xFF047857) else TextSecondary,
                    lineHeight = 16.sp
                )
            }
        }
    }
}

// ─── Individual Upload Card ───────────────────────────────────────────────────

@Composable
private fun ReportUploadCard(
    config: ReportCardConfig,
    uploadedFile: UploadedFile?,
    onSelectFile: () -> Unit,
    onRemoveFile: () -> Unit
) {
    val isUploaded = uploadedFile != null

    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        border = BorderStroke(
            width = if (isUploaded) 2.dp else 1.dp,
            color = if (isUploaded) config.accentColor.copy(alpha = 0.5f) else CardBorder
        ),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            // Header row: icon + title + status badge
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    // Icon circle
                    Box(
                        modifier = Modifier
                            .size(44.dp)
                            .clip(CircleShape)
                            .background(config.bgColor),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = config.icon,
                            contentDescription = null,
                            tint = config.accentColor,
                            modifier = Modifier.size(24.dp)
                        )
                    }

                    Column {
                        Text(
                            text = config.type.displayName,
                            fontWeight = FontWeight.SemiBold,
                            color = TextPrimary,
                            fontSize = 14.sp
                        )
                        Text(
                            text = config.type.description,
                            color = TextSecondary,
                            fontSize = 12.sp
                        )
                        // Required badge
                        Surface(
                            shape = RoundedCornerShape(4.dp),
                            color = if (isUploaded) Color(0xFFD1FAE5) else Color(0xFFFEE2E2)
                        ) {
                            Text(
                                text = if (isUploaded) "✓ Uploaded" else "Required",
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Medium,
                                color = if (isUploaded) Color(0xFF10B981) else Color(0xFFDC2626),
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                            )
                        }
                    }
                }

                // Status badge
                if (isUploaded) {
                    Surface(
                        shape = CircleShape,
                        color = Color(0xFFD1FAE5)
                    ) {
                        Icon(
                            imageVector = Icons.Filled.CheckCircle,
                            contentDescription = "Uploaded",
                            tint = Color(0xFF10B981),
                            modifier = Modifier
                                .padding(4.dp)
                                .size(20.dp)
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(12.dp))

            // File info or pick button
            AnimatedVisibility(
                visible = isUploaded,
                enter = fadeIn() + slideInVertically()
            ) {
                if (uploadedFile != null) {
                    FileInfoRow(
                        file = uploadedFile,
                        accentColor = config.accentColor,
                        onRemove = onRemoveFile
                    )
                }
            }

            AnimatedVisibility(visible = !isUploaded) {
                OutlinedButton(
                    onClick = onSelectFile,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(44.dp),
                    shape = RoundedCornerShape(10.dp),
                    border = BorderStroke(1.dp, config.accentColor),
                    colors = ButtonDefaults.outlinedButtonColors(
                        contentColor = config.accentColor
                    )
                ) {
                    Icon(
                        imageVector = Icons.Filled.AttachFile,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "Select File",
                        fontWeight = FontWeight.Medium,
                        fontSize = 14.sp
                    )
                }
            }

            // If uploaded, show a "Change File" option
            if (isUploaded) {
                Spacer(modifier = Modifier.height(8.dp))
                TextButton(
                    onClick = onSelectFile,
                    modifier = Modifier.fillMaxWidth(),
                    contentPadding = PaddingValues(vertical = 0.dp)
                ) {
                    Icon(
                        imageVector = Icons.Filled.SwapHoriz,
                        contentDescription = null,
                        modifier = Modifier.size(16.dp),
                        tint = TextMuted
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = "Change file",
                        fontSize = 12.sp,
                        color = TextMuted
                    )
                }
            }
        }
    }
}

// ─── File Info Row (shown after upload) ──────────────────────────────────────

@Composable
private fun FileInfoRow(
    file: UploadedFile,
    accentColor: Color,
    onRemove: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(8.dp))
            .background(accentColor.copy(alpha = 0.06f))
            .padding(horizontal = 12.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.weight(1f)
        ) {
            Icon(
                imageVector = if (file.name.endsWith(".pdf", ignoreCase = true))
                    Icons.Filled.PictureAsPdf else Icons.Filled.Image,
                contentDescription = null,
                tint = accentColor,
                modifier = Modifier.size(20.dp)
            )
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = file.name,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Medium,
                    color = TextPrimary,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = formatFileSize(file.sizeBytes),
                    fontSize = 11.sp,
                    color = TextSecondary
                )
            }
        }
        IconButton(
            onClick = onRemove,
            modifier = Modifier.size(32.dp)
        ) {
            Icon(
                imageVector = Icons.Filled.Close,
                contentDescription = "Remove file",
                tint = TextMuted,
                modifier = Modifier.size(16.dp)
            )
        }
    }
}

// ─── Helper functions ─────────────────────────────────────────────────────────

private fun resolveFileName(context: android.content.Context, uri: Uri): String? {
    return try {
        context.contentResolver.query(uri, null, null, null, null)?.use { cursor ->
            val nameIndex = cursor.getColumnIndex(android.provider.OpenableColumns.DISPLAY_NAME)
            if (cursor.moveToFirst() && nameIndex >= 0) cursor.getString(nameIndex) else null
        }
    } catch (_: Exception) { null }
}

private fun resolveFileSize(context: android.content.Context, uri: Uri): Long {
    return try {
        context.contentResolver.query(uri, null, null, null, null)?.use { cursor ->
            val sizeIndex = cursor.getColumnIndex(android.provider.OpenableColumns.SIZE)
            if (cursor.moveToFirst() && sizeIndex >= 0) cursor.getLong(sizeIndex) else 0L
        } ?: 0L
    } catch (_: Exception) { 0L }
}

private fun formatFileSize(bytes: Long): String {
    return when {
        bytes < 1024 -> "$bytes B"
        bytes < 1024 * 1024 -> "${bytes / 1024} KB"
        else -> String.format("%.1f MB", bytes / (1024.0 * 1024.0))
    }
}
