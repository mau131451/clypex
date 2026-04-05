<?php
require_once 'config.php';
clypex_apply_security_headers();

$token = trim($_GET['token'] ?? '');

if (empty($token)) {
header('Location: login?error=invalid_token');
    exit;
}

try {
    $pdo = clypex_db();

    $stmt = $pdo->prepare('SELECT id, verified FROM users WHERE verify_token = ?');
    $stmt->execute([$token]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
header('Location: login?error=invalid_token');
        exit;
    }

    if ($user['verified']) {
header('Location: login?verified=1');
        exit;
    }

    $pdo->prepare('UPDATE users SET verified = 1, verify_token = NULL WHERE id = ?')
        ->execute([$user['id']]);

header('Location: login?verified=1');
    exit;

} catch (PDOException $e) {
header('Location: login?error=server_error');
    exit;
}
