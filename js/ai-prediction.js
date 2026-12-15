/**
 * ai-prediction.js — AI Prediction / Rule-Based Scoring Screen
 * Runs the clinical scoring rules and saves the final report to the backend.
 */
import { requireAuth } from './auth.js';
import { getPatients, saveRecord } from './api.js';
import { runRiskAnalysis } from './risk-engine.js';
import { showToast, navigate } from './utils.js';

const session = requireAuth();
if (!session) throw new Error();

const patientId = sessionStorage.getItem('ctai_patient_id');
const recordId  = sessionStorage.getItem('ctai_record_id');
const verified  = JSON.parse(sessionStorage.getItem('ctai_verified') || '{}');
const filePaths = JSON.parse(sessionStorage.getItem('ctai_file_paths') || '{}');

if (!patientId || !recordId || !verified || Object.keys(verified).length === 0) {
  showToast('Missing analysis data. Starting over.', 'error');
  navigate('patients.html');
}

const statusEl    = document.getElementById('status-text');
const substatusEl = document.getElementById('substatus-text');

async function runAnalysis() {
  try {
    // 1. Fetch patient details to get age, gender, exposure duration
    statusEl.textContent = 'Retrieving Patient Details';
    substatusEl.textContent = 'Fetching demographic and exposure metadata from database…';
    await new Promise(r => setTimeout(r, 600));

    const pRes = await getPatients(session.id);
    if (!pRes.success || !pRes.patients) {
      throw new Error(pRes.message || 'Failed to fetch patient list');
    }

    const patient = pRes.patients.find(p => p.id === patientId);
    if (!patient) {
      throw new Error('Patient metadata not found.');
    }

    // 2. Build ClinicalInput
    statusEl.textContent = 'Running Clinical Risk Scoring';
    substatusEl.textContent = 'Executing weighted multi-organ cardiotoxicity rule engine…';
    await new Promise(r => setTimeout(r, 800));

    const clinicalInput = {
      patientId:             patient.id,
      age:                   parseInt(patient.age, 10) || 0,
      gender:                patient.gender || 'Male',
      exposureDurationYears: parseFloat(patient.exposure_duration_years) || 0,
      bloodArsenicUgL:       parseFloat(verified.bloodArsenic) || 0,
      heartRateBpm:          parseFloat(verified.heartRate) || 0,
      qtcMs:                 parseFloat(verified.qtc) || 0,
      troponinIngML:         parseFloat(verified.troponinI) || 0,
      ckMbUL:                parseFloat(verified.ckMb) || 0,
      lvefPercent:           parseFloat(verified.lvef) || 0
    };

    // Run Javascript clinical scoring
    const report = runRiskAnalysis(clinicalInput);

    // 3. Save Patient Record
    statusEl.textContent = 'Saving Report to Database';
    substatusEl.textContent = 'Writing final risk classifications and narrative recommendations…';
    await new Promise(r => setTimeout(r, 600));

    // Construct the patient model matches com.simats.cardiotoxai.data.models.Patient
    const patientModel = {
      id:                    patient.id,
      doctorId:              patient.doctor_id,
      patientName:           patient.patient_name,
      patientCode:           patient.patient_code || '',
      age:                   parseInt(patient.age, 10) || 0,
      gender:                patient.gender || 'Male',
      occupation:            patient.occupation || '',
      smokingStatus:         patient.smoking_status || 'Never',
      alcoholStatus:         patient.alcohol_status || 'Never',
      diabetes:              parseInt(patient.diabetes, 10) === 1,
      hypertension:          parseInt(patient.hypertension, 10) === 1,
      exposureDurationYears: parseFloat(patient.exposure_duration_years) || 0,
      symptoms:              patient.symptoms || '',
      notes:                 patient.notes || '',
      createdAt:             patient.created_at || ''
    };

    const recordData = {
      id:            recordId,
      userId:        session.id,
      patient:       patientModel,
      clinicalInput: clinicalInput,
      report:        report,
      uploadedFiles: filePaths,
      createdAt:     report.generatedAt
    };

    const sRes = await saveRecord(session.id, recordId, recordData);
    if (!sRes.success) {
      throw new Error(sRes.message || 'Failed to save record to backend');
    }

    statusEl.textContent = 'Analysis Complete';
    substatusEl.textContent = 'Redirecting to clinical report…';
    await new Promise(r => setTimeout(r, 400));

    // Clean up temporary session storage
    sessionStorage.removeItem('ctai_extracted');
    sessionStorage.removeItem('ctai_verified');
    sessionStorage.removeItem('ctai_file_paths');

    navigate(`clinical-report.html?recordId=${recordId}`);
  } catch (err) {
    statusEl.textContent = 'Analysis Failed';
    statusEl.style.color = 'var(--error)';
    substatusEl.textContent = err.message || 'An unexpected error occurred.';
    showToast(err.message || 'An error occurred during analysis', 'error');

    // Add back button so doctor can retry or go back
    const btn = document.createElement('button');
    btn.className = 'btn btn-outline btn-block mt-4';
    btn.textContent = 'Go Back to Verification';
    btn.onclick = () => history.back();
    document.querySelector('.loading-container').appendChild(btn);
  }
}

runAnalysis();
