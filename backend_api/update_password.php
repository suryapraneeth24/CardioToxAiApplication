<?php
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    jsonResponse(false, 'Method not allowed');
}

$data = getPostData();
$email = strtolower(trim((string)($data['email'] ?? '')));
$clientHash = extractClientPasswordHash($data, 'new_password_hash', 'new_password');

if ($email === '' || $clientHash === '') {
    jsonResponse(false, 'Missing required fields');
}

$db = getDB();

try {
    $check = $db->prepare('SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1');
    $check->execute([$email]);
    $user = $check->fetch();

    if (!$user) {
        jsonResponse(false, 'User not found');
    }

    $secureHash = password_hash($clientHash, PASSWORD_DEFAULT);
    $stmt = $db->prepare('UPDATE users SET password_hash = ? WHERE id = ?');
    $stmt->execute([$secureHash, $user['id']]);

    jsonResponse(true, 'Password updated successfully');
} catch (Exception $e) {
    http_response_code(500);
    jsonResponse(false, 'Database error: ' . $e->getMessage());
}
?>
