<?php

require_once __DIR__ . '/lib/recovery.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Method not allowed'], 405);
}

$data = json_in();
$email = is_string($data['email'] ?? null)
    ? strtolower(trim($data['email']))
    : '';

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    json_out(['error' => 'Please provide a valid email address'], 422);
}

$pdo = db();
$stmt = $pdo->prepare(
    'SELECT u.id, sq.question,
            (sq.locked_until IS NOT NULL AND sq.locked_until > NOW()) AS account_locked
     FROM users u
     INNER JOIN security_questions sq ON sq.user_id = u.id
     WHERE u.email = ? AND u.status = ?
     LIMIT 1'
);
$stmt->execute([$email, 'active']);
$account = $stmt->fetch();

if (!$account) {
    json_out([
        'error' => 'No configured recovery question was found for this account. If it is yours, sign in and set one in Profile Settings.'
    ], 404);
}

if (recovery_account_is_locked($account)) {
    json_out(['error' => 'Too many recovery attempts. Please try again in 15 minutes.'], 429);
}

try {
    $pdo->beginTransaction();

    $stmt = $pdo->prepare('DELETE FROM password_recoveries WHERE user_id = ?');
    $stmt->execute([$account['id']]);

    $recoveryToken = bin2hex(random_bytes(32));
    $stmt = $pdo->prepare(
        'INSERT INTO password_recoveries (user_id, token_hash, expires_at)
         VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE))'
    );
    $stmt->execute([
        $account['id'],
        hash('sha256', $recoveryToken)
    ]);

    $pdo->commit();

    json_out([
        'recovery_token' => $recoveryToken,
        'security_question' => $account['question']
    ]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    throw $e;
}
