
<?php
require __DIR__ . '/lib/db.php';
require_once __DIR__ . '/lib/recovery.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Method not allowed'], 405);
}

$data = json_in();

$full_name = is_string($data['full_name'] ?? null)
    ? trim($data['full_name'])
    : '';
$email = is_string($data['email'] ?? null)
    ? strtolower(trim($data['email']))
    : '';
$password = is_string($data['password'] ?? null)
    ? $data['password']
    : '';
$role = is_string($data['role'] ?? null)
    ? strtolower(trim($data['role']))
    : 'tutee';
$security_question = is_string($data['security_question'] ?? null)
    ? trim($data['security_question'])
    : '';
$security_answer = is_string($data['security_answer'] ?? null)
    ? trim($data['security_answer'])
    : '';
$normalized_security_answer = normalize_security_answer($security_answer);

// Validate full name
if ($full_name === '' || mb_strlen($full_name) > 100) {
    json_out(['error' => 'Full name is required (maximum 100 characters)'], 422);
}

// Validate email
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    json_out(['error' => 'Please enter a valid email address'], 422);
}

// Validate password
if (strlen($password) < 8) {
    json_out(['error' => 'Password must be at least 8 characters'], 422);
}

if (
    !in_array($security_question, recovery_security_questions(), true) ||
    mb_strlen($normalized_security_answer) < 2 ||
    mb_strlen($security_answer) > 200
) {
    json_out(['error' => 'Choose a security question and provide an answer'], 422);
}

// Only allow tutee and tutor registration.
// Adviser accounts must be created by an authorized administrator.
if (!in_array($role, ['tutee', 'tutor'], true)) {
    json_out(['error' => 'Invalid registration role'], 422);
}

try {
    $pdo = db();
    $hashed_password = password_hash($password, PASSWORD_DEFAULT);

    $pdo->beginTransaction();

    $stmt = $pdo->prepare(
        'INSERT INTO users (full_name, email, password, role)
         VALUES (?, ?, ?, ?)'
    );
    $stmt->execute([$full_name, $email, $hashed_password, $role]);
    $userId = (int) $pdo->lastInsertId();

    $stmt = $pdo->prepare(
        'INSERT INTO security_questions (user_id, question, answer_hash)
         VALUES (?, ?, ?)'
    );
    $stmt->execute([
        $userId,
        $security_question,
        hash_security_answer($normalized_security_answer)
    ]);

    $pdo->commit();

    json_out([
        'message' => 'Registration successful',
        'user' => [
            'id' => $userId,
            'full_name' => $full_name,
            'email' => $email,
            'role' => $role
        ]
    ], 201);

} catch (PDOException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    if ($e->getCode() === '23000') {
        json_out(['error' => 'Email is already registered'], 409);
    }

    throw $e;
}
