
<?php
require_once __DIR__ . '/_db.php';

function require_auth(array $allowed_roles = []): array
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_start();
    }

    if (empty($_SESSION['user_id'])) {
        json_out(['error' => 'Please log in first'], 401);
    }

    // Verify that the account still exists and is active.
    $stmt = db()->prepare(
        'SELECT id, full_name, email, role, status
         FROM users
         WHERE id = ?
         LIMIT 1'
    );

    $stmt->execute([$_SESSION['user_id']]);
    $user = $stmt->fetch();

    if (!$user || $user['status'] !== 'active') {
        $_SESSION = [];
        session_destroy();

        json_out(['error' => 'Account is inactive or unavailable'], 403);
    }

    // Check role permissions.
    if (
        !empty($allowed_roles) &&
        !in_array($user['role'], $allowed_roles, true)
    ) {
        json_out(['error' => 'You do not have permission to access this feature'], 403);
    }

    return $user;
}
