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
clypex_rate_limit('register', 5, 900);

$data = json_decode(file_get_contents('php://input'), true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid request']);
    exit;
}

$email = trim($data['email'] ?? '');
$password = $data['password'] ?? '';
$store_name = trim($data['store_name'] ?? '');
$store_url = trim($data['store_url'] ?? '');
$store_desc = trim($data['store_desc'] ?? '');

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Invalid email address']);
    exit;
}

if (strlen($password) < 8) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Password too short']);
    exit;
}

if (strlen($store_name) < 3 || strlen($store_url) < 3) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Store name or URL too short']);
    exit;
}

$store_url = preg_replace('/[^a-z0-9\-]/', '', strtolower($store_url));
$verifyToken = clypex_generate_verify_token();

try {
    $pdo = clypex_db();
    $pdo->beginTransaction();

    $stmt = $pdo->prepare('SELECT id FROM users WHERE email = ?');
    $stmt->execute([$email]);
    if ($stmt->fetch()) {
        $pdo->rollBack();
        http_response_code(409);
        echo json_encode(['success' => false, 'message' => 'Email already registered']);
        exit;
    }

    $stmt = $pdo->prepare('SELECT id FROM users WHERE store_url = ?');
    $stmt->execute([$store_url]);
    if ($stmt->fetch()) {
        $pdo->rollBack();
        http_response_code(409);
        echo json_encode(['success' => false, 'message' => 'Store URL already taken']);
        exit;
    }

    $hashed = password_hash($password, PASSWORD_BCRYPT);

    $stmt = $pdo->prepare(
        'INSERT INTO users (
            email,
            password,
            store_name,
            store_url,
            store_desc,
            first_name,
            last_name,
            verify_token,
            verification_code,
            verification_code_expires_at,
            verified,
            balance_cents,
            subscription_plan,
            subscription_status,
            subscription_started_at,
            subscription_expires_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, 0, 0, "full", "trialing", ?, ?)'
    );
    $defaultFirstName = preg_replace('/[^a-z0-9]+/i', ' ', explode('@', $email)[0] ?? '');
    $defaultFirstName = trim((string)$defaultFirstName);
    $subscriptionStartedAt = clypex_default_subscription_start();
    $subscriptionExpiresAt = clypex_default_subscription_expiry();
    $stmt->execute([
        $email,
        $hashed,
        $store_name,
        $store_url,
        $store_desc,
        $defaultFirstName !== '' ? $defaultFirstName : 'User',
        '',
        $verifyToken,
        $subscriptionStartedAt,
        $subscriptionExpiresAt,
    ]);

    if (!clypex_send_verification_link($email, $verifyToken)) {
        $pdo->rollBack();
        http_response_code(502);
        echo json_encode(['success' => false, 'message' => 'Could not send verification email.']);
        exit;
    }

    $pdo->commit();

    echo json_encode([
        'success' => true,
        'message' => 'Registration successful. Check your email for the verification link.',
    ]);
} catch (PDOException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database error. Please try again.']);
}
