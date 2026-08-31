<?php
require_once 'config.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\SMTP;
use PHPMailer\PHPMailer\Exception;

require_once 'PHPMailer/Exception.php';
require_once 'PHPMailer/PHPMailer.php';
require_once 'PHPMailer/SMTP.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(false, 'Method not allowed');
}

$data = getPostData();
$email = trim($data['email'] ?? '');
$purpose = trim($data['purpose'] ?? '');

if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    jsonResponse(false, 'Valid email is required');
}

if (!in_array($purpose, ['register', 'reset'])) {
    jsonResponse(false, 'Invalid purpose. Use register or reset');
}

$db = getDB();

// Rate limiting: max 5 OTP requests per email per hour
$stmt = $db->prepare('SELECT COUNT(*) as cnt FROM otps WHERE email = ? AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)');
$stmt->execute([$email]);
$count = $stmt->fetch()['cnt'];
if ($count >= 5) {
    jsonResponse(false, 'Too many OTP requests. Please try again later.');
}

// Generate 6-digit OTP
$otp = str_pad(random_int(100000, 999999), 6, '0', STR_PAD_LEFT);
$expiresAt = date('Y-m-d H:i:s', strtotime('+5 minutes'));

// Invalidate previous unused OTPs for this email+purpose
$stmt = $db->prepare('UPDATE otps SET is_used = 1 WHERE email = ? AND purpose = ? AND is_used = 0');
$stmt->execute([$email, $purpose]);

// Store new OTP
$stmt = $db->prepare('INSERT INTO otps (email, otp_code, purpose, expires_at) VALUES (?, ?, ?, ?)');
$stmt->execute([$email, $otp, $purpose, $expiresAt]);

// Send email using PHP mail() function (InfinityFree compatible)
$subject = APP_NAME . ' - Your Verification Code';
$purposeText = $purpose === 'register' ? 'Email Verification' : 'Password Reset';

$htmlBody = '
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; background-color: #f5f3ff; margin: 0; padding: 20px; }
        .container { max-width: 500px; margin: 0 auto; background: white; border-radius: 16px; padding: 40px; box-shadow: 0 4px 20px rgba(124,58,237,0.1); }
        .logo { text-align: center; margin-bottom: 24px; }
        .logo-icon { width: 60px; height: 60px; background: linear-gradient(135deg, #8B5CF6, #6D28D9); border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; }
        .logo-icon span { color: white; font-size: 28px; }
        h1 { color: #1E1B4B; text-align: center; font-size: 22px; margin-bottom: 8px; }
        .subtitle { color: #6B7280; text-align: center; font-size: 14px; margin-bottom: 32px; }
        .otp-box { background: linear-gradient(135deg, #8B5CF6, #6D28D9); color: white; font-size: 32px; font-weight: bold; letter-spacing: 12px; text-align: center; padding: 20px; border-radius: 12px; margin: 24px 0; }
        .info { color: #6B7280; font-size: 13px; text-align: center; margin-top: 24px; }
        .footer { color: #9CA3AF; font-size: 12px; text-align: center; margin-top: 32px; border-top: 1px solid #EDE9FE; padding-top: 16px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="logo">
            <div class="logo-icon"><span>♥</span></div>
        </div>
        <h1>' . $purposeText . '</h1>
        <p class="subtitle">Your ' . APP_NAME . ' verification code is:</p>
        <div class="otp-box">' . $otp . '</div>
        <p class="info">This code expires in <strong>5 minutes</strong>.<br>If you didn\'t request this, please ignore this email.</p>
        <p class="footer">© ' . date('Y') . ' ' . APP_NAME . ' — Cardiac Toxicology Intelligence</p>
    </div>
</body>
</html>';

$mail = new PHPMailer(true);
$mailSent = false;
$errorMessage = '';

try {
    // Server settings
    $mail->isSMTP();
    $mail->Host       = SMTP_HOST;
    $mail->SMTPAuth   = true;
    $mail->Username   = SMTP_USER;
    $mail->Password   = SMTP_PASS;
    $mail->SMTPSecure = SMTP_SECURE === 'ssl' ? PHPMailer::ENCRYPTION_SMTPS : PHPMailer::ENCRYPTION_STARTTLS;
    $mail->Port       = SMTP_PORT;

    // Recipients
    $mail->setFrom(FROM_EMAIL, APP_NAME);
    $mail->addAddress($email);

    // Content
    $mail->isHTML(true);
    $mail->Subject = $subject;
    $mail->Body    = $htmlBody;

    $mail->send();
    $mailSent = true;
} catch (Exception $e) {
    $errorMessage = $mail->ErrorInfo;
} catch (\Exception $e) {
    $errorMessage = $e->getMessage();
}

if ($mailSent) {
    jsonResponse(true, 'OTP sent to your email');
} else {
    jsonResponse(false, 'Failed to send OTP email. SMTP Error: ' . $errorMessage . '. Please check your SMTP settings in config.php.');
}
?>
