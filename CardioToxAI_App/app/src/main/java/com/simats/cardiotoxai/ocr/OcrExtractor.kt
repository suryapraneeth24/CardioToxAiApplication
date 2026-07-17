package com.simats.cardiotoxai.ocr

import android.net.Uri
import android.util.Log
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import com.simats.cardiotoxai.data.models.OcrExtractedValues
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.os.ParcelFileDescriptor
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * OCR Extractor using ML Kit Text Recognition.
 * Processes medical report images and extracts structured clinical values
 * using regex patterns tuned for medical report formats.
 */
class OcrExtractor(private val context: Context) {

    companion object {
        private const val TAG = "OcrExtractor"
    }

    private val recognizer by lazy { TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS) }

    /**
     * Extracts text from an image URI and parses clinical values.
     * Returns OcrExtractedValues with whatever was found (null fields = not found).
     */
    suspend fun extractFromUri(uri: Uri): OcrExtractedValues = withContext(Dispatchers.IO) {
        val values = OcrExtractedValues()
        try {
            if (isPdfUri(uri)) {
                extractFromPdfUri(uri, values)
            } else {
                val inputStream = context.contentResolver.openInputStream(uri)
                val bitmap = BitmapFactory.decodeStream(inputStream)
                inputStream?.close()
                if (bitmap == null) {
                    Log.e(TAG, "Failed to decode bitmap from URI: $uri")
                    return@withContext values
                }
                val image = InputImage.fromBitmap(bitmap, 0)
                val result = Tasks.await(recognizer.process(image))
                val rawText = result.text
                val horizontalText = reconstructHorizontalText(result)
                
                Log.d(TAG, "OCR raw text:\n$rawText")
                Log.d(TAG, "OCR horizontal text:\n$horizontalText")
                
                OcrParser.parseText(rawText, horizontalText, values)
            }
        } catch (e: Exception) {
            Log.e(TAG, "OCR extraction failed: ${e.message}")
        }
        values
    }

    private fun isPdfUri(uri: Uri): Boolean {
        val mimeType = context.contentResolver.getType(uri)
        if (mimeType != null && mimeType.contains("pdf", ignoreCase = true)) {
            return true
        }
        val path = uri.path
        if (path != null && path.contains(".pdf", ignoreCase = true)) {
            return true
        }
        return false
    }

    private fun extractFromPdfUri(uri: Uri, values: OcrExtractedValues) {
        var fileDescriptor: ParcelFileDescriptor? = null
        var renderer: PdfRenderer? = null
        try {
            fileDescriptor = context.contentResolver.openFileDescriptor(uri, "r")
            if (fileDescriptor != null) {
                renderer = PdfRenderer(fileDescriptor)
                val pageCount = renderer.pageCount
                Log.d(TAG, "Parsing PDF with $pageCount pages")
                for (i in 0 until pageCount) {
                    val page = renderer.openPage(i)
                    
                    // Render page to bitmap with 2x scaling for high text clarity
                    val scale = 2.0f
                    val width = (page.width * scale).toInt()
                    val height = (page.height * scale).toInt()
                    
                    val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
                    val canvas = Canvas(bitmap)
                    canvas.drawColor(Color.WHITE)
                    
                    page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                    
                    val image = InputImage.fromBitmap(bitmap, 0)
                    val result = Tasks.await(recognizer.process(image))
                    
                    val rawText = result.text
                    val horizontalText = reconstructHorizontalText(result)
                    
                    Log.d(TAG, "PDF Page ${i+1} raw text:\n$rawText")
                    Log.d(TAG, "PDF Page ${i+1} horizontal text:\n$horizontalText")
                    
                    OcrParser.parseText(rawText, horizontalText, values)
                    page.close()
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "Failed to parse PDF: ${e.message}")
        } finally {
            try { renderer?.close() } catch (ignored: Exception) {}
            try { fileDescriptor?.close() } catch (ignored: Exception) {}
        }
    }

    private fun reconstructHorizontalText(result: com.google.mlkit.vision.text.Text): String {
        val ocrLines = mutableListOf<OcrLine>()
        for (block in result.textBlocks) {
            for (line in block.lines) {
                val box = line.boundingBox
                ocrLines.add(
                    OcrLine(
                        text = line.text,
                        top = box?.top ?: 0,
                        left = box?.left ?: 0,
                        height = box?.height() ?: 20
                    )
                )
            }
        }

        // Sort lines primarily by top (Y) coordinate
        ocrLines.sortBy { it.top }

        // Group lines that are roughly on the same horizontal plane
        val horizontalGroups = mutableListOf<MutableList<OcrLine>>()
        for (line in ocrLines) {
            var added = false
            // Look for an existing group that is close vertically
            for (group in horizontalGroups) {
                val avgTop = group.map { it.top }.average()
                val avgHeight = group.map { it.height }.average()
                val threshold = (avgHeight * 0.75).coerceAtLeast(15.0) // adaptive vertical threshold
                if (Math.abs(line.top - avgTop) <= threshold) {
                    group.add(line)
                    added = true
                    break
                }
            }
            if (!added) {
                horizontalGroups.add(mutableListOf(line))
            }
        }

        // For each group, sort lines from left to right, then join them
        val reconstructedLines = mutableListOf<String>()
        for (group in horizontalGroups) {
            group.sortBy { it.left }
            val joinedText = group.joinToString(" ") { it.text }
            reconstructedLines.add(joinedText)
        }

        return reconstructedLines.joinToString("\n")
    }

    private data class OcrLine(
        val text: String,
        val top: Int,
        val left: Int,
        val height: Int
    )

    /** Merge results from multiple files into one OcrExtractedValues. */
    suspend fun extractFromMultipleUris(uris: List<Uri>): OcrExtractedValues {
        val merged = OcrExtractedValues()
        for (uri in uris) {
            val result = extractFromUri(uri)
            // Merge: only overwrite nulls
            if (merged.heartRate == null) merged.heartRate = result.heartRate
            if (merged.prInterval == null) merged.prInterval = result.prInterval
            if (merged.qrsDuration == null) merged.qrsDuration = result.qrsDuration
            if (merged.qtInterval == null) merged.qtInterval = result.qtInterval
            if (merged.qtc == null) merged.qtc = result.qtc
            if (merged.rhythm == null) merged.rhythm = result.rhythm
            if (merged.bloodArsenic == null) merged.bloodArsenic = result.bloodArsenic
            if (merged.urineArsenic == null) merged.urineArsenic = result.urineArsenic
            if (merged.troponinI == null) merged.troponinI = result.troponinI
            if (merged.troponinT == null) merged.troponinT = result.troponinT
            if (merged.ckMb == null) merged.ckMb = result.ckMb
            if (merged.bnp == null) merged.bnp = result.bnp
            if (merged.lvef == null) merged.lvef = result.lvef
            if (merged.wallMotion == null) merged.wallMotion = result.wallMotion
            if (merged.valveStatus == null) merged.valveStatus = result.valveStatus
        }
        return merged
    }

    fun close() {
        try {
            recognizer.close()
        } catch (ignored: Exception) {}
    }
}
