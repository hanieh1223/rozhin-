<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/../src/bootstrap.php';

function ask(string $label): string
{
    fwrite(STDOUT, $label);
    return trim((string) fgets(STDIN));
}

function askHidden(string $label): string
{
    fwrite(STDOUT, $label);

    if (PHP_OS_FAMILY === 'Windows' && function_exists('shell_exec')) {
        $command = 'powershell.exe -NoProfile -Command "$secure = Read-Host -Prompt ''Password'' -AsSecureString; $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure); try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }"';
        $value = @shell_exec($command);
        if (is_string($value) && trim($value) !== '') {
            return rtrim($value, "\r\n");
        }
    }

    if (PHP_OS_FAMILY !== 'Windows' && function_exists('shell_exec')) {
        $terminalState = trim((string) @shell_exec('stty -g 2>/dev/null'));
        if ($terminalState !== '') {
            @shell_exec('stty -echo');
            $value = fgets(STDIN);
            @shell_exec('stty ' . escapeshellarg($terminalState));
            fwrite(STDOUT, PHP_EOL);
            return trim((string) $value);
        }
    }

    fwrite(STDOUT, '(terminal cannot hide input; keep this session private) ');
    return trim((string) fgets(STDIN));
}

fwrite(STDOUT, "ROZHIN - Create administrator account\n");
$name = ask("Full name: ");
$phone = ask("Phone: ");
$email = ask("Email (optional): ");
$password = askHidden("Password (hidden): ");
$confirmation = askHidden("Confirm password (hidden): ");

if ($name === '' || $phone === '' || strlen($name) > 180 || strlen($phone) > 30) {
    fwrite(STDERR, "Name and phone are required and must be within the allowed length.\n");
    exit(1);
}
if ($email !== '' && (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 190)) {
    fwrite(STDERR, "Email address is invalid.\n");
    exit(1);
}
if (strlen($password) < 12 || strlen($password) > 4096 || $password !== $confirmation) {
    fwrite(STDERR, "Passwords must match and contain at least 12 characters.\n");
    exit(1);
}

try {
    $db = database();
    $check = $db->prepare('SELECT id FROM users WHERE phone = :phone OR (:email_check <> "" AND email = :email_value) LIMIT 1');
    $check->execute(['phone' => $phone, 'email_check' => $email, 'email_value' => $email]);
    if ($check->fetch()) {
        fwrite(STDERR, "An account with this phone or email already exists.\n");
        exit(1);
    }

    $insert = $db->prepare(
        "INSERT INTO users (full_name, email, phone, password_hash, role, is_active)
         VALUES (:name, :email, :phone, :password_hash, 'admin', 1)"
    );
    $insert->execute([
        'name' => $name,
        'email' => $email !== '' ? $email : null,
        'phone' => $phone,
        'password_hash' => password_hash($password, PASSWORD_DEFAULT),
    ]);
    fwrite(STDOUT, "Administrator created successfully. Do not share the password.\n");
} catch (Throwable $error) {
    fwrite(STDERR, "Unable to create administrator. Check backend/.env and database schema.\n");
    error_log((string) $error);
    exit(1);
}
