<?php

require_once __DIR__ . '/lib/mailer.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Method not allowed'], 405);
}

$data = json_in();
$email = strtolower(trim($data['email'] ?? ''));

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    json_out(['error' => 'Please provide a valid email address'], 422);
}

$pdo = db();

$stmt = $pdo->prepare(
    'SELECT id, full_name, email
     FROM users
     WHERE email = ? AND status = ?
     LIMIT 1'
);
$stmt->execute([$email, 'active']);

$user = $stmt->fetch();

// Use the same response whether the account exists or not.
$response = [
    'message' => 'If an active account exists with that email, a password reset link will be sent.'
];

if (!$user) {
    json_out($response);
}

try {
    $pdo->beginTransaction();

    // Remove any previous reset request for this user.
    $stmt = $pdo->prepare(
        'DELETE FROM password_resets WHERE user_id = ?'
    );
    $stmt->execute([$user['id']]);

    // Generate a secure, random token.
    $token = bin2hex(random_bytes(32));
    $tokenHash = hash('sha256', $token);

    // Save only the token hash.
    $stmt = $pdo->prepare(
        'INSERT INTO password_resets
         (user_id, token_hash, expires_at)
         VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 MINUTE))'
    );

    $stmt->execute([$user['id'], $tokenHash]);

    $pdo->commit();

    // Build React reset-password URL dynamically (works locally, on staging, and in production).
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if (!preg_match('#^https?://[a-zA-Z0-9.\-:]+$#', $origin)) {
        $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
        $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
        $origin = $scheme . '://' . $host;
    }
    $resetUrl = rtrim($origin, '/') . '/reset-password?token=' . urlencode($token);

    // Send actual email.
    if (!send_password_reset_email(
        $user['email'],
        $user['full_name'],
        $resetUrl
    )) {
        // Remove the unusable token if email delivery fails.
        $stmt = $pdo->prepare(
            'DELETE FROM password_resets WHERE user_id = ?'
        );
        $stmt->execute([$user['id']]);

        error_log('Password reset email could not be delivered.');

    }

} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    throw $e;
}

json_out($response);
