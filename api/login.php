<?php
require __DIR__ . '/lib/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Method not allowed'], 405);
}

// Start PHP session
session_start();

$data = json_in();

$email = strtolower(trim($data['email'] ?? ''));
$password = $data['password'] ?? '';

// Validate input
if ($email === '' || $password === '') {
    json_out(['error' => 'Email and password are required'], 422);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    json_out(['error' => 'Invalid email address'], 422);
}

// Find user
$stmt = db()->prepare(
    'SELECT id, full_name, email, password, role, status
     FROM users
     WHERE email = ?
     LIMIT 1'
);

$stmt->execute([$email]);
$user = $stmt->fetch();

// Verify account and password
if (!$user || !password_verify($password, $user['password'])) {
    json_out(['error' => 'Incorrect email or password'], 401);
}

// Check account status
if ($user['status'] !== 'active') {
    json_out(['error' => 'Your account is inactive'], 403);
}

// Prevent session fixation
session_regenerate_id(true);

// Save authenticated user information
$_SESSION['user_id'] = (int) $user['id'];
$_SESSION['full_name'] = $user['full_name'];
$_SESSION['email'] = $user['email'];
$_SESSION['role'] = $user['role'];

json_out([
    'message' => 'Login successful',
    'user' => [
        'id' => (int) $user['id'],
        'full_name' => $user['full_name'],
        'email' => $user['email'],
        'role' => $user['role']
    ]
]);
