<?php

require_once __DIR__ . '/db.php';

function recovery_security_questions(): array
{
    return [
        'What was the name of your first school?',
        'What city were you born in?',
        'What was the name of your first pet?',
        "What is your mother's maiden name?",
    ];
}

function normalize_security_answer(string $answer): string
{
    $normalized = preg_replace('/\s+/', ' ', trim($answer));
    return mb_strtolower($normalized ?? '', 'UTF-8');
}

function hash_security_answer(string $normalizedAnswer): string
{
    return password_hash(hash('sha256', $normalizedAnswer), PASSWORD_DEFAULT);
}

function verify_security_answer(string $normalizedAnswer, string $answerHash): bool
{
    return password_verify(hash('sha256', $normalizedAnswer), $answerHash);
}

function recovery_account_is_locked(array $securityQuestion): bool
{
    return !empty($securityQuestion['account_locked']);
}

function record_recovery_failure(PDO $pdo, int $userId): bool
{
    $stmt = $pdo->prepare(
        'UPDATE security_questions
         SET failed_attempts = LEAST(failed_attempts + 1, 5),
             locked_until = CASE
                 WHEN failed_attempts >= 4
                 THEN DATE_ADD(NOW(), INTERVAL 15 MINUTE)
                 ELSE locked_until
             END
         WHERE user_id = ?'
    );
    $stmt->execute([$userId]);

    $stmt = $pdo->prepare(
        'SELECT (locked_until IS NOT NULL AND locked_until > NOW()) AS account_locked
         FROM security_questions
         WHERE user_id = ?
         LIMIT 1'
    );
    $stmt->execute([$userId]);
    $securityQuestion = $stmt->fetch();

    return $securityQuestion && recovery_account_is_locked($securityQuestion);
}
