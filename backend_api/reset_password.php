<?php
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(false, 'Method not allowed');
}

$data = getPostData();
$email = trim($data['email'] ?? '');
$otp = trim($data['otp'] ?? '');

if (empty($email) || empty($otp)) {
    jsonResponse(false, 'Email and OTP are required');
}

$db = getDB();

// Verify the OTP was recently verified (check for used OTP within last 10 minutes)
$stmt = $db->prepare(
    'SELECT * FROM otps WHERE email = ? AND purpose = "reset" AND otp_code = ? AND is_used = 1 AND created_at > DATE_SUB(NOW(), INTERVAL 10 MINUTE) ORDER BY created_at DESC LIMIT 1'
);
$stmt->execute([$email, $otp]);
$record = $stmt->fetch();

if (!$record) {
    jsonResponse(false, 'Invalid or expired reset session. Please start over.');
}

// Return success - password will be updated locally in the Flutter app
jsonResponse(true, 'Password reset authorized. Update your password.', [
    'reset_token' => bin2hex(random_bytes(16)),
    'email' => $email
]);
?>
