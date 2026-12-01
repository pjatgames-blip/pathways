<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/handlers/system.php';
require_once __DIR__ . '/handlers/auth.php';
require_once __DIR__ . '/handlers/students.php';
require_once __DIR__ . '/handlers/programs.php';
require_once __DIR__ . '/handlers/academic.php';
require_once __DIR__ . '/handlers/projects.php';

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$rawUri = $_SERVER['REQUEST_URI'] ?? '/api/health';
$path = rawurldecode(parse_url($rawUri, PHP_URL_PATH) ?: '/');
$path = rtrim($path, '/') ?: '/';

// Strip /public prefix if Apache rewrote through /public/api/...
if (str_starts_with($path, '/public/api')) {
    $path = substr($path, 7);
}

if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

try {
    if (handleSystemRoutes($method, $path)) exit;
    if (handleAuthRoutes($method, $path)) exit;
    if (handleStudentAndAdminRoutes($method, $path)) exit;
    if (handleProgramCertNotifRoutes($method, $path)) exit;
    if (handleAcademicRoutes($method, $path)) exit;
    if (handleProjectRoutes($method, $path)) exit;

    jsonError('API endpoint not found.', 404);
} catch (Throwable $e) {
    $msg = envVal('APP_DEBUG', 'false') === 'true'
        ? $e->getMessage()
        : 'Internal server error.';
    jsonError($msg, 500);
}
