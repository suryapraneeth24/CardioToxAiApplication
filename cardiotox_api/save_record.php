<?php
require_once 'config.php';
$data = getPostData();
if (!isset($data['user_id']) || !isset($data['record_id']) || !isset($data['record_data'])) {
    jsonResponse(false, 'Missing required fields');
}
$db = getDB();
try {
    $stmt = $db->prepare('INSERT INTO records (id, user_id, record_data) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE record_data = ?');
    $stmt->execute([$data['record_id'], $data['user_id'], $data['record_data'], $data['record_data']]);
    jsonResponse(true, 'Record saved');
} catch (Exception $e) {
    http_response_code(500);
    jsonResponse(false, 'Database error: ' . $e->getMessage());
}
?>
