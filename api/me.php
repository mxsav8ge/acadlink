<?php
require __DIR__ . '/lib/auth.php';

$user = require_auth();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    json_out([
        'message' => 'Authentication successful',
        'user' => [
            'id' => (int) $user['id'],
            'full_name' => $user['full_name'],
            'email' => $user['email'],
            'role' => $user['role']
        ]
    ]);
}

if ($method === 'PATCH') {
    $data = json_in();
    $fullName = trim($data['full_name'] ?? '');

    if ($fullName === '') {
        json_out(['error' => 'Full name is required'], 422);
    }

    if (mb_strlen($fullName) > 100) {
        json_out(['error' => 'Full name must not exceed 100 characters'], 422);
    }

    $stmt = db()->prepare(
        'UPDATE users SET full_name = ? WHERE id = ?'
    );
    $stmt->execute([$fullName, $user['id']]);

    if (get_bearer_token() === null) {
        if (session_status() !== PHP_SESSION_ACTIVE) {
            session_start();
        }
        $_SESSION['full_name'] = $fullName;
    }

    json_out([
        'message' => 'Profile updated successfully',
        'user' => [
            'id' => (int) $user['id'],
            'full_name' => $fullName,
            'email' => $user['email'],
            'role' => $user['role']
        ]
    ]);
}

json_out(['error' => 'Method not allowed'], 405);
