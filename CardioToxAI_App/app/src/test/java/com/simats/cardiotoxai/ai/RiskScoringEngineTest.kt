package com.simats.cardiotoxai.ai

import com.simats.cardiotoxai.data.models.ClinicalInput
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class RiskScoringEngineTest {

    @Test
    fun testArsenicExposureBypassWhenNormal() {
        // Patient has normal blood arsenic (5 ug/L < 10) but high chronic exposure history (20 years)
        val normalArsenicInput = ClinicalInput(
            patientId = "test-patient",
            age = 50,
            gender = "Male",
            exposureDurationYears = 20f,
            bloodArsenicUgL = 5f,
            heartRateBpm = 75f,
            qtcMs = 410f,
            troponinIngML = 0.01f,
            ckMbUL = 10f,
            lvefPercent = 60f
        )

        val scores = RiskScoringEngine.computeSectionScores(normalArsenicInput)
        
        // Base arsenic component for 5ug/L is 10 + (5 / 10 * 10) = 15 points.
        // Duration modifier should be 0 because arsenic is normal (< 10 ug/L).
        // Total score should be 15 (not 15 + 20 = 35).
        assertEquals(15, scores.arsenicExposure.score)
        assertEquals("Low", scores.arsenicExposure.riskLevel)
    }

    @Test
    fun testArsenicExposureActiveWhenElevated() {
        // Patient has elevated blood arsenic (15 ug/L > 10) and high exposure history (20 years)
        val elevatedArsenicInput = ClinicalInput(
            patientId = "test-patient",
            age = 50,
            gender = "Male",
            exposureDurationYears = 20f,
            bloodArsenicUgL = 15f,
            heartRateBpm = 75f,
            qtcMs = 410f,
            troponinIngML = 0.01f,
            ckMbUL = 10f,
            lvefPercent = 60f
        )

        val scores = RiskScoringEngine.computeSectionScores(elevatedArsenicInput)
        
        // Base arsenic component: 15ug/L is elevated (<35), so 30 + ((15-10)/25 * 30) = 36 points.
        // Duration modifier should be added because arsenic is elevated (>= 10 ug/L): 20 years -> 20 points.
        // Total score should be 36 + 20 = 56.
        assertEquals(56, scores.arsenicExposure.score)
        assertEquals("Moderate", scores.arsenicExposure.riskLevel)
    }

    @Test
    fun testOverallRiskFloorWhenCardiacParametersAtRisk() {
        // Heart rate is at risk (125 bpm - severe tachycardia), biomarkers are critical (troponin 0.40, ck-mb 50),
        // structural cardiac is high risk (lvef 35%).
        // ONLY QTc (380ms) and Arsenic (0 ug/L, 0 yrs) are normal/less.
        val input = ClinicalInput(
            patientId = "test-patient",
            age = 52,
            gender = "Male",
            exposureDurationYears = 0f,
            bloodArsenicUgL = 0f,
            heartRateBpm = 125f,
            qtcMs = 380f,
            troponinIngML = 0.40f,
            ckMbUL = 50f,
            lvefPercent = 35f
        )

        val sectionScores = RiskScoringEngine.computeSectionScores(input)

        // Cardiac Biomarkers score: troponin (0.40 -> 75) + ck-mb (50 -> 12) = 87 (Critical)
        // Structural Cardiac score: lvef (35 -> 78) (High)
        // Cardiac Electrical score: qtc (380 -> 5) + hr (125 -> 10) = 15 (Low)
        // Arsenic Exposure score: arsenic (0 -> 10) + exposure (0 -> 0) = 10 (Low)
        
        assertEquals("Critical", sectionScores.cardiacBiomarkers.riskLevel)
        assertEquals("High", sectionScores.structuralCardiac.riskLevel)
        
        val overallScore = RiskScoringEngine.computeOverallScore(sectionScores)

        // With new weights:
        // Biomarkers (30%): 87 * 0.3 = 26.1
        // Structural (30%): 78 * 0.3 = 23.4
        // Electrical (20%): 15 * 0.2 = 3.0
        // Arsenic (20%): 10 * 0.2 = 2.0
        // Weighted average = 54.5 = 54
        // Dominant override: maxSection is 87 (Critical, >= 60).
        // It should elevate the score to max(54, (87 * 0.9).toInt()) = max(54, 78) = 78 (High risk).
        // Wait, if it was using the old override threshold of 80:
        // maxSection is 87, which is >= 80, so it would elevate to max(54, 87 * 0.85) = 73.
        // With the new override: it should be at least 78. Let's assert it is >= 75.
        assertTrue("Overall score should be elevated by dominant override", overallScore >= 75)
    }
}
