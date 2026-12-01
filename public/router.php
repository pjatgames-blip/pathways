<?php
declare(strict_types=1);

$rawUri = $_SERVER['REQUEST_URI'] ?? '/';
$path = rawurldecode(parse_url($rawUri, PHP_URL_PATH) ?: '/');

if ($path === '/api' || str_starts_with($path, '/api/')) {
    require __DIR__ . '/api/index.php';
    exit;
}

$file = __DIR__ . $path;
if ($path !== '/' && is_file($file)) {
    return false;
}

$indexFile = __DIR__ . '/index.html';
if (is_file($indexFile)) {
    header('Content-Type: text/html; charset=UTF-8');
    header('Cache-Control: no-cache, no-store, must-revalidate');
    readfile($indexFile);
    exit;
}

http_response_code(404);
echo '404 Not Found';
