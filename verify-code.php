<?php
require_once 'config.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
$email = trim($data['email'] ?? '');
$code = preg_replace('/\D/', '', (string)($data['code'] ?? ''));

if (!$email || strlen($code) !== 6) {
    echo json_encode(['success' => false, 'message' => 'Email and 6-digit code are required']);
    exit;
}

try {
    $pdo = clypex_db();
    $stmt = $pdo->prepare(
        'SELECT id, verified, verification_code, verification_code_expires_at
         FROM users WHERE email = ? LIMIT 1'
    );
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        echo json_encode(['success' => false, 'message' => 'Account not found']);
        exit;
    }

    if ((int)$user['verified']) {
        echo json_encode(['success' => true, 'message' => 'Email already verified']);
        exit;
    }

    if (!$user['verification_code'] || $user['verification_code'] !== $code) {
        echo json_encode(['success' => false, 'message' => 'Invalid verification code']);
        exit;
    }

    if (!$user['verification_code_expires_at'] || strtotime($user['verification_code_expires_at']) < time()) {
        echo json_encode(['success' => false, 'message' => 'Verification code expired']);
        exit;
    }

    $stmt = $pdo->prepare(
        'UPDATE users
         SET verified = 1, verification_code = NULL, verification_code_expires_at = NULL, verify_token = NULL
         WHERE id = ?'
    );
    $stmt->execute([$user['id']]);

    echo json_encode(['success' => true, 'message' => 'Email verified successfully']);
} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'Database error. Please try again.']);
}
