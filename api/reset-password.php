<?php

require_once __DIR__ . '/lib/recovery.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Method not allowed'], 405);
}

$data = json_in();
$token = is_string($data['recovery_token'] ?? null)
    ? trim($data['recovery_token'])
    : '';
$password = $data['password'] ?? '';
$confirmPassword = $data['confirm_password'] ?? '';

if (!preg_match('/^[a-f0-9]{64}$/', $token)) {
    json_out(['error' => 'Invalid or expired recovery session'], 400);
}

if (!is_string($password) || !is_string($confirmPassword)) {
    json_out(['error' => 'Invalid password'], 422);
}

if (strlen($password) < 8) {
    json_out(['error' => 'Password must be at least 8 characters long'], 422);
}

if ($password !== $confirmPassword) {
    json_out(['error' => 'Passwords do not match'], 422);
}

$pdo = db();
$tokenHash = hash('sha256', $token);

try {
    $pdo->beginTransaction();

    $stmt = $pdo->prepare(
        'SELECT pr.id, pr.user_id
         FROM password_recoveries pr
         INNER JOIN users u ON u.id = pr.user_id
         INNER JOIN security_questions sq ON sq.user_id = u.id
         WHERE pr.token_hash = ?
           AND pr.expires_at > NOW()
           AND pr.otp_expires_at > NOW()
           AND pr.otp_verified_at IS NOT NULL
           AND u.status = ?
         LIMIT 1
         FOR UPDATE'
    );
    $stmt->execute([$tokenHash, 'active']);
    $recovery = $stmt->fetch();

    if (!$recovery) {
        $pdo->rollBack();
        json_out(['error' => 'Verify a current OTP before setting a new password'], 400);
    }

    $stmt = $pdo->prepare('UPDATE users SET password = ? WHERE id = ?');
    $stmt->execute([
        password_hash($password, PASSWORD_DEFAULT),
        $recovery['user_id']
    ]);

    $stmt = $pdo->prepare('DELETE FROM password_recoveries WHERE id = ?');
    $stmt->execute([$recovery['id']]);

    $stmt = $pdo->prepare(
        'UPDATE security_questions
         SET failed_attempts = 0, locked_until = NULL
         WHERE user_id = ?'
    );
    $stmt->execute([$recovery['user_id']]);

    $pdo->commit();

    json_out([
        'message' => 'Password reset successful. You can now sign in using your new password.'
    ]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    throw $e;
}
