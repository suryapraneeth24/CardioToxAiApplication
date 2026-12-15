<?php
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    jsonResponse(false, 'Method not allowed');
}

$data = getPostData();
$name = trim((string)($data['name'] ?? ''));
$email = strtolower(trim((string)($data['email'] ?? '')));
$clientHash = extractClientPasswordHash($data, 'password_hash', 'password');

if ($name === '' || $email === '' || $clientHash === '') {
    jsonResponse(false, 'Name, email, and password are required.');
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    jsonResponse(false, 'Please enter a valid email address.');
}

$db = getDB();

try {
    // Prevent duplicate email registrations (case-insensitive)
    $stmt = $db->prepare('SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1');
    $stmt->execute([$email]);
    if ($stmt->fetch()) {
        jsonResponse(false, 'Email already registered. Please sign in.');
    }

    $id = uniqid('usr_', true);
    $secureHash = password_hash($clientHash, PASSWORD_DEFAULT);

    $stmt = $db->prepare('INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)');
    $stmt->execute([$id, $name, $email, $secureHash]);

    jsonResponse(true, 'Registration successful', [
        'user' => [
            'id' => $id,
            'name' => $name,
            'email' => $email
        ]
    ]);
} catch (Exception $e) {
    http_response_code(500);
    jsonResponse(false, 'Database error: ' . $e->getMessage());
}
?>
