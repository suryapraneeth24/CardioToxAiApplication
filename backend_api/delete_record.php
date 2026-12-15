<?php
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    jsonResponse(false, 'Method not allowed');
}

$data = getPostData();
if (!isset($data['record_id']) || trim((string)$data['record_id']) === '') {
    jsonResponse(false, 'Missing record_id');
}

$db = getDB();
try {
    if (!empty($data['user_id'])) {
        $stmt = $db->prepare('DELETE FROM records WHERE id = ? AND user_id = ?');
        $stmt->execute([$data['record_id'], $data['user_id']]);
    } else {
        $stmt = $db->prepare('DELETE FROM records WHERE id = ?');
        $stmt->execute([$data['record_id']]);
    }
    jsonResponse(true, 'Record deleted');
} catch (Exception $e) {
    http_response_code(500);
    jsonResponse(false, 'Database error: ' . $e->getMessage());
}
?>
