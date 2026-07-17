<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Local XAMPP MySQL Configuration
define('DB_HOST', 'localhost'); // Default XAMPP host
define('DB_NAME', 'cardiotox'); // The local database name we will create
define('DB_USER', 'root');      // Default XAMPP username is root
define('DB_PASS', '');          // Default XAMPP password is empty
define('APP_NAME', 'CardioTox AI');
define('FROM_EMAIL', 'suryapraneethl24@gmail.com');

// SMTP Settings for PHPMailer
define('SMTP_HOST', 'smtp.gmail.com');                  // SMTP Server (e.g., smtp.gmail.com)
define('SMTP_PORT', 587);                               // SMTP Port (587 for TLS, 465 for SSL)
define('SMTP_USER', 'suryapraneethl24@gmail.com');      // SMTP Username (your Gmail address)
define('SMTP_PASS', 'pedz mwcb gqfg pcqk');          // SMTP App Password (generate from Google Account)
define('SMTP_SECURE', 'tls');                           // Encryption: 'tls' or 'ssl'

function getDB() {
    try {
        $pdo = new PDO(
            'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
            DB_USER,
            DB_PASS,
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            ]
        );
        return $pdo;
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Database connection failed']);
        exit();
    }
}

function jsonResponse($success, $message, $data = []) {
    echo json_encode(array_merge(['success' => $success, 'message' => $message], $data));
    exit();
}

function getPostData() {
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    if (!$data) {
        jsonResponse(false, 'Invalid request data');
    }
    return $data;
}
?>
