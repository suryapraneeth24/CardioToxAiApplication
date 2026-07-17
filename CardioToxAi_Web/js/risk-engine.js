/**
 * CardioTox AI — Clinical Risk Scoring Engine
 * Direct JavaScript port of RiskScoringEngine.kt + TFLiteInferenceEngine.kt fallback.
 */

import { clamp } from './utils.js';

// ── Section Score helpers ──────────────────────────────────────────────────
function scoreToRiskLevel(score) {
  if (score < 30) return 'Low';
  if (score < 60) return 'Moderate';
  if (score < 80) return 'High';
  return 'Critical';
}

function sectionScore(score, basis) {
  const s = clamp(Math.round(score), 0, 100);
  return { score: s, riskLevel: scoreToRiskLevel(s), basis };
}

// ── Arsenic Exposure Score ────────────────────────────────────────────────
export function computeArsenicScore(bloodArsenicUgL, exposureDurationYears) {
  const a = bloodArsenicUgL;
  const yrs = exposureDurationYears;

  let arsenicComp;
  if      (a < 10)  arsenicComp = 10 + Math.floor((a / 10) * 10);        // 10–20
  else if (a < 35)  arsenicComp = 30 + Math.floor(((a - 10) / 25) * 30); // 30–60
  else if (a < 100) arsenicComp = 60 + Math.floor(((a - 35) / 65) * 20); // 60–80
  else              arsenicComp = 80 + Math.floor((Math.min(a - 100, 50) / 50) * 20); // 80–100

  let durationMod = 0;
  if (a >= 10) {
    if      (yrs < 2)  durationMod = 0;
    else if (yrs < 5)  durationMod = 5;
    else if (yrs < 10) durationMod = 10;
    else if (yrs < 20) durationMod = 15;
    else               durationMod = 20;
  }

  const ratio = (a / 10).toFixed(1);
  let basis = `Blood arsenic ${ratio}x above reference range`;
  if (yrs >= 5) basis += `; ${Math.floor(yrs)}yr cumulative exposure`;

  const finalScore = clamp(arsenicComp + durationMod, 0, 100);
  if (scoreToRiskLevel(finalScore) === 'Critical') basis += '; chelation therapy evaluation needed';

  return sectionScore(finalScore, basis);
}

// ── Cardiac Electrical Score (ECG) ────────────────────────────────────────
export function computeCardiacElectricalScore(qtcMs, heartRateBpm) {
  const qtc = qtcMs;
  const hr  = heartRateBpm;

  let qtcComp;
  if      (qtc < 420) qtcComp = 5;
  else if (qtc < 440) qtcComp = 15;
  else if (qtc < 460) qtcComp = 30;
  else if (qtc < 500) qtcComp = 55;
  else if (qtc < 550) qtcComp = 75;
  else                qtcComp = 92;

  let hrMod;
  if      (hr < 40)                 hrMod = 15;
  else if (hr < 50)                 hrMod = 10;
  else if (hr > 120)                hrMod = 10;
  else if (hr > 100)                hrMod = 6;
  else if (hr >= 60 && hr <= 90)    hrMod = 0;
  else                              hrMod = 2;

  let basis;
  if      (qtc < 440) basis = `QTc within normal limits (${Math.round(qtc)}ms < 440ms)`;
  else if (qtc < 460) basis = `QTc mildly prolonged (${Math.round(qtc)}ms vs 440ms max)`;
  else if (qtc < 500) basis = `QTc significantly prolonged (${Math.round(qtc)}ms); arrhythmia risk`;
  else                basis = `Severe QTc prolongation (${Math.round(qtc)}ms); high arrhythmia risk`;

  if      (hr > 120) basis += `; severe tachycardia HR=${Math.round(hr)}`;
  else if (hr > 100) basis += `; sinus tachycardia HR=${Math.round(hr)}`;
  else if (hr < 50)  basis += `; bradycardia HR=${Math.round(hr)}`;

  return sectionScore(qtcComp + hrMod, basis);
}

// ── Cardiac Biomarker Score ───────────────────────────────────────────────
export function computeBiomarkerScore(troponinIngML, ckMbUL) {
  const trop = troponinIngML;
  const ck   = ckMbUL;

  let tropComp;
  if      (trop < 0.04) tropComp = 5;
  else if (trop < 0.08) tropComp = 22;
  else if (trop < 0.10) tropComp = 38;
  else if (trop < 0.40) tropComp = 60;
  else if (trop < 1.0)  tropComp = 75;
  else                  tropComp = 90;

  let ckComp;
  if      (ck < 25)  ckComp = 0;
  else if (ck < 50)  ckComp = 12;
  else if (ck < 100) ckComp = 20;
  else               ckComp = 25;

  let basis;
  if      (trop < 0.04) basis = 'Troponin I normal (<0.04 ng/mL)';
  else if (trop < 0.10) basis = `Troponin I borderline (${trop.toFixed(3)} ng/mL)`;
  else                  basis = `Troponin I elevated (${trop.toFixed(3)} ng/mL); myocardial stress`;

  basis += ck < 25 ? ', CK-MB normal' : `, CK-MB elevated (${Math.round(ck)} U/L)`;

  return sectionScore(tropComp + ckComp, basis);
}

// ── Structural Cardiac Score (Echo) ──────────────────────────────────────
export function computeStructuralScore(lvefPercent) {
  const lvef = lvefPercent;

  let score;
  if      (lvef >= 60) score = 5;
  else if (lvef >= 55) score = 12;
  else if (lvef >= 50) score = 25;
  else if (lvef >= 45) score = 40;
  else if (lvef >= 40) score = 60;
  else if (lvef >= 35) score = 78;
  else if (lvef >= 30) score = 88;
  else                 score = 97;

  let basis;
  if      (lvef >= 55) basis = `LVEF ${Math.round(lvef)}%, preserved systolic function`;
  else if (lvef >= 45) basis = `LVEF ${Math.round(lvef)}%, mildly reduced; monitor for progression`;
  else if (lvef >= 35) basis = `LVEF ${Math.round(lvef)}%, moderately reduced; cardiology review required`;
  else                 basis = `LVEF ${Math.round(lvef)}%, severely reduced; urgent cardiology referral`;

  return sectionScore(score, basis);
}

// ── Compute All Section Scores ────────────────────────────────────────────
export function computeSectionScores(input) {
  return {
    arsenicExposure:   computeArsenicScore(input.bloodArsenicUgL, input.exposureDurationYears),
    cardiacElectrical: computeCardiacElectricalScore(input.qtcMs, input.heartRateBpm),
    cardiacBiomarkers: computeBiomarkerScore(input.troponinIngML, input.ckMbUL),
    structuralCardiac: computeStructuralScore(input.lvefPercent),
  };
}

// ── Overall Score (Weighted + Dominant Override) ──────────────────────────
export function computeOverallScore(sections) {
  const weightedAvg = (
    sections.cardiacBiomarkers.score * 0.30 +
    sections.structuralCardiac.score  * 0.30 +
    sections.cardiacElectrical.score  * 0.20 +
    sections.arsenicExposure.score    * 0.20
  );

  const maxSection = Math.max(
    sections.arsenicExposure.score,
    sections.cardiacBiomarkers.score,
    sections.structuralCardiac.score,
    sections.cardiacElectrical.score,
  );

  let overall;
  if (maxSection >= 60) {
    overall = Math.max(weightedAvg, maxSection * 0.90);
  } else {
    overall = weightedAvg;
  }
  return clamp(Math.round(overall), 0, 100);
}

// ── Category Label ────────────────────────────────────────────────────────
export function scoreToCategory(score) {
  if (score < 30) return 'Low';
  if (score < 60) return 'Moderate';
  if (score < 80) return 'High';
  return 'Critical';
}

// ── Clinical Recommendation ───────────────────────────────────────────────
export function generateRecommendation(score, sections) {
  const recs = [];
  const ars = sections.arsenicExposure;
  const bio = sections.cardiacBiomarkers;
  const elec = sections.cardiacElectrical;
  const str = sections.structuralCardiac;

  if (ars.riskLevel === 'High' || ars.riskLevel === 'Critical') {
    recs.push('Immediate arsenic exposure reduction and chelation therapy evaluation');
  }
  if (score >= 60) recs.push('Cardiology referral recommended');
  if (bio.score  >= 40) recs.push('Repeat biomarker panel (Troponin I, CK-MB) in 3 months');
  if (elec.score >= 30) recs.push('Repeat ECG in 3 months to monitor QTc changes');
  if (str.score  >= 30) recs.push('Echocardiogram follow-up for LVEF monitoring');
  recs.push('Maintain heart-healthy lifestyle and regular cardiovascular monitoring');
  if (score >= 80) recs.push('Monitor blood pressure and manage cardiovascular risk factors aggressively');

  return recs.join('; ');
}

// ── Full Rule-Based Report (replaces TFLite fallback in web context) ───────
export function runRiskAnalysis(input) {
  const sections    = computeSectionScores(input);
  const overallScore = computeOverallScore(sections);
  const category    = scoreToCategory(overallScore);
  const recommendation = generateRecommendation(overallScore, sections);
  return {
    sectionScores:       sections,
    overallRiskScore:    overallScore,
    overallRiskCategory: category,
    confidence:          0.72,
    recommendation,
    modelVersion:        'v1.0-web-rules',
    generatedAt:         new Date().toISOString(),
  };
}

// ── Bazett QTc Calculation ────────────────────────────────────────────────
export function computeQtcBazett(qtMs, heartRate) {
  const rr = 60 / heartRate; // RR interval in seconds
  return qtMs / Math.sqrt(rr);
}
