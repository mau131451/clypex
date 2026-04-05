<?php
require_once 'config.php';

clypex_apply_security_headers();
clypex_start_session();
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

clypex_require_same_origin_json();
clypex_rate_limit('login', 8, 300);

$data = json_decode(file_get_contents('php://input'), true);
$email = trim($data['email'] ?? '');
$password = $data['password'] ?? '';

if (!$email || !$password) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Email and password are required']);
    exit;
}

try {
    $pdo = clypex_db();

    $stmt = $pdo->prepare('SELECT * FROM users WHERE email = ?');
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user || !password_verify($password, $user['password'])) {
        http_response_code(401);
        echo json_encode(['success' => false, 'message' => 'Invalid email or password']);
        exit;
    }

    if (!(int)$user['verified']) {
        http_response_code(403);
        echo json_encode([
            'success' => false,
            'message' => 'Please verify your email before logging in.',
            'needs_verification' => true,
            'email' => $user['email'],
        ]);
        exit;
    }

    session_regenerate_id(true);
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['email'] = $user['email'];
    $_SESSION['store_name'] = $user['store_name'];
    $_SESSION['store_url'] = $user['store_url'];
    $_SESSION['first_name'] = $user['first_name'] ?? '';
    $_SESSION['last_name'] = $user['last_name'] ?? '';

    echo json_encode([
        'success' => true,
  'redirect' => 'dashboard',
        'user' => [
            'id' => (int)$user['id'],
            'email' => $user['email'],
            'store_name' => $user['store_name'],
            'store_url' => $user['store_url'],
            'first_name' => $user['first_name'] ?? '',
            'last_name' => $user['last_name'] ?? '',
            'createdAt' => isset($user['created_at']) ? strtotime((string)$user['created_at']) * 1000 : null,
        ],
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server error. Please try again.']);
}
