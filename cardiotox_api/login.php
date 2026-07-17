<?php
require_once 'config.php';

$data = getPostData();
if (!isset($data['email']) || !isset($data['password_hash'])) {
    jsonResponse(false, 'Missing required fields');
}

$db = getDB();

try {
    $stmt = $db->prepare('SELECT id, name, email FROM users WHERE email = ? AND password_hash = ?');
    $stmt->execute([$data['email'], $data['password_hash']]);
    $user = $stmt->fetch();

    if ($user) {
        jsonResponse(true, 'Login successful', ['user' => $user]);
    } else {
        jsonResponse(false, 'Invalid email or password.');
    }
} catch (Exception $e) {
    http_response_code(500);
    jsonResponse(false, 'Database error: ' . $e->getMessage());
}
?>
