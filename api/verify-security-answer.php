<?php

require_once __DIR__ . '/lib/recovery.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Method not allowed'], 405);
}

$data = json_in();
$token = is_string($data['recovery_token'] ?? null)
    ? trim($data['recovery_token'])
    : '';
$answer = $data['security_answer'] ?? '';

if (!preg_match('/^[a-f0-9]{64}$/', $token) || !is_string($answer)) {
    json_out(['error' => 'Invalid or expired recovery session'], 400);
}

$normalizedAnswer = normalize_security_answer($answer);
if ($normalizedAnswer === '' || mb_strlen($normalizedAnswer) > 200) {
    json_out(['error' => 'Enter your security answer'], 422);
}

$pdo = db();
$tokenHash = hash('sha256', $token);

try {
    $pdo->beginTransaction();

    $stmt = $pdo->prepare(
        'SELECT pr.id, pr.user_id, pr.answer_attempts, sq.answer_hash,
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

    if (!$recovery) {
        $pdo->rollBack();
        json_out(['error' => 'Invalid or expired recovery session'], 400);
    }

    if (recovery_account_is_locked($recovery)) {
        $pdo->rollBack();
        json_out(['error' => 'Too many recovery attempts. Please try again in 15 minutes.'], 429);
    }

    if (!verify_security_answer($normalizedAnswer, $recovery['answer_hash'])) {
        $locked = record_recovery_failure($pdo, (int) $recovery['user_id']);
        $attempts = (int) $recovery['answer_attempts'] + 1;

        if ($attempts >= 5) {
            $stmt = $pdo->prepare('DELETE FROM password_recoveries WHERE id = ?');
            $stmt->execute([$recovery['id']]);
        } else {
            $stmt = $pdo->prepare(
                'UPDATE password_recoveries
                 SET answer_attempts = answer_attempts + 1
                 WHERE id = ?'
            );
            $stmt->execute([$recovery['id']]);
        }

        $pdo->commit();
        json_out([
            'error' => $locked
                ? 'Too many recovery attempts. Please try again in 15 minutes.'
                : 'That answer was not recognized. Please try again.'
        ], $locked ? 429 : 401);
    }

    $otp = (string) random_int(100000, 999999);
    $stmt = $pdo->prepare(
        'UPDATE password_recoveries
         SET otp_hash = ?, otp_expires_at = DATE_ADD(NOW(), INTERVAL 5 MINUTE),
             otp_attempts = 0, otp_verified_at = NULL
         WHERE id = ?'
    );
    $stmt->execute([
        password_hash($otp, PASSWORD_DEFAULT),
        $recovery['id']
    ]);

    $pdo->commit();

    json_out([
        'demo_otp' => $otp,
        'expires_in_seconds' => 300,
        'message' => 'OTP generated. Enter it within five minutes.'
    ]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    throw $e;
}
