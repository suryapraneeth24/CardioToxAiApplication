<?php
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    jsonResponse(false, 'Method not allowed');
}

$data = getPostData();
$userId = trim((string)($data['user_id'] ?? $data['id'] ?? ''));
$name = trim((string)($data['name'] ?? ''));
$email = strtolower(trim((string)($data['email'] ?? '')));

if ($userId === '' || $name === '' || $email === '') {
    jsonResponse(false, 'User ID, name, and email are required.');
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    jsonResponse(false, 'Please enter a valid email address.');
}

$db = getDB();

try {
    // Ensure user exists
    $checkUser = $db->prepare('SELECT id FROM users WHERE id = ? LIMIT 1');
    $checkUser->execute([$userId]);
    if (!$checkUser->fetch()) {
        jsonResponse(false, 'User account not found.');
    }

    // Prevent email collision with another user
    $checkEmail = $db->prepare('SELECT id FROM users WHERE LOWER(email) = ? AND id <> ? LIMIT 1');
    $checkEmail->execute([$email, $userId]);
    if ($checkEmail->fetch()) {
        jsonResponse(false, 'That email is already used by another account.');
    }

    $stmt = $db->prepare('UPDATE users SET name = ?, email = ? WHERE id = ?');
    $stmt->execute([$name, $email, $userId]);

    jsonResponse(true, 'Profile updated successfully', [
        'user' => [
            'id' => $userId,
            'name' => $name,
            'email' => $email
        ]
    ]);
} catch (Exception $e) {
    http_response_code(500);
    jsonResponse(false, 'Database error: ' . $e->getMessage());
}
?>

