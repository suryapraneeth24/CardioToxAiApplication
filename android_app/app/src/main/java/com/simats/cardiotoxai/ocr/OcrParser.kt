package com.simats.cardiotoxai.ocr

import com.simats.cardiotoxai.data.models.OcrExtractedValues

object OcrParser {
    private const val TAG = "OcrParser"

    private fun logD(tag: String, msg: String) {
        try {
            android.util.Log.d(tag, msg)
        } catch (e: Throwable) {
            println("$tag: $msg")
        }
    }

    /**
     * Parses raw and horizontal text and extracts values into the provided OcrExtractedValues object.
     */
    fun parseText(rawText: String, horizontalText: String, values: OcrExtractedValues) {
        val fullText = horizontalText + "\n" + rawText

        // ── Heart Rate ─────────────────────────────────────────────────────
        values.heartRate = values.heartRate ?: extractFloat(fullText,
            listOf(
                Regex("""(?i)heart\s*rate\s*[:\s=]+(\d{2,3})\s*(?:bpm|b\.p\.m)?"""),
                Regex("""(?i)HR\s*[:\s=]+(\d{2,3})\s*(?:bpm)?"""),
                Regex("""(\d{2,3})\s*bpm""")
            )
        )

        // ── PR Interval ────────────────────────────────────────────────────
        values.prInterval = values.prInterval ?: extractFloat(fullText,
            listOf(
                Regex("""(?i)P[- ]?R\s*(?:interval)?\s*[:\s=]+(\d{2,3})\s*ms?"""),
                Regex("""(?i)PR\s*[:\s=]+(\d{2,3})""")
            )
        )

        // ── QRS Duration ───────────────────────────────────────────────────
        values.qrsDuration = values.qrsDuration ?: extractFloat(fullText,
            listOf(
                Regex("""(?i)QRS\s*(?:duration|width|complex)?\s*[:\s=]+(\d{2,3})\s*ms?"""),
                Regex("""(?i)QRS\s*[:\s=]+(\d{2,3})""")
            )
        )

        // ── QT Interval ─────────────────────────────────────────────────────
        values.qtInterval = values.qtInterval ?: extractFloat(fullText,
            listOf(
                Regex("""(?i)QT\s*(?:interval)?\s*[:\s=]+(\d{3,4})\s*ms?""")
            )
        )

        // ── QTc ────────────────────────────────────────────────────────────
        values.qtc = values.qtc ?: extractFloat(fullText,
            listOf(
                Regex("""(?i)QT[cC](?:[bB]|Bazett)?\s*(?:\([^)]+\))?\s*(?:[A-Za-z\s]+)?\s*[:\s=]+(\d{3,4})\s*ms"""),
                Regex("""(?i)QT[cC]\s*[:\s=]+(\d{3,4})\s*ms?"""),
                Regex("""(?i)corrected\s*QT\s*[:\s=]+(\d{3,4})""")
            )
        )

        // ── Rhythm ──────────────────────────────────────────────────────────
        values.rhythm = values.rhythm ?: extractString(fullText,
            listOf(
                Regex("""(?i)rhythm\s*[:\s]+([A-Za-z\s]+?)(?:\.|,|\n|;)"""),
                Regex("""(?i)(sinus\s*(?:rhythm|tachycardia|bradycardia))"""),
                Regex("""(?i)(atrial\s*fibrillation)""")
            )
        )

        // ── Blood Arsenic ────────────────────────────────────────────────────
        values.bloodArsenic = values.bloodArsenic ?: extractFloat(fullText,
            listOf(
                Regex("""(?i)blood\s*arsenic\s*[:\s=]+([\d.]+)\s*(?:μg/L|ug/L|mcg/L|µg/L|Hg/L|H/L)?"""),
                Regex("""(?i)arsenic\s*\(blood\)\s*[:\s=]+([\d.]+)"""),
                Regex("""(?i)As\s*blood\s*[:\s=]+([\d.]+)"""),
                Regex("""(?i)arsenic\s*(?:\(total\))?\s*in\s*blood\s+([\d.]+)"""),
                Regex("""(?i)arsenic\s*[^0-9\n]{1,40}?\s+([\d.]+)\s*(?:μg/L|ug/L|mcg/L|µg/L|Hg/L|H/L)"""),
                Regex("""(?i)arsenic[:\s]+([\d.]+)\s*(?:μg|ug|mcg)""")
            )
        )

        // ── Urine Arsenic ───────────────────────────────────────────────────
        values.urineArsenic = values.urineArsenic ?: extractFloat(fullText,
            listOf(
                Regex("""(?i)urine\s*arsenic\s*[:\s=]+([\d.]+)\s*(?:μg/L|ug/L|Hg/L|H/L)?"""),
                Regex("""(?i)arsenic\s*\(urine\)\s*[:\s=]+([\d.]+)"""),
                Regex("""(?i)arsenic\s*(?:\(total\))?\s*in\s*urine\s+([\d.]+)"""),
                Regex("""(?i)arsenic\s*[^0-9\n]{1,40}?\s+([\d.]+)\s*(?:μg/g|ug/g|mcg/g|Hg/g|μg/L|ug/L|Hg/L|H/L)""")
            )
        )

        // ── Troponin I ──────────────────────────────────────────────────────
        values.troponinI = values.troponinI ?: extractFloat(fullText,
            listOf(
                Regex("""(?i)troponin\s*[iI1]\s*[:\s=]+([\d.]+)\s*(?:ng/mL|ng/ml|ng\/mL)?"""),
                Regex("""(?i)cTn[Ii]\s*[:\s=]+([\d.]+)"""),
                Regex("""(?i)Tn[Ii]\s*[:\s=]+([\d.]+)""")
            )
        )

        // ── Troponin T ──────────────────────────────────────────────────────
        values.troponinT = values.troponinT ?: extractFloat(fullText,
            listOf(
                Regex("""(?i)troponin\s*[tT]\s*[:\s=]+([\d.]+)\s*(?:ng/mL|ng/ml)?"""),
                Regex("""(?i)cTn[Tt]\s*[:\s=]+([\d.]+)""")
            )
        )

        // ── CK-MB ─────────────────────────────────────────────────────────
        values.ckMb = values.ckMb ?: extractFloat(fullText,
            listOf(
                Regex("""(?i)CK[-\s]?MB\s*[:\s=]+([\d.]+)\s*(?:U/L|IU/L|U/l)?"""),
                Regex("""(?i)creatine\s*kinase\s*MB\s*[:\s=]+([\d.]+)""")
            )
        )

        // ── BNP / NT-proBNP ─────────────────────────────────────────────
        values.bnp = values.bnp ?: extractFloat(fullText,
            listOf(
                Regex("""(?i)BNP\s*[:\s=]+([\d.]+)\s*(?:pg/mL|pg/ml)?"""),
                Regex("""(?i)NT[-\s]?proBNP\s*[:\s=]+([\d.]+)"""),
                Regex("""(?i)B[-\s]?type\s*natriuretic\s*[:\s=]+([\d.]+)""")
            )
        )

        // ── LVEF ─────────────────────────────────────────────────────────
        values.lvef = values.lvef ?: extractFloat(fullText,
            listOf(
                Regex("""(?i)LVEF\s*[:\s=]+([\d.]+)\s*%?"""),
                Regex("""(?i)ejection\s*fraction\s*[:\s=]+([\d.]+)\s*%?"""),
                Regex("""(?i)EF\s*[:\s=]+([\d.]+)\s*%""")
            )
        )

        // ── Wall Motion ───────────────────────────────────────────────────
        values.wallMotion = values.wallMotion ?: extractString(fullText,
            listOf(
                Regex("""(?i)wall\s*motion\s*[:\s]+([A-Za-z\s]+?)(?:\.|,|\n|;)"""),
                Regex("""(?i)(no\s*wall\s*motion\s*abnormality)"""),
                Regex("""(?i)(regional\s*wall\s*motion\s*abnormality)""")
            )
        )

        // ── Valve Status ──────────────────────────────────────────────────
        values.valveStatus = values.valveStatus ?: extractString(fullText,
            listOf(
                Regex("""(?i)mitral\s*valve\s*[:\s]+([A-Za-z\s]+?)(?:\.|,|\n)"""),
                Regex("""(?i)valve\s*[:\s]+([A-Za-z\s]+?)(?:\.|,|\n)""")
            )
        )

        // ── Fallback: ECG Tabular Column Sequence Matching ────────────────
        val hasEcgLabels = fullText.contains("PR Interval", ignoreCase = true) ||
                fullText.contains("QTc", ignoreCase = true) ||
                fullText.contains("QRS Complex", ignoreCase = true) ||
                fullText.contains("QRS Duration", ignoreCase = true)
        
        if (hasEcgLabels) {
            var msValues = extractMsValues(rawText)
            if (msValues.size != 4 && msValues.size != 5) {
                msValues = extractMsValues(horizontalText)
            }
            logD(TAG, "Fallback: Found ms values for ECG: $msValues")
            if (msValues.size == 5) {
                // Sequence order: P Duration, PR Interval, QRS Duration, QT Interval, QTc
                if (values.prInterval == null) {
                    values.prInterval = msValues[1]
                    logD(TAG, "Fallback matched PR Interval: ${msValues[1]}")
                }
                if (values.qrsDuration == null) {
                    values.qrsDuration = msValues[2]
                    logD(TAG, "Fallback matched QRS Duration: ${msValues[2]}")
                }
                if (values.qtInterval == null) {
                    values.qtInterval = msValues[3]
                    logD(TAG, "Fallback matched QT Interval: ${msValues[3]}")
                }
                if (values.qtc == null) {
                    values.qtc = msValues[4]
                    logD(TAG, "Fallback matched QTc: ${msValues[4]}")
                }
            } else if (msValues.size == 4) {
                // Sequence order: PR Interval, QRS Duration, QT Interval, QTc
                if (values.prInterval == null) {
                    values.prInterval = msValues[0]
                    logD(TAG, "Fallback matched PR Interval: ${msValues[0]}")
                }
                if (values.qrsDuration == null) {
                    values.qrsDuration = msValues[1]
                    logD(TAG, "Fallback matched QRS Duration: ${msValues[1]}")
                }
                if (values.qtInterval == null) {
                    values.qtInterval = msValues[2]
                    logD(TAG, "Fallback matched QT Interval: ${msValues[2]}")
                }
                if (values.qtc == null) {
                    values.qtc = msValues[3]
                    logD(TAG, "Fallback matched QTc: ${msValues[3]}")
                }
            }
        }
    }

    private fun extractMsValues(text: String): List<Float> {
        return Regex("""\b(\d{2,4})\s*ms\b""").findAll(text)
            .mapNotNull { it.groupValues[1].toFloatOrNull() }
            .toList()
    }

    private fun extractFloat(text: String, patterns: List<Regex>): Float? {
        for (pattern in patterns) {
            val match = pattern.find(text)
            if (match != null) {
                val value = match.groupValues.getOrNull(1)?.trim()?.toFloatOrNull()
                if (value != null && value > 0f) return value
            }
        }
        return null
    }

    private fun extractString(text: String, patterns: List<Regex>): String? {
        for (pattern in patterns) {
            val match = pattern.find(text)
            if (match != null) {
                val value = match.groupValues.getOrNull(1)?.trim()
                if (!value.isNullOrEmpty()) return value.take(100)
            }
        }
        return null
    }
}
