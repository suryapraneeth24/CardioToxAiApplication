package com.simats.cardiotoxai.ai

import com.simats.cardiotoxai.data.models.ClinicalInput
import com.simats.cardiotoxai.data.models.SectionScore
import com.simats.cardiotoxai.data.models.SectionScores

/**
 * Rule-based clinical scoring engine.
 * Computes section-wise risk scores from medical reference ranges.
 *
 * Overall score formula:
 *  - Each section has a base weighted contribution
 *  - If ANY single section is Critical (score >= 80), overall = max(weightedAvg, sectionMax * 0.85)
 *    ensuring a single critical biomarker cannot be diluted by normal values elsewhere.
 *
 * Reference ranges:
 *  - Blood Arsenic: <10 µg/L = Normal, 10–35 = Elevated, >35 = High, >100 = Critical
 *  - QTc: <440ms = Normal, 440–460 = Mildly Prolonged, >500ms = Severe
 *  - Troponin I: <0.04 ng/mL = Normal, 0.04–0.10 = Borderline, >0.10 = Elevated
 *  - CK-MB: 0–25 U/L = Normal, 25–50 = Elevated, >50 = High
 *  - LVEF: >55% = Normal, 45–55 = Mildly Reduced, <40% = Severely Reduced
 */
object RiskScoringEngine {

    fun computeSectionScores(input: ClinicalInput): SectionScores {
        return SectionScores(
            arsenicExposure    = computeArsenicScore(input),
            cardiacElectrical  = computeCardiacElectricalScore(input),
            cardiacBiomarkers  = computeBiomarkerScore(input),
            structuralCardiac  = computeStructuralScore(input)
        )
    }

    // ─── Arsenic Exposure Score ───────────────────────────────────────────────

    private fun computeArsenicScore(input: ClinicalInput): SectionScore {
        val arsenic = input.bloodArsenicUgL
        val exposureYrs = input.exposureDurationYears

        // Primary arsenic component (0–80 points)
        val arsenicComponent = when {
            arsenic < 10f  -> 10 + (arsenic / 10f * 10).toInt()            // Normal: 10–20
            arsenic < 35f  -> 30 + ((arsenic - 10f) / 25f * 30).toInt()   // Elevated: 30–60
            arsenic < 100f -> 60 + ((arsenic - 35f) / 65f * 20).toInt()   // High: 60–80
            else           -> 80 + ((arsenic - 100f).coerceAtMost(50f) / 50f * 20).toInt() // Critical: 80–100
        }

        // Exposure duration modifier (0–20 extra points) - only added if blood arsenic is elevated (>= 10 ug/L)
        val durationModifier = when {
            arsenic < 10f     -> 0
            exposureYrs < 2f  -> 0
            exposureYrs < 5f  -> 5
            exposureYrs < 10f -> 10
            exposureYrs < 20f -> 15
            else              -> 20
        }

        val score = (arsenicComponent + durationModifier).coerceIn(0, 100)
        val riskLevel = scoreToRiskLevel(score)

        val basis = buildString {
            val ratio = arsenic / 10f
            append("Blood arsenic ${String.format("%.1f", ratio)}x above reference range")
            if (exposureYrs >= 5f) append("; ${exposureYrs.toInt()}yr cumulative exposure")
            if (riskLevel == "Critical") append("; chelation therapy evaluation needed")
        }

        return SectionScore(score, riskLevel, basis)
    }

    // ─── Cardiac Electrical Score (ECG) ──────────────────────────────────────

    private fun computeCardiacElectricalScore(input: ClinicalInput): SectionScore {
        val qtc = input.qtcMs
        val hr = input.heartRateBpm

        // QTc component (primary) — tighter thresholds for clinical accuracy
        val qtcComponent = when {
            qtc < 420f -> 5
            qtc < 440f -> 15
            qtc < 460f -> 30  // Mildly prolonged
            qtc < 500f -> 55  // Significantly prolonged
            qtc < 550f -> 75  // Severely prolonged
            else       -> 92  // Extreme QTc prolongation
        }

        // Heart rate modifier
        val hrModifier = when {
            hr < 40f       -> 15   // Severe bradycardia
            hr < 50f       -> 10   // Bradycardia
            hr > 120f      -> 10   // Severe tachycardia
            hr > 100f      -> 6    // Tachycardia
            hr in 60f..90f -> 0
            else           -> 2
        }

        val score = (qtcComponent + hrModifier).coerceIn(0, 100)
        val riskLevel = scoreToRiskLevel(score)

        val basis = buildString {
            when {
                qtc < 440f -> append("QTc within normal limits (${qtc.toInt()}ms < 440ms)")
                qtc < 460f -> append("QTc mildly prolonged (${qtc.toInt()}ms vs 440ms max)")
                qtc < 500f -> append("QTc significantly prolonged (${qtc.toInt()}ms); arrhythmia risk")
                else       -> append("Severe QTc prolongation (${qtc.toInt()}ms); high arrhythmia risk")
            }
            if (hr > 120f) append("; severe tachycardia HR=${hr.toInt()}")
            else if (hr > 100f) append("; sinus tachycardia HR=${hr.toInt()}")
            else if (hr < 50f) append("; bradycardia HR=${hr.toInt()}")
        }

        return SectionScore(score, riskLevel, basis)
    }

    // ─── Cardiac Biomarker Score ──────────────────────────────────────────────

    private fun computeBiomarkerScore(input: ClinicalInput): SectionScore {
        val tropI = input.troponinIngML
        val ckMb  = input.ckMbUL

        // Troponin I component (0–75 points) — primary, most clinically critical
        val tropComponent = when {
            tropI < 0.04f -> 5
            tropI < 0.08f -> 22
            tropI < 0.10f -> 38
            tropI < 0.40f -> 60  // Significantly elevated — myocardial injury
            tropI < 1.0f  -> 75  // High — acute MI possible
            else           -> 90 // Critically high
        }

        // CK-MB component (0–25 points) — confirmatory
        val ckComponent = when {
            ckMb < 25f  -> 0
            ckMb < 50f  -> 12
            ckMb < 100f -> 20
            else         -> 25
        }

        val score = (tropComponent + ckComponent).coerceIn(0, 100)
        val riskLevel = scoreToRiskLevel(score)

        val basis = buildString {
            when {
                tropI < 0.04f -> append("Troponin I normal (<0.04 ng/mL)")
                tropI < 0.10f -> append("Troponin I borderline (${String.format("%.3f", tropI)} ng/mL)")
                else           -> append("Troponin I elevated (${String.format("%.3f", tropI)} ng/mL); myocardial stress")
            }
            when {
                ckMb < 25f -> append(", CK-MB normal")
                else       -> append(", CK-MB elevated (${ckMb.toInt()} U/L)")
            }
        }

        return SectionScore(score, riskLevel, basis)
    }

    // ─── Structural Cardiac Score (Echo) ─────────────────────────────────────

    private fun computeStructuralScore(input: ClinicalInput): SectionScore {
        val lvef = input.lvefPercent

        val score = when {
            lvef >= 60f -> 5
            lvef >= 55f -> 12
            lvef >= 50f -> 25
            lvef >= 45f -> 40
            lvef >= 40f -> 60  // Mildly reduced
            lvef >= 35f -> 78  // Moderately reduced — High risk
            lvef >= 30f -> 88  // Severely reduced — Critical
            else        -> 97  // Very severe — Critical
        }

        val riskLevel = scoreToRiskLevel(score)

        val basis = when {
            lvef >= 55f -> "LVEF ${lvef.toInt()}%, preserved systolic function"
            lvef >= 45f -> "LVEF ${lvef.toInt()}%, mildly reduced; monitor for progression"
            lvef >= 35f -> "LVEF ${lvef.toInt()}%, moderately reduced; cardiology review required"
            else        -> "LVEF ${lvef.toInt()}%, severely reduced; urgent cardiology referral"
        }

        return SectionScore(score, riskLevel, basis)
    }

    // ─── Utility ─────────────────────────────────────────────────────────────

    private fun scoreToRiskLevel(score: Int): String = when {
        score < 30 -> "Low"
        score < 60 -> "Moderate"
        score < 80 -> "High"
        else       -> "Critical"
    }

    /**
     * Compute overall risk using dominant-section override.
     * Weighted: Biomarkers 30%, Structural 30%, Electrical 20%, Arsenic 20%
     * If ANY section is High or Critical (>=60), the overall score is elevated to max(weighted, sectionMax*0.90)
     */
    fun computeOverallScore(sections: SectionScores): Int {
        val weightedAvg = (
            sections.cardiacBiomarkers.score  * 0.30 +
            sections.structuralCardiac.score  * 0.30 +
            sections.cardiacElectrical.score  * 0.20 +
            sections.arsenicExposure.score    * 0.20
        ).toInt()

        val maxSection = maxOf(
            sections.arsenicExposure.score,
            sections.cardiacBiomarkers.score,
            sections.structuralCardiac.score,
            sections.cardiacElectrical.score
        )

        return if (maxSection >= 60) {
            maxOf(weightedAvg, (maxSection * 0.90).toInt()).coerceIn(0, 100)
        } else {
            weightedAvg.coerceIn(0, 100)
        }
    }
}
