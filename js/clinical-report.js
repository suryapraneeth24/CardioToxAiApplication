/**
 * clinical-report.js — Clinical Report Screen
 * Displays complete risk details, maps progress indicators, renders trend chart, and wows with aesthetics.
 */
import { requireAuth } from './auth.js';
import { getRecords } from './api.js';
import { formatDate, formatDateTime, riskColor, riskBgColor, showToast, getParam, navigate } from './utils.js';
import { renderRiskTrendChart } from './charts.js';

const session = requireAuth();
if (!session) throw new Error();

const recordId = getParam('recordId');
if (!recordId) {
  showToast('No record specified.', 'error');
  navigate('dashboard.html');
}

// Wire navigation
document.getElementById('back-btn').addEventListener('click', () => {
  if (window.history.length > 1) history.back();
  else navigate('dashboard.html');
});
document.getElementById('home-btn').addEventListener('click', () => navigate('dashboard.html'));

async function loadReport() {
  const rRes = await getRecords(session.id);
  if (!rRes.success || !rRes.records) {
    showToast('Failed to load records.', 'error');
    return;
  }

  // Find the current record
  const currentRecord = rRes.records.find(r => r && r.id === recordId);
  if (!currentRecord) {
    showToast('Report not found.', 'error');
    navigate('dashboard.html');
    return;
  }

  const patient = currentRecord.patient;
  const input   = currentRecord.clinicalInput;
  const report  = currentRecord.report;

  // 1. Demographics
  document.getElementById('report-id').textContent = `Record ID: ${currentRecord.id.slice(0, 8).toUpperCase()}`;
  document.getElementById('report-timestamp').textContent = formatDateTime(currentRecord.createdAt || report.generatedAt);

  document.getElementById('p-name').textContent = patient.patientName || patient.patient_name || '—';
  document.getElementById('p-age-gender').textContent = `${patient.age || '—'} yrs / ${patient.gender || '—'}`;
  document.getElementById('p-code').textContent = patient.patientCode || patient.patient_code || '—';
  document.getElementById('p-exposure').textContent = `${patient.exposureDurationYears || patient.exposure_duration_years || 0} yrs`;
  document.getElementById('p-smoking').textContent = patient.smokingStatus || patient.smoking_status || 'Never';
  document.getElementById('p-alcohol').textContent = patient.alcoholStatus || patient.alcohol_status || 'None';
  document.getElementById('p-diabetes').textContent = (patient.diabetes || parseInt(patient.diabetes) === 1) ? 'Yes' : 'No';
  document.getElementById('p-hypertension').textContent = (patient.hypertension || parseInt(patient.hypertension) === 1) ? 'Yes' : 'No';

  // 2. Vitals Reference
  document.getElementById('v-arsenic').textContent = `${input.bloodArsenicUgL || 0} µg/L`;
  document.getElementById('v-hr').textContent      = `${input.heartRateBpm || 0} bpm`;
  document.getElementById('v-qtc').textContent     = `${input.qtcMs || 0} ms`;
  document.getElementById('v-troponin').textContent= `${input.troponinIngML || 0} ng/mL`;
  document.getElementById('v-ckmb').textContent    = `${input.ckMbUL || 0} U/L`;
  document.getElementById('v-lvef').textContent    = `${input.lvefPercent || 0} %`;

  // 3. Overall Risk Box
  const cat   = report.overallRiskCategory || 'Low';
  const score = report.overallRiskScore ?? 0;
  const color = riskColor(cat);
  const bgColor = riskBgColor(cat);

  const box = document.getElementById('overall-box');
  box.style.background = bgColor;
  box.style.color      = color;
  box.style.border     = `1.5px solid ${color}40`;

  const circle = document.getElementById('overall-score');
  circle.textContent      = score;
  circle.style.background = color;

  document.getElementById('overall-cat').textContent = `${cat} Cardiotoxicity Risk`;
  document.getElementById('overall-confidence').textContent = `AI Confidence: ${Math.round((report.confidence || 0.72) * 100)}%`;

  // 4. Section Breakdown
  const sec = report.sectionScores;
  if (sec) {
    setSectionScore('ars', sec.arsenicExposure);
    setSectionScore('elec', sec.cardiacElectrical);
    setSectionScore('bio', sec.cardiacBiomarkers);
    setSectionScore('struct', sec.structuralCardiac);
  }

  // 5. Recommendations
  const recs = report.recommendation ? report.recommendation.split(';') : [];
  const recsList = document.getElementById('recommendations-list');
  if (recs.length === 0 || (recs.length === 1 && recs[0].trim() === '')) {
    recsList.innerHTML = `<div class="recommendation-item">Maintain heart-healthy lifestyle and regular cardiovascular monitoring.</div>`;
  } else {
    recsList.innerHTML = recs.map(r => r.trim()).filter(Boolean).map(r => `<div class="recommendation-item">${r}</div>`).join('');
  }

  // 6. Trend Chart
  const patientId = patient.id;
  const history = rRes.records
    .filter(r => r && r.patient && r.patient.id === patientId && r.report)
    .map(r => ({
      id:                  r.id,
      overallRiskScore:    r.report.overallRiskScore,
      overallRiskCategory: r.report.overallRiskCategory,
      createdAt:           r.createdAt || r.report.generatedAt
    }))
    .reverse(); // oldest first

  const canvas = document.getElementById('trend-chart');
  renderRiskTrendChart(canvas, history, recordId);

  // 7. Actions: Share & Print
  document.getElementById('share-btn').addEventListener('click', () => shareReport(patient, report));
  document.getElementById('print-btn').addEventListener('click', () => window.print());
}

function setSectionScore(prefix, scoreObj) {
  if (!scoreObj) return;
  const score = scoreObj.score ?? 0;
  const cat   = scoreObj.riskLevel || 'Low';
  const color = riskColor(cat);

  document.getElementById(`s-${prefix}-val`).textContent = `${score} (${cat})`;
  document.getElementById(`s-${prefix}-val`).style.color  = color;

  const bar = document.getElementById(`s-${prefix}-bar`);
  bar.style.width      = `${score}%`;
  bar.style.background = color;

  document.getElementById(`s-${prefix}-basis`).textContent = scoreObj.basis || '';
}

function shareReport(patient, report) {
  const summary = `CardioTox AI Report\nPatient: ${patient.patientName || patient.patient_name}\nScore: ${report.overallRiskScore} (${report.overallRiskCategory})\nGenerated: ${formatDate(report.generatedAt)}\nSIMATS Cardiotoxicity Platform`;
  if (navigator.share) {
    navigator.share({
      title: 'CardioTox AI Risk Report',
      text: summary,
      url: window.location.href
    }).catch(() => {});
  } else if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(summary + '\nReport Link: ' + window.location.href)
      .then(() => showToast('Report summary copied to clipboard!', 'success'))
      .catch(() => showToast('Could not copy to clipboard automatically.', 'warning'));
  } else {
    showToast('Share is not supported in this browser context.', 'info');
  }
}

loadReport();
