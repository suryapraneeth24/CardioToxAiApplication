package com.simats.cardiotoxai.ai

import android.content.Context
import android.util.Log
import com.simats.cardiotoxai.data.models.ClinicalInput
import com.simats.cardiotoxai.data.models.ClinicalReport
import com.simats.cardiotoxai.data.models.SectionScores
import org.tensorflow.lite.Interpreter
import java.io.FileInputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.MappedByteBuffer
import java.nio.channels.FileChannel
import java.time.Instant

/**
 * LiteRT inference engine for arsenic-induced cardiotoxicity risk prediction.
 *
 * Model: arsenic_cardiotoxicity_model.tflite
 * Input:  [1, 9] float32 → [age, gender(0/1), exposure_yrs, blood_arsenic,
 *                            heart_rate, qtc, troponin_i, ck_mb, lvef]
 * Output: [1, N] float32 → overall risk probability (index 0, range 0-1)
 *
 * The overall risk score (0-100) is derived from the model output.
 * Section-wise scores are computed by RiskScoringEngine from clinical rules.
 */
class TFLiteInferenceEngine(private val context: Context) {

    companion object {
        private const val TAG = "TFLiteEngine"
        private const val MODEL_FILE = "arsenic_cardiotoxicity_model.tflite"
        const val MODEL_VERSION = "v1.0"
        private const val INPUT_FEATURES = 9
        private const val FLOAT_SIZE = 4
    }

    private var interpreter: Interpreter? = null

    init {
        try {
            Log.d(TAG, "Initializing LiteRT Interpreter...")
            val options = Interpreter.Options().apply {
                numThreads = 2
            }
            interpreter = Interpreter(loadModelFile(), options)
            Log.i(TAG, "LiteRT Model loaded successfully!")
            logModelInfo()
        } catch (e: Exception) {
            Log.e(TAG, "Failed to load LiteRT model: ${e.message}", e)
        }
    }

    private fun loadModelFile(): MappedByteBuffer {
        Log.d(TAG, "Opening asset file fd for: $MODEL_FILE")
        val assetFileDescriptor = context.assets.openFd(MODEL_FILE)
        val fileInputStream = FileInputStream(assetFileDescriptor.fileDescriptor)
        val fileChannel = fileInputStream.channel
        val startOffset = assetFileDescriptor.startOffset
        val declaredLength = assetFileDescriptor.declaredLength
        Log.d(TAG, "Mapping model file channel: start=$startOffset, len=$declaredLength")
        return fileChannel.map(FileChannel.MapMode.READ_ONLY, startOffset, declaredLength)
    }

    private fun logModelInfo() {
        interpreter?.let { interp ->
            try {
                val inputShape = interp.getInputTensor(0).shape()
                val outputShape = interp.getOutputTensor(0).shape()
                Log.i(TAG, "Model Input shape: ${inputShape.toList()}")
                Log.i(TAG, "Model Output shape: ${outputShape.toList()}")
            } catch (e: Exception) {
                Log.w(TAG, "Failed to query tensor properties: ${e.message}")
            }
        }
    }

    /**
     * Run inference on clinical input and return a full ClinicalReport.
     *
     * @param input Structured clinical measurements
     * @param sectionScores Section-wise scores from RiskScoringEngine (clinical rules)
     * @return Complete ClinicalReport with AI predictions
     */
    fun runInference(
        input: ClinicalInput,
        sectionScores: SectionScores
    ): ClinicalReport {
        Log.d(TAG, "runInference called for Patient: ${input.patientId}")
        val startTime = System.currentTimeMillis()

        val overallScore: Int
        val confidence: Double

        val interp = interpreter
        if (interp != null) {
            val features = input.toFloatArray()
            Log.i(TAG, "Preparing input features: ${features.toList()}")

            // ── Prepare input buffer ──────────────────────────────────────
            val inputBuffer = ByteBuffer.allocateDirect(INPUT_FEATURES * FLOAT_SIZE).apply {
                order(ByteOrder.nativeOrder())
                features.forEach { putFloat(it) }
                rewind()
            }

            // ── Get output tensor shape and allocate output buffer ────────
            val outputShape = interp.getOutputTensor(0).shape()
            val outputSize = outputShape.fold(1) { acc, dim -> acc * dim }
            Log.d(TAG, "Allocating output buffer of size: $outputSize floats")
            val outputBuffer = ByteBuffer.allocateDirect(outputSize * FLOAT_SIZE).apply {
                order(ByteOrder.nativeOrder())
            }

            // ── Run inference ─────────────────────────────────────────────
            try {
                Log.d(TAG, "Executing LiteRT interpreter run...")
                interp.run(inputBuffer, outputBuffer)
                outputBuffer.rewind()

                // First output value is the primary risk probability (0.0 – 1.0)
                val rawProbability = outputBuffer.float.coerceIn(0f, 1f)

                // Scale probability to 0–100 risk score
                val tfliteScore = (rawProbability * 100).toInt().coerceIn(0, 100)

                // Override / floor overall score using the clinical rules
                val ruleScore = RiskScoringEngine.computeOverallScore(sectionScores)
                overallScore = maxOf(tfliteScore, ruleScore)

                // Confidence = certainty of the prediction (distance from 0.5 midpoint)
                // Values near 0 or 1 are high confidence; near 0.5 is low confidence
                confidence = (Math.abs(rawProbability - 0.5f) * 2.0).coerceIn(0.0, 1.0)
                    .let { Math.round(it * 100).toDouble() / 100.0 }

                Log.i(TAG, "Inference successful: rawProb=$rawProbability, tfliteScore=$tfliteScore, ruleScore=$ruleScore, finalScore=$overallScore, confidence=$confidence")
            } catch (e: Exception) {
                Log.e(TAG, "Inference execution error: ${e.message}", e)
                Log.w(TAG, "Falling back to rule-based engine due to exception")
                return fallbackReport(input, sectionScores, startTime)
            }
        } else {
            Log.w(TAG, "Interpreter is null! Using rule-based fallback model")
            return fallbackReport(input, sectionScores, startTime)
        }

        val inferenceTime = System.currentTimeMillis() - startTime
        val riskCategory = scoreToCategory(overallScore)
        val recommendation = generateRecommendation(overallScore, sectionScores)
        Log.i(TAG, "Generated Report: category=$riskCategory, recommendation=$recommendation, time=${inferenceTime}ms")

        return ClinicalReport(
            patientId = input.patientId,
            sectionScores = sectionScores,
            overallRiskScore = overallScore,
            overallRiskCategory = riskCategory,
            confidence = confidence,
            recommendation = recommendation,
            modelVersion = MODEL_VERSION,
            generatedAt = Instant.now().toString(),
            inferenceTimeMs = inferenceTime
        )
    }

    /**
     * Rule-based fallback if TFLite fails. Uses weighted section scores
     * with dominant-section override via RiskScoringEngine.computeOverallScore.
     */
    private fun fallbackReport(
        input: ClinicalInput,
        sectionScores: SectionScores,
        startTime: Long
    ): ClinicalReport {
        Log.d(TAG, "Computing fallback report with dominant-section override...")
        val overallScore = RiskScoringEngine.computeOverallScore(sectionScores)
        val inferenceTime = System.currentTimeMillis() - startTime
        Log.i(TAG, "Computed fallback report: score=$overallScore, time=${inferenceTime}ms")

        return ClinicalReport(
            patientId = input.patientId,
            sectionScores = sectionScores,
            overallRiskScore = overallScore,
            overallRiskCategory = scoreToCategory(overallScore),
            confidence = 0.72,
            recommendation = generateRecommendation(overallScore, sectionScores),
            modelVersion = "$MODEL_VERSION-fallback",
            generatedAt = Instant.now().toString(),
            inferenceTimeMs = inferenceTime
        )
    }

    fun scoreToCategory(score: Int): String = when {
        score < 30  -> "Low"
        score < 60  -> "Moderate"
        score < 80  -> "High"
        else        -> "Critical"
    }

    private fun generateRecommendation(score: Int, sections: SectionScores): String {
        val recs = mutableListOf<String>()
        if (sections.arsenicExposure.riskLevel == "High" || sections.arsenicExposure.riskLevel == "Critical") {
            recs.add("Immediate arsenic exposure reduction and chelation therapy evaluation")
        }
        if (score >= 60) recs.add("Cardiology referral recommended")
        if (sections.cardiacBiomarkers.score >= 40) recs.add("Repeat biomarker panel (Troponin I, CK-MB) in 3 months")
        if (sections.cardiacElectrical.score >= 30) recs.add("Repeat ECG in 3 months to monitor QTc changes")
        if (sections.structuralCardiac.score >= 30) recs.add("Echocardiogram follow-up for LVEF monitoring")
        recs.add("Maintain heart-healthy lifestyle and regular cardiovascular monitoring")
        if (score >= 80) recs.add("Monitor blood pressure and manage cardiovascular risk factors aggressively")
        return recs.joinToString("; ")
    }

    fun close() {
        Log.d(TAG, "Closing interpreter")
        interpreter?.close()
        interpreter = null
    }
}
