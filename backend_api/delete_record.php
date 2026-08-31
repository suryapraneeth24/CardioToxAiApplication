<?php
require_once 'config.php';
$data = getPostData();
if (!isset($data['record_id'])) {
    jsonResponse(false, 'Missing record_id');
}
$db = getDB();
try {
    $stmt = $db->prepare('DELETE FROM records WHERE id = ?');
    $stmt->execute([$data['record_id']]);
    jsonResponse(true, 'Record deleted');
} catch (Exception $e) {
    http_response_code(500);
    jsonResponse(false, 'Database error: ' . $e->getMessage());
}
?>
