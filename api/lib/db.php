<?php
// Shared helpers for every API file:  require __DIR__ . '/_db.php';
//
// Database settings are loaded from the server config when available, or from
// config.local.php for local development. Never commit either config file.

declare(strict_types=1);

function load_config(): array {
    $serverConfigs = [
        __DIR__ . '/../../../config.php',
        __DIR__ . '/../../config.php',
    ];

    foreach ($serverConfigs as $serverConfig) {
        if (is_file($serverConfig)) {
            return require $serverConfig;
        }
    }

    $local = __DIR__ . '/../config.local.php';
    if (is_file($local)) {
        return require $local;
    }

    error_log('Database configuration file was not found.');
    json_out([
        'error' => 'Database configuration is unavailable on this server.'
    ], 500);
}

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $c = load_config();
    $pdo = new PDO(
        "mysql:host={$c['db_host']};dbname={$c['db_name']};charset=utf8mb4",
        $c['db_user'], $c['db_pass'],
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
    );
    return $pdo;
}

function json_out($data, int $status = 200): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data);
    exit;
}

function json_in(): array {
    $data = json_decode(file_get_contents('php://input') ?: '', true);
    return is_array($data) ? $data : [];
}

function configure_api_cors(): void {
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';

    if (preg_match('#^http://(localhost|127\.0\.0\.1):\d+$#', $origin)) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, Authorization');
        header('Vary: Origin');

        if (strtolower($_SERVER['HTTP_ACCESS_CONTROL_REQUEST_PRIVATE_NETWORK'] ?? '') === 'true') {
            header('Access-Control-Allow-Private-Network: true');
        }
    }

    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

configure_api_cors();

// Turn any uncaught error into a JSON 500. The details go to the PHP error log
// (on the server: your private log page), not to the browser.
set_exception_handler(function (Throwable $e) {
    error_log($e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    json_out(['error' => 'Server error'], 500);
});
