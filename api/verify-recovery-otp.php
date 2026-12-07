<?php

require_once __DIR__ . '/lib/recovery.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Method not allowed'], 405);
}

$data = json_in();
$token = is_string($data['recovery_token'] ?? null)
    ? trim($data['recovery_token'])
    : '';
$otp = is_string($data['otp'] ?? null)
    ? trim($data['otp'])
    : '';

if (
    !preg_match('/^[a-f0-9]{64}$/', $token) ||
    !preg_match('/^[0-9]{6}$/', $otp)
) {
    json_out(['error' => 'Enter the six-digit OTP'], 422);
}

$pdo = db();
$tokenHash = hash('sha256', $token);

try {
    $pdo->beginTransaction();

    $stmt = $pdo->prepare(
        'SELECT pr.id, pr.user_id, pr.otp_hash, pr.otp_expires_at,
                pr.otp_attempts,
                (pr.otp_expires_at IS NOT NULL AND pr.otp_expires_at > NOW()) AS otp_current,
                (sq.locked_until IS NOT NULL AND sq.locked_until > NOW()) AS account_locked
         FROM password_recoveries pr
         INNER JOIN users u ON u.id = pr.user_id
         INNER JOIN security_questions sq ON sq.user_id = u.id
         WHERE pr.token_hash = ?
           AND pr.expires_at > NOW()
           AND u.status = ?
         LIMIT 1
         FOR UPDATE'
    );
    $stmt->execute([$tokenHash, 'active']);
    $recovery = $stmt->fetch();

    if (!$recovery || empty($recovery['otp_hash'])) {
        $pdo->rollBack();
        json_out(['error' => 'Invalid or expired recovery session'], 400);
    }

    if (recovery_account_is_locked($recovery)) {
        $pdo->rollBack();
        json_out(['error' => 'Too many recovery attempts. Please try again in 15 minutes.'], 429);
    }

    if (empty($recovery['otp_current'])) {
        $pdo->rollBack();
        json_out(['error' => 'The OTP has expired. Start password recovery again.'], 400);
    }

    if (!password_verify($otp, $recovery['otp_hash'])) {
        $locked = record_recovery_failure($pdo, (int) $recovery['user_id']);
        $attempts = (int) $recovery['otp_attempts'] + 1;

        if ($attempts >= 5) {
            $stmt = $pdo->prepare('DELETE FROM password_recoveries WHERE id = ?');
            $stmt->execute([$recovery['id']]);
        } else {
            $stmt = $pdo->prepare(
                'UPDATE password_recoveries
                 SET otp_attempts = otp_attempts + 1
                 WHERE id = ?'
            );
            $stmt->execute([$recovery['id']]);
        }

        $pdo->commit();
        json_out([
            'error' => $locked
                ? 'Too many recovery attempts. Please try again in 15 minutes.'
                : 'That OTP is incorrect. Please try again.'
        ], $locked ? 429 : 401);
    }

    $stmt = $pdo->prepare(
        'UPDATE password_recoveries
         SET otp_hash = NULL, otp_verified_at = NOW()
         WHERE id = ?'
    );
    $stmt->execute([$recovery['id']]);

    $pdo->commit();
    json_out(['message' => 'OTP verified. You can set a new password.']);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    throw $e;
}
