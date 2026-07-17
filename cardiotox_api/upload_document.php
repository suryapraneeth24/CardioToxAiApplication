<?php
/**
 * upload_document.php
 * Accepts multipart/form-data with:
 *   - patient_id  (string)
 *   - record_id   (string)
 *   - doc_type    (string: ECG | BLOOD_ARSENIC | CARDIAC_BIOMARKER | ECHOCARDIOGRAPHY)
 *   - file        (binary file)
 * Returns: {"success": true, "file_path": "uploads/...", "message": "..."}
 */
require_once 'config.php';

// Allow only POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    jsonResponse(false, 'Method not allowed');
}

$patientId = $_POST['patient_id'] ?? '';
$recordId  = $_POST['record_id']  ?? '';
$docType   = $_POST['doc_type']   ?? '';

if (empty($patientId) || empty($recordId) || empty($docType)) {
    jsonResponse(false, 'Missing required fields: patient_id, record_id, doc_type');
}

// Validate doc_type
$allowedTypes = ['ECG', 'BLOOD_ARSENIC', 'CARDIAC_BIOMARKER', 'ECHOCARDIOGRAPHY'];
if (!in_array($docType, $allowedTypes)) {
    jsonResponse(false, 'Invalid doc_type. Must be one of: ' . implode(', ', $allowedTypes));
}

if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    $uploadError = $_FILES['file']['error'] ?? 'No file';
    jsonResponse(false, "File upload error: $uploadError");
}

$file     = $_FILES['file'];
$origName = basename($file['name']);
$mimeType = $file['type'];

// Validate MIME type
$allowedMimes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
$ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
$allowedExts = ['pdf', 'jpeg', 'jpg', 'png', 'webp'];

if (!in_array($mimeType, $allowedMimes) && !in_array($ext, $allowedExts)) {
    jsonResponse(false, 'Invalid file type. Only PDF and images (JPG, PNG, WEBP) are allowed.');
}

// Max 10 MB
if ($file['size'] > 10 * 1024 * 1024) {
    jsonResponse(false, 'File too large. Maximum allowed size is 10MB.');
}

// Build destination path: uploads/{patient_id}/{record_id}_{doc_type}_{original_name}
$safePatientId = preg_replace('/[^a-zA-Z0-9_\-]/', '_', $patientId);
$safeRecordId  = preg_replace('/[^a-zA-Z0-9_\-]/', '_', $recordId);
$safeDocType   = preg_replace('/[^a-zA-Z0-9_]/', '_', $docType);
$safeOrigName  = preg_replace('/[^a-zA-Z0-9_.\-]/', '_', $origName);

$subDir = __DIR__ . '/uploads/' . $safePatientId;
if (!is_dir($subDir)) {
    mkdir($subDir, 0755, true);
}

$destFileName = $safeRecordId . '_' . $safeDocType . '_' . $safeOrigName;
$destPath     = $subDir . '/' . $destFileName;
$publicPath   = 'uploads/' . $safePatientId . '/' . $destFileName;

if (!move_uploaded_file($file['tmp_name'], $destPath)) {
    jsonResponse(false, 'Failed to save file to server.');
}

// Optionally store the file path in DB (extend records table or a separate uploads table)
// For now, the Android app will store the returned path in the record_data JSON.

jsonResponse(true, 'File uploaded successfully', [
    'file_path'  => $publicPath,
    'patient_id' => $patientId,
    'record_id'  => $recordId,
    'doc_type'   => $docType,
    'file_name'  => $destFileName
]);
?>
