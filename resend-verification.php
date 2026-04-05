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
clypex_rate_limit('resend-verification', 5, 900);

$data = json_decode(file_get_contents('php://input'), true);
$email = trim($data['email'] ?? '');

if (!$email) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Email is required']);
    exit;
}

try {
    $pdo = clypex_db();
    $stmt = $pdo->prepare('SELECT id, verified FROM users WHERE email = ? LIMIT 1');
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Account not found']);
        exit;
    }

    if ((int)$user['verified']) {
        echo json_encode(['success' => true, 'message' => 'Email already verified']);
        exit;
    }

    $verifyToken = clypex_generate_verify_token();

    $stmt = $pdo->prepare(
        'UPDATE users SET verify_token = ?, verification_code = NULL, verification_code_expires_at = NULL WHERE id = ?'
    );
    $stmt->execute([$verifyToken, $user['id']]);

    if (!clypex_send_verification_link($email, $verifyToken)) {
        http_response_code(502);
        echo json_encode(['success' => false, 'message' => 'Could not send verification email.']);
        exit;
    }

    echo json_encode(['success' => true, 'message' => 'Verification email sent']);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database error. Please try again.']);
}
