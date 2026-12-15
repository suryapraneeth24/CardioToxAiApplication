<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Local XAMPP MySQL Configuration
define('DB_HOST', getenv('DB_HOST') ?: 'localhost'); // Default XAMPP host
define('DB_NAME', getenv('DB_NAME') ?: 'cardiotox'); // The local database name
define('DB_USER', getenv('DB_USER') ?: 'root');      // Default XAMPP username is root
define('DB_PASS', getenv('DB_PASS') ?: '');          // Default XAMPP password is empty
define('APP_NAME', 'CardioTox AI');
define('FROM_EMAIL', getenv('FROM_EMAIL') ?: 'noreply@cardiotox.local');

// SMTP Settings for PHPMailer (configured via environment variables, never hardcoded)
define('SMTP_HOST', getenv('SMTP_HOST') ?: 'smtp.gmail.com');
define('SMTP_PORT', (int)(getenv('SMTP_PORT') ?: 587));
define('SMTP_USER', getenv('SMTP_USER') ?: '');
define('SMTP_PASS', getenv('SMTP_PASS') ?: '');
define('SMTP_SECURE', getenv('SMTP_SECURE') ?: 'tls');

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
    if (!is_array($data)) {
        jsonResponse(false, 'Invalid request data');
    }
    return $data;
}

/**
 * Normalize client password input: accepts either 64-char SHA-256 hex `password_hash`
 * or plaintext `password` (which is SHA-256 normalized to match client payloads).
 */
function extractClientPasswordHash(array $data, string $hashKey = 'password_hash', string $plainKey = 'password'): string {
    $hash = trim((string)($data[$hashKey] ?? ''));
    if ($hash !== '') {
        return strtolower($hash);
    }
    $plain = (string)($data[$plainKey] ?? '');
    if ($plain !== '') {
        return hash('sha256', $plain);
    }
    return '';
}

/**
 * Verify password against bcrypt/Argon2 hash, with transparent upgrade for legacy SHA-256 hashes.
 */
function verifyAndUpgradeUserPassword(PDO $db, string $userId, string $clientHash, string $storedHash): bool {
    if ($clientHash === '' || $storedHash === '') {
        return false;
    }

    if (password_verify($clientHash, $storedHash)) {
        if (password_needs_rehash($storedHash, PASSWORD_DEFAULT)) {
            $newHash = password_hash($clientHash, PASSWORD_DEFAULT);
            $upd = $db->prepare('UPDATE users SET password_hash = ? WHERE id = ?');
            $upd->execute([$newHash, $userId]);
        }
        return true;
    }

    // Legacy compatibility: earlier users stored raw 64-char SHA-256 hex in users.password_hash
    if (preg_match('/^[a-f0-9]{64}$/i', $storedHash) && hash_equals(strtolower($storedHash), strtolower($clientHash))) {
        $upgradedHash = password_hash($clientHash, PASSWORD_DEFAULT);
        $upd = $db->prepare('UPDATE users SET password_hash = ? WHERE id = ?');
        $upd->execute([$upgradedHash, $userId]);
        return true;
    }

    return false;
}
?>
