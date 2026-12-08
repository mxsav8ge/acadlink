
<?php
require_once __DIR__ . '/db.php';

function get_bearer_token(): ?string
{
    $authorization = $_SERVER['HTTP_AUTHORIZATION'] ?? '';

    if ($authorization === '' && function_exists('getallheaders')) {
        foreach (getallheaders() as $name => $value) {
            if (strcasecmp($name, 'Authorization') === 0) {
                $authorization = $value;
                break;
            }
        }
    }

    if ($authorization === '') {
        return null;
    }

    if (!preg_match('/^Bearer\s+([a-f0-9]{64})$/i', trim($authorization), $matches)) {
        json_out(['error' => 'Invalid authorization token'], 401);
    }

    return $matches[1];
}

function require_auth(array $allowed_roles = []): array
{
    $token = get_bearer_token();

    if ($token !== null) {
        $tokenHash = hash('sha256', $token);
        $stmt = db()->prepare(
            'SELECT u.id, u.full_name, u.email, u.role, u.status
             FROM user_tokens t
             JOIN users u ON u.id = t.user_id
             WHERE t.token_hash = ? AND t.expires_at > NOW()
             LIMIT 1'
        );
        $stmt->execute([$tokenHash]);
        $user = $stmt->fetch();

        if (!$user) {
            json_out(['error' => 'Your login has expired. Please sign in again.'], 401);
        }

        if ($user['status'] !== 'active') {
            $stmt = db()->prepare('DELETE FROM user_tokens WHERE token_hash = ?');
            $stmt->execute([$tokenHash]);
            json_out(['error' => 'Account is inactive or unavailable'], 403);
        }
    } else {
        if (session_status() !== PHP_SESSION_ACTIVE) {
            session_start();
        }

        if (empty($_SESSION['user_id'])) {
            json_out(['error' => 'Please log in first'], 401);
        }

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
