<?php
declare(strict_types=1);

function handleSystemRoutes(string $method, string $path): bool
{
    if ($method === 'GET' && $path === '/api/health') {
        $dbStatus = 'connected';
        try {
            getDb()->query('SELECT 1');
        } catch (Throwable $e) {
            $dbStatus = 'error: ' . $e->getMessage();
        }
        jsonResponse([
            'status' => 'ok',
            'server' => 'Pure PHP ' . PHP_VERSION,
            'database' => $dbStatus,
            'driver' => 'mysql',
            'time' => date(DATE_ATOM),
        ]);
    }

    if ($method === 'GET' && $path === '/api/settings') {
        $rows = getDb()->query('SELECT setting_key, setting_value FROM settings')->fetchAll();
        $out = [];
        foreach ($rows as $r) {
            $out[$r['setting_key']] = $r['setting_value'];
        }
        jsonResponse($out);
    }

    if ($method === 'GET' && $path === '/api/settings/start-page') {
        $st = getDb()->prepare('SELECT setting_value FROM settings WHERE setting_key = ? LIMIT 1');
        $st->execute(['start_page']);
        $val = $st->fetchColumn();
        jsonResponse(['startPage' => $val ?: 'home']);
    }

    if ($method === 'PUT' && $path === '/api/settings/start-page') {
        $body = getJsonBody();
        $page = (string)($body['startPage'] ?? 'home');
        getDb()->prepare('INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)')
            ->execute(['start_page', $page]);
        jsonResponse(['success' => true, 'startPage' => $page]);
    }

    if ($method === 'PUT' && $path === '/api/settings/admin-phone') {
        $body = getJsonBody();
        $adminKey = (string)($body['adminKey'] ?? '');
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $phone = trim((string)($body['phone'] ?? ''));

        if ($adminKey !== envVal('ADMIN_KEY', 'drHPSingh')) {
            jsonError('Invalid administrative authorization key.', 403);
        }
        if (!preg_match('/^[0-9]{10}$/', $phone)) {
            jsonError('Please provide a valid 10-digit mobile number.', 422);
        }

        $pdo = getDb();
        $st = $pdo->prepare('SELECT id FROM admins WHERE LOWER(email) = ? LIMIT 1');
        $st->execute([$email]);
        $adminId = $st->fetchColumn();
        if (!$adminId) {
            jsonError('Administrator account not found.', 404);
        }
        $pdo->prepare('UPDATE admins SET phone = ?, updatedAt = ? WHERE id = ?')->execute([$phone, nowDt(), $adminId]);
        jsonResponse(['success' => true, 'message' => 'Administrator phone number updated successfully.']);
    }

    return false;
}
