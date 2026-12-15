<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    // Create or update patient
    $data = getPostData();
    $required = ['id', 'doctor_id', 'patient_name'];
    foreach ($required as $field) {
        if (!isset($data[$field]) || trim((string)$data[$field]) === '') {
            jsonResponse(false, "Missing required field: $field");
        }
    }
    $db = getDB();
    try {
        $stmt = $db->prepare(
            'INSERT INTO patients (id, doctor_id, patient_name, patient_code, age, gender, occupation,
             smoking_status, alcohol_status, diabetes, hypertension, exposure_duration_years, symptoms, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
             patient_name=VALUES(patient_name), patient_code=VALUES(patient_code), age=VALUES(age),
             gender=VALUES(gender), occupation=VALUES(occupation), smoking_status=VALUES(smoking_status),
             alcohol_status=VALUES(alcohol_status), diabetes=VALUES(diabetes), hypertension=VALUES(hypertension),
             exposure_duration_years=VALUES(exposure_duration_years), symptoms=VALUES(symptoms), notes=VALUES(notes)'
        );
        $stmt->execute([
            trim((string)$data['id']),
            trim((string)$data['doctor_id']),
            trim((string)$data['patient_name']),
            $data['patient_code'] ?? null,
            $data['age'] ?? null,
            $data['gender'] ?? null,
            $data['occupation'] ?? null,
            $data['smoking_status'] ?? null,
            $data['alcohol_status'] ?? null,
            isset($data['diabetes']) ? (int)$data['diabetes'] : 0,
            isset($data['hypertension']) ? (int)$data['hypertension'] : 0,
            $data['exposure_duration_years'] ?? null,
            $data['symptoms'] ?? null,
            $data['notes'] ?? null,
        ]);
        jsonResponse(true, 'Patient saved', ['patient_id' => trim((string)$data['id'])]);
    } catch (Exception $e) {
        http_response_code(500);
        jsonResponse(false, 'Database error: ' . $e->getMessage());
    }

} elseif ($method === 'GET') {
    // Get all patients for a doctor
    $doctor_id = $_GET['doctor_id'] ?? null;
    if (!$doctor_id) {
        jsonResponse(false, 'Missing doctor_id parameter');
    }
    $db = getDB();
    try {
        $stmt = $db->prepare(
            'SELECT p.*, 
             (SELECT COUNT(*) FROM records r WHERE r.user_id = p.doctor_id AND (
                r.record_data LIKE CONCAT(\'%"patientId":"\', p.id, \'"%\')
                OR r.record_data LIKE CONCAT(\'%"patient_id":"\', p.id, \'"%\')
                OR r.record_data LIKE CONCAT(\'%"patient":{"id":"\', p.id, \'"%\')
             )) as report_count,
             (SELECT r2.created_at FROM records r2 WHERE r2.user_id = p.doctor_id AND (
                r2.record_data LIKE CONCAT(\'%"patientId":"\', p.id, \'"%\')
                OR r2.record_data LIKE CONCAT(\'%"patient_id":"\', p.id, \'"%\')
                OR r2.record_data LIKE CONCAT(\'%"patient":{"id":"\', p.id, \'"%\')
             ) ORDER BY r2.created_at DESC LIMIT 1) as last_visit
             FROM patients p
             WHERE p.doctor_id = ?
             ORDER BY p.created_at DESC'
        );
        $stmt->execute([$doctor_id]);
        $patients = $stmt->fetchAll();
        jsonResponse(true, 'Patients retrieved', ['patients' => $patients]);
    } catch (Exception $e) {
        http_response_code(500);
        jsonResponse(false, 'Database error: ' . $e->getMessage());
    }

} elseif ($method === 'DELETE') {
    // Delete patient
    $data = getPostData();
    if (!isset($data['patient_id']) || !isset($data['doctor_id'])) {
        jsonResponse(false, 'Missing patient_id or doctor_id');
    }
    $db = getDB();
    try {
        $stmt = $db->prepare('DELETE FROM patients WHERE id = ? AND doctor_id = ?');
        $stmt->execute([$data['patient_id'], $data['doctor_id']]);
        jsonResponse(true, 'Patient deleted');
    } catch (Exception $e) {
        http_response_code(500);
        jsonResponse(false, 'Database error: ' . $e->getMessage());
    }
} else {
    http_response_code(405);
    jsonResponse(false, 'Method not allowed');
}
?>
