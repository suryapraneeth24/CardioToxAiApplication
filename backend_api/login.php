<?php
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    jsonResponse(false, 'Method not allowed');
}

$data = getPostData();
$email = strtolower(trim((string)($data['email'] ?? '')));
$clientHash = extractClientPasswordHash($data, 'password_hash', 'password');

if ($email === '' || $clientHash === '') {
    jsonResponse(false, 'Email and password are required.');
}

$db = getDB();

try {
    $stmt = $db->prepare('SELECT id, name, email, password_hash FROM users WHERE LOWER(email) = ? LIMIT 1');
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if ($user && verifyAndUpgradeUserPassword($db, $user['id'], $clientHash, $user['password_hash'])) {
        jsonResponse(true, 'Login successful', [
            'user' => [
                'id' => $user['id'],
                'name' => $user['name'],
                'email' => $user['email']
            ]
        ]);
    } else {
        jsonResponse(false, 'Invalid email or password.');
    }
} catch (Exception $e) {
    http_response_code(500);
    jsonResponse(false, 'Database error: ' . $e->getMessage());
}
?>
