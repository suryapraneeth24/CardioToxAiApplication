<?php
require_once 'config.php';

$data = getPostData();
if (!isset($data['email']) || !isset($data['new_password_hash'])) {
    jsonResponse(false, 'Missing required fields');
}

$db = getDB();

try {
    $stmt = $db->prepare('UPDATE users SET password_hash = ? WHERE email = ?');
    $stmt->execute([$data['new_password_hash'], $data['email']]);
    
    if ($stmt->rowCount() > 0) {
        jsonResponse(true, 'Password updated successfully');
    } else {
        // If rowCount is 0, user might not exist or the password is the same
        $check = $db->prepare('SELECT id FROM users WHERE email = ?');
        $check->execute([$data['email']]);
        if ($check->fetch()) {
            jsonResponse(true, 'Password updated successfully'); // It was the same password
        } else {
            jsonResponse(false, 'User not found');
        }
    }
} catch (Exception $e) {
    http_response_code(500);
    jsonResponse(false, 'Database error: ' . $e->getMessage());
}
?>
