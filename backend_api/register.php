<?php
require_once 'config.php';

$data = getPostData();
if (!isset($data['name']) || !isset($data['email']) || !isset($data['password_hash'])) {
    jsonResponse(false, 'Missing required fields');
}

$db = getDB();

try {
    // Check if email exists
    $stmt = $db->prepare('SELECT id FROM users WHERE email = ?');
    $stmt->execute([$data['email']]);
    if ($stmt->fetch()) {
        jsonResponse(false, 'Email already registered. Please sign in.');
    }

    $id = uniqid('usr_', true);
    $stmt = $db->prepare('INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)');
    $stmt->execute([$id, $data['name'], $data['email'], $data['password_hash']]);

    jsonResponse(true, 'Registration successful', [
        'user' => [
            'id' => $id,
            'name' => $data['name'],
            'email' => $data['email']
        ]
    ]);
} catch (Exception $e) {
    http_response_code(500);
    jsonResponse(false, 'Database error: ' . $e->getMessage());
}
?>
