<?php
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(false, 'Method not allowed');
}

$data = getPostData();
$email = trim($data['email'] ?? '');
$otp = trim($data['otp'] ?? '');
$purpose = trim($data['purpose'] ?? '');

if (empty($email) || empty($otp) || empty($purpose)) {
    jsonResponse(false, 'Email, OTP, and purpose are required');
}

if (!in_array($purpose, ['register', 'reset'])) {
    jsonResponse(false, 'Invalid purpose');
}

$db = getDB();

// Find the latest unused OTP for this email+purpose
$stmt = $db->prepare(
    'SELECT * FROM otps WHERE email = ? AND purpose = ? AND is_used = 0 ORDER BY created_at DESC LIMIT 1'
);
$stmt->execute([$email, $purpose]);
$record = $stmt->fetch();

if (!$record) {
    jsonResponse(false, 'No OTP found. Please request a new one.');
}

// Check expiry
if (strtotime($record['expires_at']) < time()) {
    $stmt = $db->prepare('UPDATE otps SET is_used = 1 WHERE id = ?');
    $stmt->execute([$record['id']]);
    jsonResponse(false, 'OTP has expired. Please request a new one.');
}

// Check attempts (max 3)
if ($record['attempts'] >= 3) {
    $stmt = $db->prepare('UPDATE otps SET is_used = 1 WHERE id = ?');
    $stmt->execute([$record['id']]);
    jsonResponse(false, 'Too many attempts. Please request a new OTP.');
}

// Increment attempts
$stmt = $db->prepare('UPDATE otps SET attempts = attempts + 1 WHERE id = ?');
$stmt->execute([$record['id']]);

// Verify OTP
if ($record['otp_code'] !== $otp) {
    $remaining = 2 - $record['attempts'];
    jsonResponse(false, 'Invalid OTP. ' . max(0, $remaining) . ' attempts remaining.');
}

// Mark as used
$stmt = $db->prepare('UPDATE otps SET is_used = 1 WHERE id = ?');
$stmt->execute([$record['id']]);

jsonResponse(true, 'OTP verified successfully');
?>
