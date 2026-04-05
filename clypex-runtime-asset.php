<?php
require_once __DIR__ . '/config.php';

if (strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET')) !== 'GET') {
    http_response_code(405);
    header('Allow: GET');
    exit;
}

$rawPath = (string)($_GET['path'] ?? '');
if (strncmp($rawPath, 'data:', 5) === 0) {
    if (!preg_match('#^data:([^;,]+)?(;base64)?,(.*)$#s', $rawPath, $matches)) {
        http_response_code(400);
        header('Content-Type: text/plain; charset=utf-8');
        echo 'Invalid inline asset payload.';
        exit;
    }

    $mimeType = trim((string)($matches[1] ?? '')) ?: 'application/octet-stream';
    $isBase64 = !empty($matches[2]);
    $payload = (string)($matches[3] ?? '');
    $content = $isBase64
        ? base64_decode(str_replace(' ', '+', $payload), true)
        : rawurldecode($payload);

    if ($content === false) {
        http_response_code(400);
        header('Content-Type: text/plain; charset=utf-8');
        echo 'Invalid inline asset data.';
        exit;
    }

    header('Content-Type: ' . $mimeType);
    header('Content-Length: ' . strlen($content));
    header('Cache-Control: public, max-age=300');
    echo $content;
    exit;
}

$path = clypex_normalize_runtime_asset_path($rawPath);
if ($path === '') {
    http_response_code(400);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Missing asset path.';
    exit;
}

$remoteUrl = rtrim(CLYPEX_LEGACY_UGC_ORIGIN, '/') . '/' . str_replace('%2F', '/', rawurlencode($path));
clypex_output_remote_resource($remoteUrl, $path);
