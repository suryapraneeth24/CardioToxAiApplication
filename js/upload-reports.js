/**
 * upload-reports.js — Upload screen logic with strict sequential OCR relevance check and file validation
 */
import { requireAuth } from './auth.js';
import { uploadDocument } from './api.js';
import { extractTextFromFile, isDocumentRelevant, parseEcgValues, parseArsenicValues, parseBiomarkerValues, parseEchoValues, mergeExtractedValues, computeQtcBazett } from './ocr-engine.js';
import { showToast, getParam, navigate, uuid } from './utils.js';

requireAuth();

const patientId = getParam('patientId');
if (!patientId) {
  navigate('patients.html');
}

// Generate the record ID once for this upload session
const recordId = uuid();

// Map UI report category to the exact backend enum values expected by upload_document.php
const BACKEND_DOC_TYPES = {
  'ECG':       'ECG',
  'ARSENIC':   'BLOOD_ARSENIC',
  'BIOMARKER': 'CARDIAC_BIOMARKER',
  'ECHO':      'ECHOCARDIOGRAPHY'
};

const TYPES = ['ECG', 'ARSENIC', 'BIOMARKER', 'ECHO'];
const uploadedFiles = {}; // Stores { file, serverPath }
const extractedTexts = {}; // Stores raw extracted text

function updateProgress() {
  const count = Object.keys(uploadedFiles).length;
  document.getElementById('upload-count').textContent = `${count} / 4`;
  document.getElementById('upload-progress').style.width = `${(count / 4) * 100}%`;
  document.getElementById('proceed-btn').disabled = count < 4;
}

// ── Handle file selection and upload flow ────────────────────────────────
async function handleFile(type, file) {
  const statusEl = document.getElementById(`status-${type}`);
  const nameEl   = document.getElementById(`name-${type}`);
  const zone     = document.getElementById(`zone-${type}`);

  // 1. Initializing OCR status
  statusEl.textContent = 'Initializing OCR…';
  statusEl.style.color = 'var(--primary)';
  zone.classList.remove('uploaded');
  nameEl.textContent = '';

  let text = { rawText: '', horizontalText: '' };
  let ocrFailed = false;
  try {
    // 2. Perform OCR analyze
    text = await extractTextFromFile(file, prog => {
      statusEl.textContent = `Analyzing (${Math.round(prog * 100)}%)…`;
    });
  } catch (e) {
    console.error(`OCR Extraction failed for ${type}:`, e);
    ocrFailed = true;
    text = { rawText: '', horizontalText: '' };
  }

  // 3. Keywords relevance check (skip strict blocking if OCR engine failed/offline or text was empty)
  const rawCombined = ((text.rawText || '') + (text.horizontalText || '')).trim();
  if (!ocrFailed && rawCombined.length > 0) {
    const { relevant } = isDocumentRelevant(text, type);
    if (!relevant) {
      // Reject file and clear input
      const input = document.getElementById(`file-${type}`);
      if (input) input.value = '';

      statusEl.textContent = 'File mismatch (Rejected)';
      statusEl.style.color = 'var(--error)';

      // Show warning mismatch alert modal
      document.getElementById('relevance-msg').textContent =
        `This document does not seem to match the expected format for a "${type === 'ARSENIC' ? 'Blood Arsenic' : type === 'BIOMARKER' ? 'Cardiac Biomarker' : type}" report. Required clinical keywords were not detected. Please upload a valid report file.`;
      document.getElementById('relevance-modal').classList.add('active');
      return;
    }
  } else if (ocrFailed) {
    showToast(`OCR unavailable for ${type}; uploading file for manual value entry.`, 'warning');
  }

  // 4. Keywords are relevant - proceed with backend upload
  statusEl.textContent = 'Uploading report…';
  statusEl.style.color = 'var(--warning)';

  try {
    const backendType = BACKEND_DOC_TYPES[type];
    const r = await uploadDocument(patientId, recordId, backendType, file);

    if (r.success && r.file_path) {
      // 5. Success
      uploadedFiles[type] = { file, serverPath: r.file_path };
      extractedTexts[type] = text;

      zone.classList.add('uploaded');
      nameEl.textContent = '✓ ' + file.name.slice(0, 25) + (file.name.length > 25 ? '…' : '');
      statusEl.textContent = 'Ready (Uploaded)';
      statusEl.style.color = 'var(--risk-low)';
      updateProgress();
      showToast(`${type} report verified and uploaded successfully!`, 'success');
    } else {
      statusEl.textContent = 'Upload failed';
      statusEl.style.color = 'var(--error)';
      showToast(r.message || 'Server upload failed.', 'error');
    }
  } catch (err) {
    statusEl.textContent = 'Upload failed';
    statusEl.style.color = 'var(--error)';
    showToast('Network error during upload.', 'error');
  }
}

// Relevance modal close handler
document.getElementById('relevance-reselect').addEventListener('click', () => {
  document.getElementById('relevance-modal').classList.remove('active');
});

TYPES.forEach(type => {
  const input = document.getElementById(`file-${type}`);
  if (input) {
    input.addEventListener('change', async e => {
      const file = e.target.files[0];
      if (file) await handleFile(type, file);
      e.target.value = ''; // reset input so change event triggers again on same file
    });
  }

  const zone = document.getElementById(`zone-${type}`);
  if (zone) {
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', async e => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      const file = e.dataTransfer.files[0];
      if (file) await handleFile(type, file);
    });
  }
});

// ── Proceed: run OCR merge and save to sessionStorage ────────────────────
document.getElementById('proceed-btn').addEventListener('click', async () => {
  const btn = document.getElementById('proceed-btn');
  btn.disabled = true;
  btn.innerHTML = '<div class="spinner spinner-sm" style="border-top-color:white;"></div> Processing OCR…';

  try {
    const ecgVals  = parseEcgValues(extractedTexts['ECG']      || '');
    const arsVals  = parseArsenicValues(extractedTexts['ARSENIC']  || '');
    const bioVals  = parseBiomarkerValues(extractedTexts['BIOMARKER'] || '');
    const echoVals = parseEchoValues(extractedTexts['ECHO']     || '');

    const merged = mergeExtractedValues(ecgVals, arsVals, bioVals, echoVals);

    // Bazett QTc fallback
    if (merged.qtc == null && merged.qtInterval != null && merged.heartRate != null) {
      merged.qtc = computeQtcBazett(merged.qtInterval, merged.heartRate);
      merged._qtcComputed = true;
    }

    // Store for next screen
    sessionStorage.setItem('ctai_patient_id', patientId);
    sessionStorage.setItem('ctai_record_id', recordId);
    sessionStorage.setItem('ctai_extracted', JSON.stringify(merged));

    // Save mapping of backend doc type to public path
    const filePaths = {};
    TYPES.forEach(t => {
      if (uploadedFiles[t]) {
        filePaths[BACKEND_DOC_TYPES[t]] = uploadedFiles[t].serverPath;
      }
    });
    sessionStorage.setItem('ctai_file_paths', JSON.stringify(filePaths));

    navigate(`ocr-verify.html?patientId=${patientId}`);
  } catch (e) {
    showToast('OCR processing failed: ' + e.message, 'error');
    btn.disabled = false;
    btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7l5 5m0 0l-5 5m5-5H6"/></svg> Proceed to OCR Analysis`;
  }
});
