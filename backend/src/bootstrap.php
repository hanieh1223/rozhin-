<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
header("Content-Security-Policy: frame-ancestors 'none'");
header('Cache-Control: no-store, private');

$localEnvironmentFile = __DIR__ . '/../.env';
$localEnvironment = is_file($localEnvironmentFile) ? (parse_ini_file($localEnvironmentFile, false, INI_SCANNER_RAW) ?: []) : [];

function setting(string $key): string
{
    global $localEnvironment;
    $environmentValue = getenv($key);
    if ($environmentValue !== false && $environmentValue !== '') {
        return (string) $environmentValue;
    }
    return (string) ($localEnvironment[$key] ?? '');
}

$allowedOrigin = trim(setting('ROZHIN_ALLOWED_ORIGIN'));
$requestOrigin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
if ($allowedOrigin !== '' && hash_equals($allowedOrigin, $requestOrigin)) {
    header('Access-Control-Allow-Origin: ' . $allowedOrigin);
    header('Access-Control-Allow-Credentials: true');
    header('Vary: Origin');
}
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function respond(array $payload, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function database(): PDO
{
    static $connection = null;
    if ($connection instanceof PDO) {
        return $connection;
    }

    $host = trim(setting('ROZHIN_DB_HOST'));
    $name = trim(setting('ROZHIN_DB_NAME'));
    $user = setting('ROZHIN_DB_USER');
    $password = setting('ROZHIN_DB_PASSWORD');
    $portValue = trim(setting('ROZHIN_DB_PORT'));
    $port = $portValue === '' ? 3306 : filter_var($portValue, FILTER_VALIDATE_INT);

    if ($host === '' || $name === '' || $user === '' ||
        $port === false || $port < 1 || $port > 65535) {
        throw new RuntimeException('Database environment is not configured.');
    }

    $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $host, $port, $name);
    $connection = new PDO($dsn, $user, $password, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    return $connection;
}
