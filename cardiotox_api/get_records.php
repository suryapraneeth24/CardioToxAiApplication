<?php
require_once 'config.php';

$userId = $_GET['user_id'] ?? null;
if (!$userId && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    $userId = $data['user_id'] ?? null;
}

if (!$userId) {
    jsonResponse(false, 'Missing user_id');
}

$db = getDB();
try {
    $stmt = $db->prepare('SELECT record_data FROM records WHERE user_id = ? ORDER BY created_at DESC');
    $stmt->execute([$userId]);
    $records = $stmt->fetchAll(PDO::FETCH_COLUMN);
    $decoded_records = array_map(function($r) { return json_decode($r, true); }, $records);
    jsonResponse(true, 'Records fetched', ['records' => $decoded_records]);
} catch (Exception $e) {
    http_response_code(500);
    jsonResponse(false, 'Database error: ' . $e->getMessage());
}
?>
