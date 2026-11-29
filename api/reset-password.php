<?php

require_once __DIR__ . '/lib/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Method not allowed'], 405);
}

$data = json_in();

$token = trim($data['token'] ?? '');
$password = $data['password'] ?? '';
$confirmPassword = $data['confirm_password'] ?? '';

if (!preg_match('/^[a-f0-9]{64}$/', $token)) {
    json_out(['error' => 'Invalid or expired reset link'], 400);
}

if (!is_string($password) || !is_string($confirmPassword)) {
    json_out(['error' => 'Invalid password'], 422);
}

if (strlen($password) < 8) {
    json_out([
        'error' => 'Password must be at least 8 characters long'
    ], 422);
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
         FROM password_resets pr
         INNER JOIN users u ON u.id = pr.user_id
         WHERE pr.token_hash = ?
           AND pr.expires_at > NOW()
           AND u.status = ?
         LIMIT 1
         FOR UPDATE'
    );

    $stmt->execute([$tokenHash, 'active']);
    $reset = $stmt->fetch();

    if (!$reset) {
        $pdo->rollBack();
        json_out([
            'error' => 'Invalid or expired reset link'
        ], 400);
    }

    $hashedPassword = password_hash(
        $password,
        PASSWORD_DEFAULT
    );

    $stmt = $pdo->prepare(
        'UPDATE users SET password = ? WHERE id = ?'
    );
    $stmt->execute([
        $hashedPassword,
        $reset['user_id']
    ]);

    // Delete the token so it cannot be used again.
    $stmt = $pdo->prepare(
        'DELETE FROM password_resets WHERE id = ?'
    );
    $stmt->execute([$reset['id']]);

    $pdo->commit();

    json_out([
        'message' => 'Password reset successful. You can now log in using your new password.'
    ]);

} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    throw $e;
}
