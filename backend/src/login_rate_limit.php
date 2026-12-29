<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

function loginAttemptIdentity(string $identifier): array
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    return [
        'identity_hash' => hash('sha256', strtolower(trim($identifier))),
        'ip_hash' => hash('sha256', $ip),
    ];
}

function enforceLoginRateLimit(PDO $db, string $identifier): void
{
    $keys = loginAttemptIdentity($identifier);
    $query = $db->prepare(
        'SELECT COUNT(*) FROM auth_login_attempts
         WHERE identity_hash = :identity_hash
           AND ip_hash = :ip_hash
           AND attempted_at >= DATE_SUB(NOW(), INTERVAL 15 MINUTE)'
    );
    $query->execute($keys);
    if ((int) $query->fetchColumn() >= 8) {
        header('Retry-After: 900');
        respond(['error' => 'تلاش‌های ورود بیش از حد مجاز بوده است. ۱۵ دقیقه دیگر دوباره تلاش کنید.'], 429);
    }
}

function recordFailedLogin(PDO $db, string $identifier): void
{
    $keys = loginAttemptIdentity($identifier);
    $db->exec('DELETE FROM auth_login_attempts WHERE attempted_at < DATE_SUB(NOW(), INTERVAL 1 DAY)');
    $insert = $db->prepare(
        'INSERT INTO auth_login_attempts (identity_hash, ip_hash) VALUES (:identity_hash, :ip_hash)'
    );
    $insert->execute($keys);
}

function clearLoginAttempts(PDO $db, string $identifier): void
{
    $keys = loginAttemptIdentity($identifier);
    $delete = $db->prepare(
        'DELETE FROM auth_login_attempts WHERE identity_hash = :identity_hash AND ip_hash = :ip_hash'
    );
    $delete->execute($keys);
}
