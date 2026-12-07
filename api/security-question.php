<?php

require_once __DIR__ . '/lib/auth.php';
require_once __DIR__ . '/lib/recovery.php';

if (!in_array($_SERVER['REQUEST_METHOD'], ['GET', 'POST'], true)) {
    json_out(['error' => 'Method not allowed'], 405);
}

$user = require_auth();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = db()->prepare(
        'SELECT question FROM security_questions WHERE user_id = ? LIMIT 1'
    );
    $stmt->execute([$user['id']]);
    $securityQuestion = $stmt->fetch();

    json_out([
        'configured' => (bool) $securityQuestion,
        'question' => $securityQuestion['question'] ?? null,
        'questions' => recovery_security_questions()
    ]);
}

$data = json_in();
$question = is_string($data['question'] ?? null)
    ? trim($data['question'])
    : '';
$answer = $data['answer'] ?? '';
$currentPassword = $data['current_password'] ?? '';
$normalizedAnswer = is_string($answer) ? normalize_security_answer($answer) : '';

if (
    !in_array($question, recovery_security_questions(), true) ||
    !is_string($answer) ||
    mb_strlen($normalizedAnswer) < 2 ||
    mb_strlen($normalizedAnswer) > 200 ||
    !is_string($currentPassword) ||
    $currentPassword === ''
) {
    json_out(['error' => 'Choose a security question, answer it, and enter your current password'], 422);
}

$pdo = db();
$stmt = $pdo->prepare('SELECT password FROM users WHERE id = ? LIMIT 1');
$stmt->execute([$user['id']]);
$passwordHash = $stmt->fetchColumn();

if (!$passwordHash || !password_verify($currentPassword, $passwordHash)) {
    json_out(['error' => 'Your current password is incorrect'], 401);
}

$pdo->beginTransaction();

$stmt = $pdo->prepare('DELETE FROM password_recoveries WHERE user_id = ?');
$stmt->execute([$user['id']]);

$stmt = $pdo->prepare(
    'INSERT INTO security_questions (user_id, question, answer_hash)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE
       question = VALUES(question),
       answer_hash = VALUES(answer_hash),
       failed_attempts = 0,
       locked_until = NULL'
);
$stmt->execute([
    $user['id'],
    $question,
    hash_security_answer($normalizedAnswer)
]);

$pdo->commit();

json_out(['message' => 'Security question saved.']);
