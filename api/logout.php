
<?php
require __DIR__ . '/lib/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Method not allowed'], 405);
}

// Expo clients revoke their bearer token instead of using a PHP session.
$token = get_bearer_token();
if ($token !== null) {
    $stmt = db()->prepare(
        'DELETE FROM user_tokens WHERE token_hash = ?'
    );
    $stmt->execute([hash('sha256', $token)]);

    json_out(['message' => 'Logout successful']);
}

session_start();

// Remove session data.
$_SESSION = [];

// Remove the session cookie from the browser/Postman.
if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();

    setcookie(
        session_name(),
        '',
        [
            'expires' => time() - 42000,
            'path' => $params['path'],
            'domain' => $params['domain'],
            'secure' => $params['secure'],
            'httponly' => $params['httponly'],
            'samesite' => 'Lax'
        ]
    );
}

session_destroy();

json_out([
    'message' => 'Logout successful'
]);
