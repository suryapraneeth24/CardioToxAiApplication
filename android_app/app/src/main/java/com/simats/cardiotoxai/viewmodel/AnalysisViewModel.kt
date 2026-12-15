package com.simats.cardiotoxai.viewmodel

import android.app.Application
import android.net.Uri
import android.content.Context
import java.io.File
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import android.util.Log
import com.simats.cardiotoxai.ai.RiskScoringEngine
import com.simats.cardiotoxai.ai.TFLiteInferenceEngine
import com.simats.cardiotoxai.data.api.ApiClient
import com.simats.cardiotoxai.data.models.*
import com.simats.cardiotoxai.data.repository.PatientRepository
import com.simats.cardiotoxai.data.repository.RecordRepository
import com.simats.cardiotoxai.ocr.OcrExtractor
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.MultipartBody
import okhttp3.RequestBody.Companion.asRequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.UUID
import kotlin.math.sqrt

data class AnalysisState(
    val isOcrProcessing: Boolean = false,
    val isRunningAi: Boolean = false,
    val ocrProgress: Float = 0f,
    val ocrStatus: String = "",
    val extractedValues: OcrExtractedValues = OcrExtractedValues(),
    val clinicalInput: ClinicalInput? = null,
    val report: ClinicalReport? = null,
    val savedRecord: PatientRecord? = null,
    val error: String? = null,
)

class AnalysisViewModel(app: Application) : AndroidViewModel(app) {
    private val patientRepo = PatientRepository()
    private val recordRepo = RecordRepository()
    private val ocrExtractor = OcrExtractor(app)
    private val tfliteEngine = TFLiteInferenceEngine(app)
    private val api = ApiClient.apiService

    companion object {
        private const val TAG = "AnalysisViewModel"
    }

    private val _state = MutableStateFlow(AnalysisState())
    val state: StateFlow<AnalysisState> = _state

    // Shared across screens
    var currentPatient: Patient? = null
    var uploadedFiles: MutableMap<ReportType, UploadedFile> = mutableMapOf()
    var patients: List<Patient> = emptyList()

    // ─── Reset uploaded files (call when switching patients) ───────────────────

    fun resetUploadedFiles() {
        Log.d(TAG, "Resetting uploaded files cache")
        uploadedFiles.clear()
    }

    // ─── OCR Processing ────────────────────────────────────────────────────────

    fun runOcrOnUploadedFiles() {
        viewModelScope.launch {
            Log.d(TAG, "runOcrOnUploadedFiles started. Total files: ${uploadedFiles.size}")
            _state.value = _state.value.copy(isOcrProcessing = true, ocrProgress = 0f, error = null)
            val uris = uploadedFiles.values.map { it.uri }
            val fileNames = uploadedFiles.values.map { it.name }

            val allValues = OcrExtractedValues()
            uris.forEachIndexed { index, uri ->
                val progress = (index.toFloat() / uris.size)
                Log.d(TAG, "Processing file $index/${uris.size}: uri=$uri, progress=$progress")
                _state.value = _state.value.copy(
                    ocrStatus = "Processing ${fileNames.getOrElse(index) { "file ${index+1}" }}...",
                    ocrProgress = progress
                )
                val result = ocrExtractor.extractFromUri(uri)
                Log.d(TAG, "Extracted values from $uri: heartRate=${result.heartRate}, qtc=${result.qtc}, troponinI=${result.troponinI}, bloodArsenic=${result.bloodArsenic}")
                // Merge results
                if (allValues.heartRate == null) allValues.heartRate = result.heartRate
                if (allValues.qtc == null) allValues.qtc = result.qtc
                if (allValues.prInterval == null) allValues.prInterval = result.prInterval
                if (allValues.qrsDuration == null) allValues.qrsDuration = result.qrsDuration
                if (allValues.qtInterval == null) allValues.qtInterval = result.qtInterval
                if (allValues.rhythm == null) allValues.rhythm = result.rhythm
                if (allValues.bloodArsenic == null) allValues.bloodArsenic = result.bloodArsenic
                if (allValues.urineArsenic == null) allValues.urineArsenic = result.urineArsenic
                if (allValues.troponinI == null) allValues.troponinI = result.troponinI
                if (allValues.troponinT == null) allValues.troponinT = result.troponinT
                if (allValues.ckMb == null) allValues.ckMb = result.ckMb
                if (allValues.bnp == null) allValues.bnp = result.bnp
                if (allValues.lvef == null) allValues.lvef = result.lvef
                if (allValues.wallMotion == null) allValues.wallMotion = result.wallMotion
                if (allValues.valveStatus == null) allValues.valveStatus = result.valveStatus
            }

            // Compute QTc via Bazett's formula if not extracted but QT interval and HR are available
            if (allValues.qtc == null && (allValues.qtInterval != null) && (allValues.heartRate != null)) {
                val rr = 60f / allValues.heartRate!! // RR interval in seconds
                val qtcBazett = allValues.qtInterval!! / (sqrt(rr.toDouble()).toFloat() * 1000f) * 1000f
                allValues.qtc = qtcBazett
                Log.d(TAG, "Computed QTc via Bazett: ${qtcBazett}ms (QT=${allValues.qtInterval}, HR=${allValues.heartRate})")
            }

            Log.d(TAG, "OCR extraction complete. Final merged values: heartRate=${allValues.heartRate}, qtc=${allValues.qtc}, troponinI=${allValues.troponinI}, bloodArsenic=${allValues.bloodArsenic}, lvef=${allValues.lvef}")
            _state.value = _state.value.copy(
                isOcrProcessing = false,
                ocrProgress = 1f,
                ocrStatus = "Extraction complete",
                extractedValues = allValues
            )
        }
    }

    // ─── Run AI Prediction ─────────────────────────────────────────────────────

    fun runAiPrediction(
        patientId: String,
        doctorId: String,
        verifiedValues: OcrExtractedValues
    ) {
        Log.i(TAG, "runAiPrediction triggered. patientId=$patientId, doctorId=$doctorId")
        val patient = currentPatient ?: patients.find { it.id == patientId }
        if (patient == null) {
            Log.e(TAG, "runAiPrediction failed: Patient not found! patientId=$patientId")
            _state.value = _state.value.copy(
                isRunningAi = false,
                error = "Analysis failed: Patient details not found"
            )
            return
        }

        // Compute Bazett QTc if only QT Interval + Heart Rate were provided
        if (verifiedValues.qtc == null && verifiedValues.qtInterval != null && verifiedValues.heartRate != null && verifiedValues.heartRate!! > 0f) {
            val rr = 60f / verifiedValues.heartRate!!
            verifiedValues.qtc = verifiedValues.qtInterval!! / sqrt(rr.toDouble()).toFloat()
        }

        // Validate mandatory fields — no silent defaults allowed
        val missingFields = buildList {
            if (verifiedValues.heartRate == null) add("Heart Rate")
            if (verifiedValues.qtc == null) add("QTc")
            if (verifiedValues.bloodArsenic == null) add("Blood Arsenic")
            if (verifiedValues.troponinI == null) add("Troponin I")
            if (verifiedValues.ckMb == null) add("CK-MB")
            if (verifiedValues.lvef == null) add("LVEF")
        }
        if (missingFields.isNotEmpty()) {
            val missing = missingFields.joinToString(", ")
            Log.e(TAG, "runAiPrediction blocked: Missing mandatory fields: $missing")
            _state.value = _state.value.copy(
                isRunningAi = false,
                error = "Cannot run analysis. Missing required values: $missing"
            )
            return
        }

        viewModelScope.launch {
            Log.d(TAG, "Starting prediction task for patient ${patient.patientName} (${patient.id})")
            _state.value = _state.value.copy(isRunningAi = true, error = null)
            try {
                // Build clinical input — all values are guaranteed non-null here
                val input = ClinicalInput(
                    patientId = patient.id,
                    age = patient.age,
                    gender = patient.gender,
                    exposureDurationYears = patient.exposureDurationYears,
                    bloodArsenicUgL = verifiedValues.bloodArsenic!!,
                    heartRateBpm = verifiedValues.heartRate!!,
                    qtcMs = verifiedValues.qtc!!,
                    troponinIngML = verifiedValues.troponinI!!,
                    ckMbUL = verifiedValues.ckMb!!,
                    lvefPercent = verifiedValues.lvef!!
                )
                Log.d(TAG, "Built ClinicalInput: age=${input.age}, gender=${input.gender}, exposure=${input.exposureDurationYears}, bloodArsenic=${input.bloodArsenicUgL}, heartRate=${input.heartRateBpm}, qtc=${input.qtcMs}, troponin=${input.troponinIngML}, ckMb=${input.ckMbUL}, lvef=${input.lvefPercent}")

                // Compute section scores from clinical rules
                Log.d(TAG, "Computing section scores using RiskScoringEngine...")
                val sectionScores = RiskScoringEngine.computeSectionScores(input)
                Log.d(TAG, "Section scores: arsenic=${sectionScores.arsenicExposure.score}, electrical=${sectionScores.cardiacElectrical.score}, biomarkers=${sectionScores.cardiacBiomarkers.score}, structural=${sectionScores.structuralCardiac.score}")

                // Run TFLite model for overall risk score + confidence
                Log.d(TAG, "Invoking TFLiteInferenceEngine...")
                val report = tfliteEngine.runInference(input, sectionScores)
                Log.i(TAG, "Inference completed. Overall Risk: ${report.overallRiskScore} (${report.overallRiskCategory}), confidence=${report.confidence}")

                val recordId = UUID.randomUUID().toString()

                // Upload files to server and collect server file paths
                Log.d(TAG, "Uploading ${uploadedFiles.size} documents to server...")
                val serverFilePaths = mutableMapOf<String, String>()
                uploadedFiles.forEach { (type, file) ->
                    val serverPath = uploadDocumentToServer(
                        context = getApplication(),
                        sourceUri = file.uri,
                        patientId = patient.id,
                        recordId = recordId,
                        docType = type.name,
                        originalName = file.name
                    )
                    if (serverPath != null) {
                        serverFilePaths[type.name] = serverPath
                        Log.i(TAG, "Uploaded ${type.name}: $serverPath")
                    } else {
                        // Fallback: store locally and record local name
                        val localName = "${patient.id}_${recordId}_${type.name}_${file.name}"
                        copyUriToInternalStorage(getApplication(), file.uri, localName)
                        serverFilePaths[type.name] = "local:$localName"
                        Log.w(TAG, "Server upload failed for ${type.name}, stored locally as fallback")
                    }
                }

                // Build and save patient record
                val record = PatientRecord(
                    id = recordId,
                    userId = doctorId,
                    patient = patient,
                    clinicalInput = input,
                    report = report,
                    uploadedFiles = serverFilePaths,
                    createdAt = report.generatedAt
                )
                Log.d(TAG, "Saving patient record: recordId=$recordId, userId=$doctorId")

                val saveResult = recordRepo.saveRecord(record)
                saveResult.fold(
                    onSuccess = {
                        Log.i(TAG, "Patient record successfully saved. Refreshing from backend.")

                        _state.value = _state.value.copy(
                            isRunningAi = false,
                            clinicalInput = input,
                            report = report,
                            savedRecord = record
                        )
                        uploadedFiles.clear()

                        // Refresh from backend — source of truth
                        loadPatients(doctorId)
                        loadRecords(doctorId)
                    },
                    onFailure = { error ->
                        Log.e(TAG, "Failed to save record to database: ${error.message}", error)
                        _state.value = _state.value.copy(
                            isRunningAi = false,
                            error = "Failed to save report: ${error.message}"
                        )
                    }
                )
            } catch (e: Exception) {
                Log.e(TAG, "AI Prediction failed with exception: ${e.message}", e)
                _state.value = _state.value.copy(
                    isRunningAi = false,
                    error = "Analysis failed: ${e.message}"
                )
            }
        }
    }

    // ─── Patient List ──────────────────────────────────────────────────────────

    private val _patientListState = MutableStateFlow<List<Patient>>(emptyList())
    val patientListState: StateFlow<List<Patient>> = _patientListState

    private val _patientListLoading = MutableStateFlow(value = false)
    val patientListLoading: StateFlow<Boolean> = _patientListLoading

    private val _recordsList = MutableStateFlow<List<PatientRecord>>(emptyList())
    val recordsList: StateFlow<List<PatientRecord>> = _recordsList

    fun loadPatients(doctorId: String) {
        viewModelScope.launch {
            _patientListLoading.value = true
            val result = patientRepo.getPatients(doctorId)
            result.fold(
                onSuccess = {
                    _patientListState.value = it
                    patients = it
                },
                onFailure = { Log.e(TAG, "loadPatients failed: ${it.message}") }
            )
            _patientListLoading.value = false
        }
    }

    fun loadRecords(doctorId: String) {
        viewModelScope.launch {
            val result = recordRepo.getRecords(doctorId)
            result.fold(
                onSuccess = { list ->
                    _recordsList.value = list
                    Log.d(TAG, "loadRecords: fetched ${list.size} records from backend")
                },
                onFailure = { Log.e(TAG, "loadRecords failed: ${it.message}") }
            )
        }
    }

    fun savePatient(patient: Patient, onResult: (Boolean) -> Unit) {
        viewModelScope.launch {
            val result = patientRepo.savePatient(patient)
            result.fold(
                onSuccess = { currentPatient = patient; onResult(true) },
                onFailure = { onResult(false) }
            )
        }
    }

    fun deletePatient(patientId: String, doctorId: String) {
        viewModelScope.launch {
            patientRepo.deletePatient(patientId, doctorId)
            loadPatients(doctorId)
        }
    }

    fun deletePatientWithRecords(patientId: String, doctorId: String, deleteRecords: Boolean, associatedRecordIds: List<String>) {
        viewModelScope.launch {
            patientRepo.deletePatient(patientId, doctorId)
            if (deleteRecords) {
                associatedRecordIds.forEach { recordId ->
                    recordRepo.deleteRecord(recordId, doctorId)
                }
            }
            loadPatients(doctorId)
            loadRecords(doctorId)
        }
    }

    fun deleteRecord(recordId: String, doctorId: String) {
        viewModelScope.launch {
            recordRepo.deleteRecord(recordId, doctorId)
            loadRecords(doctorId)
        }
    }

    fun updateVerifiedValues(values: OcrExtractedValues) {
        _state.value = _state.value.copy(extractedValues = values)
    }

    fun clearAnalysisState() {
        _state.value = AnalysisState()
        uploadedFiles.clear()
        currentPatient = null
    }

    // ─── Upload document to PHP server via multipart ───────────────────────────

    private suspend fun uploadDocumentToServer(
        context: Context,
        sourceUri: Uri,
        patientId: String,
        recordId: String,
        docType: String,
        originalName: String
    ): String? {
        return try {
            val inputStream = context.contentResolver.openInputStream(sourceUri) ?: return null
            val tempFile = File(context.cacheDir, "upload_${docType}_$originalName")
            tempFile.outputStream().use { out -> inputStream.copyTo(out) }

            val mimeType = context.contentResolver.getType(sourceUri) ?: "application/octet-stream"
            val requestFile = tempFile.asRequestBody(mimeType.toMediaTypeOrNull())
            val filePart = MultipartBody.Part.createFormData("file", originalName, requestFile)

            val response = api.uploadDocument(
                patientId = patientId.toRequestBody("text/plain".toMediaTypeOrNull()),
                recordId = recordId.toRequestBody("text/plain".toMediaTypeOrNull()),
                docType = docType.toRequestBody("text/plain".toMediaTypeOrNull()),
                file = filePart
            )

            tempFile.delete() // clean up temp file

            if (response.isSuccessful && response.body()?.success == true) {
                response.body()?.filePath
            } else {
                Log.e(TAG, "Server upload failed: ${response.body()?.message}")
                null
            }
        } catch (e: Exception) {
            Log.e(TAG, "uploadDocumentToServer exception: ${e.message}", e)
            null
        }
    }

    // ─── Local file copy fallback ──────────────────────────────────────────────

    private fun copyUriToInternalStorage(context: Context, sourceUri: Uri, targetFileName: String): Boolean {
        return try {
            val destFile = File(context.filesDir, "patient_documents/$targetFileName")
            destFile.parentFile?.mkdirs()
            context.contentResolver.openInputStream(sourceUri)?.use { input ->
                destFile.outputStream().use { output -> input.copyTo(output) }
            }
            Log.i(TAG, "Locally cached: ${destFile.absolutePath}")
            true
        } catch (e: Exception) {
            Log.e(TAG, "Local cache failed: ${e.message}", e)
            false
        }
    }

    override fun onCleared() {
        super.onCleared()
        ocrExtractor.close()
        tfliteEngine.close()
    }
}
