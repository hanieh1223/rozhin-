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

fwrite(STDOUT, "ROZHIN - Create administrator account\n");
$name = ask("Full name: ");
$phone = ask("Phone: ");
$email = ask("Email (optional): ");
fwrite(STDOUT, "Password (input will be visible in this terminal): ");
$password = trim((string) fgets(STDIN));
fwrite(STDOUT, "Confirm password: ");
$confirmation = trim((string) fgets(STDIN));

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
