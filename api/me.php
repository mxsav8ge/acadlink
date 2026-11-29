<?php
require __DIR__ . '/lib/auth.php';

$user = require_auth();

json_out([
    'message' => 'Authentication successful',
    'user' => [
        'id' => (int) $user['id'],
        'full_name' => $user['full_name'],
        'email' => $user['email'],
        'role' => $user['role']
    ]
]);
