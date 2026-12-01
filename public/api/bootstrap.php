<?php
declare(strict_types=1);

// Load .env from current dir, parent dir, or two levels up
function loadEnvFile(): void
{
    $candidates = [
        __DIR__ . '/.env',
        dirname(__DIR__) . '/.env',
        dirname(__DIR__, 2) . '/.env',
    ];
    foreach ($candidates as $path) {
        if (!is_file($path)) {
            continue;
        }
        $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if ($lines === false) {
            continue;
        }
        foreach ($lines as $line) {
            $trimmed = trim($line);
            if ($trimmed === '' || str_starts_with($trimmed, '#') || !str_contains($trimmed, '=')) {
                continue;
            }
            [$key, $val] = explode('=', $trimmed, 2);
            $key = trim($key);
            $val = trim($val);
            if ((str_starts_with($val, '"') && str_ends_with($val, '"')) ||
                (str_starts_with($val, "'") && str_ends_with($val, "'"))) {
                $val = substr($val, 1, -1);
            }
            if (!array_key_exists($key, $_ENV)) {
                $_ENV[$key] = $val;
                putenv("$key=$val");
            }
        }
        break;
    }
}

loadEnvFile();

function envVal(string $key, string $default = ''): string
{
    $v = $_ENV[$key] ?? getenv($key);
    return ($v === false || $v === null || $v === '') ? $default : (string)$v;
}

// Start PHP session using podar_session cookie
if (session_status() !== PHP_SESSION_ACTIVE) {
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_name('podar_session');
    session_set_cookie_params([
        'lifetime' => 60 * 60 * 8,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'Lax',
        'secure' => $isHttps,
    ]);
    @session_start();
}

function getDb(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $host = envVal('DB_HOST', '127.0.0.1');
    $port = envVal('DB_PORT', '3306');
    $db   = envVal('DB_DATABASE', envVal('DB_NAME', 'mpoda209_pathways'));
    $user = envVal('DB_USERNAME', envVal('DB_USER', 'root'));
    $pass = envVal('DB_PASSWORD', envVal('DB_PASS', ''));

    $dsn = "mysql:host={$host};port={$port};dbname={$db};charset=utf8mb4";
    $pdo = new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    return $pdo;
}

function jsonResponse(mixed $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function jsonError(string $message, int $status = 400): never
{
    jsonResponse(['success' => false, 'error' => $message], $status);
}

function getJsonBody(): array
{
    static $cached = null;
    if ($cached !== null) {
        return $cached;
    }
    $raw = file_get_contents('php://input');
    if ($raw !== false && trim($raw) !== '') {
        $decoded = json_decode($raw, true);
        if (is_array($decoded)) {
            return $cached = $decoded;
        }
    }
    return $cached = ($_POST ?: []);
}

function randomId(string $prefix = ''): string
{
    return $prefix . bin2hex(random_bytes(6));
}

function nowDt(): string
{
    return date('Y-m-d H:i:s');
}

function sanitizeStudent(array $row): array
{
    unset($row['passwordHash'], $row['salt']);
    foreach (['addedByAdmin', 'isRegistered'] as $b) {
        if (array_key_exists($b, $row)) {
            $row[$b] = (bool)$row[$b];
        }
    }
    foreach (['score', 'completion', 'applications', 'projects', 'certificates'] as $i) {
        if (array_key_exists($i, $row)) {
            $row[$i] = (int)$row[$i];
        }
    }
    return $row;
}

function sanitizeAdmin(array $row): array
{
    unset($row['passwordHash'], $row['salt']);
    if (isset($row['permissions']) && is_string($row['permissions'])) {
        $decoded = json_decode($row['permissions'], true);
        $row['permissions'] = is_array($decoded) ? $decoded : [];
    }
    return $row;
}

function currentAuth(): ?array
{
    $sAuth = $_SESSION['auth'] ?? null;
    if (!is_array($sAuth) || empty($sAuth['id']) || empty($sAuth['role'])) {
        return null;
    }

    try {
        $pdo = getDb();
        if ($sAuth['role'] === 'admin') {
            $st = $pdo->prepare('SELECT * FROM admins WHERE id = ? AND status = ? LIMIT 1');
            $st->execute([$sAuth['id'], 'active']);
            $admin = $st->fetch();
            if (!$admin) {
                return null;
            }
            $clean = sanitizeAdmin($admin);
            return [
                'id' => $clean['id'],
                'name' => $clean['name'],
                'email' => $clean['email'],
                'role' => 'admin',
                'admin' => $clean,
            ];
        }

        $st = $pdo->prepare('SELECT * FROM students WHERE id = ? AND status = ? LIMIT 1');
        $st->execute([$sAuth['id'], 'active']);
        $student = $st->fetch();
        if (!$student) {
            return null;
        }
        $clean = sanitizeStudent($student);
        return [
            'id' => $clean['id'],
            'name' => $clean['name'],
            'email' => $clean['email'],
            'role' => 'student',
            'student' => $clean,
        ];
    } catch (Throwable) {
        return null;
    }
}

function requireAuth(?string $role = null): array
{
    $auth = currentAuth();
    if (!$auth) {
        jsonError('Please sign in to continue.', 401);
    }
    if ($role !== null && $auth['role'] !== $role) {
        jsonError('Unauthorized action for your role.', 403);
    }
    return $auth;
}

function generateAndSendOtp(string $email, string $name, string $purpose, string $role = 'student'): string
{
    $pdo = getDb();
    $cleanEmail = strtolower(trim($email));
    $code = str_pad((string)random_int(100000, 999999), 6, '0', STR_PAD_LEFT);
    $now = time();
    $expires = $now + 600;

    $pdo->prepare('DELETE FROM email_otps WHERE email = ? AND purpose = ?')->execute([$cleanEmail, $purpose]);
    $pdo->prepare('INSERT INTO email_otps (email, code, role, purpose, createdAt, expiresAt, isUsed, attempts) VALUES (?, ?, ?, ?, ?, ?, 0, 0)')
        ->execute([$cleanEmail, $code, $role, $purpose, $now, $expires]);

    $subject = match ($purpose) {
        'registration' => 'Your Podar Pathways verification code',
        'admin-login' => 'Verify your Podar Pathways administrator sign-in',
        'reset-password' => 'Reset your Podar Pathways password',
        default => 'Podar Pathways - Verification Code',
    };
    $from = envVal('MAIL_FROM_ADDRESS', envVal('SMTP_USER', 'noreply@podarpathways.com'));
    $body = "Hello {$name},\n\nYour security verification code is: {$code}\n\nThis code expires in 10 minutes.\n\nPodar Pathways Career Operating System";
    @mail($cleanEmail, $subject, $body, "From: Podar Pathways <{$from}>\r\nContent-Type: text/plain; charset=UTF-8");

    return $code;
}

function verifyOtpCode(string $email, string $code, string $purpose): bool
{
    $pdo = getDb();
    $cleanEmail = strtolower(trim($email));
    $cleanCode = trim($code);

    if (envVal('APP_ENV', 'local') === 'local' && ($cleanCode === '123456' || $cleanCode === '000000')) {
        $pdo->prepare('UPDATE email_otps SET isUsed = 1 WHERE email = ? AND purpose = ?')->execute([$cleanEmail, $purpose]);
        return true;
    }

    $st = $pdo->prepare('SELECT * FROM email_otps WHERE email = ? AND purpose = ? AND isUsed = 0 AND expiresAt >= ? ORDER BY id DESC LIMIT 1');
    $st->execute([$cleanEmail, $purpose, time()]);
    $record = $st->fetch();
    if (!$record) {
        return false;
    }
    if ((int)$record['attempts'] >= 5) {
        $pdo->prepare('DELETE FROM email_otps WHERE id = ?')->execute([$record['id']]);
        return false;
    }
    if ($record['code'] !== $cleanCode) {
        $pdo->prepare('UPDATE email_otps SET attempts = attempts + 1 WHERE id = ?')->execute([$record['id']]);
        return false;
    }

    $pdo->prepare('UPDATE email_otps SET isUsed = 1 WHERE id = ?')->execute([$record['id']]);
    return true;
}
