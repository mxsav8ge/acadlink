<?php
require __DIR__ . '/lib/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Method not allowed'], 405);
}

$data = json_in();
$email = is_string($data['email'] ?? null)
    ? strtolower(trim($data['email']))
    : '';
$password = is_string($data['password'] ?? null)
    ? $data['password']
    : '';

if ($email === '' || $password === '') {
    json_out(['error' => 'Email and password are required'], 422);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    json_out(['error' => 'Invalid email address'], 422);
}

$stmt = db()->prepare(
    'SELECT id, full_name, email, password, role, status
     FROM users
     WHERE email = ?
     LIMIT 1'
);
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password'])) {
    json_out(['error' => 'Incorrect email or password'], 401);
}

if ($user['status'] !== 'active') {
    json_out(['error' => 'Your account is inactive'], 403);
}

$token = bin2hex(random_bytes(32));
$pdo = db();
$pdo->beginTransaction();

$stmt = $pdo->prepare(
    'DELETE FROM user_tokens
     WHERE user_id = ? AND expires_at <= NOW()'
);
$stmt->execute([$user['id']]);

$stmt = $pdo->prepare(
    'INSERT INTO user_tokens (user_id, token_hash, expires_at)
     VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 DAY))'
);
$stmt->execute([
    $user['id'],
    hash('sha256', $token)
]);

$pdo->commit();

json_out([
    'message' => 'Login successful',
    'token' => $token,
    'expires_in' => 2592000,
    'user' => [
        'id' => (int) $user['id'],
        'full_name' => $user['full_name'],
        'email' => $user['email'],
        'role' => $user['role']
    ]
]);
