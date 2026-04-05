<?php
require_once 'config.php';

clypex_apply_security_headers();
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

clypex_require_same_origin_json();
clypex_rate_limit('forgot-password', 5, 900);

$data = json_decode(file_get_contents('php://input'), true);
$email = trim((string)($data['email'] ?? ''));

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode([
        'success' => true,
        'message' => 'If that email exists, a reset link has been sent.',
    ]);
    exit;
}

try {
    $pdo = clypex_db();
    $stmt = $pdo->prepare('SELECT id, email FROM users WHERE email = ? LIMIT 1');
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if (is_array($user)) {
        $token = clypex_generate_password_reset_token();
        $expiresAt = gmdate('Y-m-d H:i:s', time() + (60 * 60));

        $stmt = $pdo->prepare(
            'UPDATE users
             SET password_reset_token = ?, password_reset_expires_at = ?
             WHERE id = ?'
        );
        $stmt->execute([$token, $expiresAt, (int)$user['id']]);

        clypex_send_password_reset_link((string)$user['email'], $token);
    }

    echo json_encode([
        'success' => true,
        'message' => 'If that email exists, a reset link has been sent.',
    ]);
} catch (Throwable $e) {
    echo json_encode([
        'success' => true,
        'message' => 'If that email exists, a reset link has been sent.',
    ]);
}
