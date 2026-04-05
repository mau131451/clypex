<?php
require_once 'config.php';

clypex_apply_security_headers();
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    clypex_rate_limit('reset-password-check', 20, 300);
    $token = trim((string)($_GET['token'] ?? ''));
    if ($token === '') {
        http_response_code(422);
        echo json_encode(['success' => false, 'message' => 'Invalid reset token.']);
        exit;
    }

    try {
        $pdo = clypex_db();
        $stmt = $pdo->prepare(
            'SELECT id
             FROM users
             WHERE password_reset_token = ?
               AND password_reset_expires_at IS NOT NULL
               AND password_reset_expires_at >= UTC_TIMESTAMP()
             LIMIT 1'
        );
        $stmt->execute([$token]);

        echo json_encode([
            'success' => (bool)$stmt->fetch(),
            'message' => 'Token checked.',
        ]);
    } catch (Throwable $e) {
        echo json_encode(['success' => false, 'message' => 'Token check failed.']);
    }
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

clypex_require_same_origin_json();
clypex_rate_limit('reset-password-submit', 5, 900);

$data = json_decode(file_get_contents('php://input'), true);
$token = trim((string)($data['token'] ?? ''));
$password = (string)($data['password'] ?? '');

if ($token === '' || strlen($password) < 8) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Invalid reset request.']);
    exit;
}

try {
    $pdo = clypex_db();
    $stmt = $pdo->prepare(
        'SELECT id
         FROM users
         WHERE password_reset_token = ?
           AND password_reset_expires_at IS NOT NULL
           AND password_reset_expires_at >= UTC_TIMESTAMP()
         LIMIT 1'
    );
    $stmt->execute([$token]);
    $user = $stmt->fetch();

    if (!is_array($user)) {
        http_response_code(422);
        echo json_encode(['success' => false, 'message' => 'This reset link is invalid or expired.']);
        exit;
    }

    $stmt = $pdo->prepare(
        'UPDATE users
         SET password = ?,
             password_reset_token = NULL,
             password_reset_expires_at = NULL
         WHERE id = ?'
    );
    $stmt->execute([
        password_hash($password, PASSWORD_BCRYPT),
        (int)$user['id'],
    ]);

    echo json_encode([
        'success' => true,
        'message' => 'Password reset successfully.',
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Could not reset the password.']);
}
