
<?php
require __DIR__ . '/lib/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Method not allowed'], 405);
}

$data = json_in();

$full_name = trim($data['full_name'] ?? '');
$email = strtolower(trim($data['email'] ?? ''));
$password = $data['password'] ?? '';
$role = strtolower(trim($data['role'] ?? 'tutee'));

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

// Only allow tutee and tutor registration.
// Adviser accounts must be created by an authorized administrator.
if (!in_array($role, ['tutee', 'tutor'], true)) {
    json_out(['error' => 'Invalid registration role'], 422);
}

try {
    $stmt = db()->prepare(
        'INSERT INTO users (full_name, email, password, role)
         VALUES (?, ?, ?, ?)'
    );

    $hashed_password = password_hash($password, PASSWORD_DEFAULT);

    $stmt->execute([
        $full_name,
        $email,
        $hashed_password,
        $role
    ]);

    json_out([
        'message' => 'Registration successful',
        'user' => [
            'id' => (int) db()->lastInsertId(),
            'full_name' => $full_name,
            'email' => $email,
            'role' => $role
        ]
    ], 201);

} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        json_out(['error' => 'Email is already registered'], 409);
    }

    throw $e;
}
