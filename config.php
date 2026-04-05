<?php
define('DB_HOST', getenv('CLYPEX_DB_HOST') ?: 'localhost');
define('DB_PORT', (int)(getenv('CLYPEX_DB_PORT') ?: 3306));
define('DB_NAME', getenv('CLYPEX_DB_NAME') ?: 'clypexwe_');
define('DB_USER', getenv('CLYPEX_DB_USER') ?: 'clypexwe_1');
define('DB_PASS', getenv('CLYPEX_DB_PASS') ?: '30nmFTepxz?Dr^q4');

define('MAIL_FROM', getenv('CLYPEX_MAIL_FROM') ?: 'noreply@clypex.website');
define('MAIL_FROM_NAME', getenv('CLYPEX_MAIL_FROM_NAME') ?: 'Clypex');
define('SITE_URL', getenv('CLYPEX_SITE_URL') ?: 'https://clypex.website');
define('STOREFRONT_BASE_DOMAIN', getenv('CLYPEX_STOREFRONT_BASE_DOMAIN') ?: 'myclypex.store');
define('CLYPEX_LEGACY_RUNTIME_KEY', 'komerza');
define('CLYPEX_LEGACY_SDK_URL', getenv('CLYPEX_LEGACY_SDK_URL') ?: 'https://cdn.komerza.com/komerza.min.js');
define('CLYPEX_LEGACY_UGC_ORIGIN', getenv('CLYPEX_LEGACY_UGC_ORIGIN') ?: 'https://user-generated-content.komerza.com');
define('CLYPEX_RUNTIME_SDK_PATH', '/clypex-runtime-sdk.php');
define('CLYPEX_RUNTIME_ASSET_PATH', '/clypex-runtime-asset.php');
define('CLYPEX_RATE_LIMIT_DIR', __DIR__ . '/storage/rate_limits');

function clypex_db(): PDO
{
    static $pdo = null;

    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
        DB_HOST,
        DB_PORT,
        DB_NAME
    );

    $pdo = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);

    clypex_initialize_schema($pdo);

    return $pdo;
}

function clypex_initialize_schema(PDO $pdo): void
{
    static $initialized = false;

    if ($initialized) {
        return;
    }

    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            email VARCHAR(255) NOT NULL UNIQUE,
            password VARCHAR(255) NOT NULL,
            store_name VARCHAR(255) NOT NULL,
            store_url VARCHAR(255) NOT NULL,
            store_desc TEXT,
            verify_token VARCHAR(64),
            verification_code VARCHAR(6),
            verification_code_expires_at DATETIME NULL,
            verified TINYINT(1) DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );

    clypex_ensure_user_column(
        $pdo,
        'verification_code',
        'ALTER TABLE users ADD COLUMN verification_code VARCHAR(6) NULL AFTER verify_token'
    );
    clypex_ensure_user_column(
        $pdo,
        'verification_code_expires_at',
        'ALTER TABLE users ADD COLUMN verification_code_expires_at DATETIME NULL AFTER verification_code'
    );
    clypex_ensure_user_column(
        $pdo,
        'first_name',
        'ALTER TABLE users ADD COLUMN first_name VARCHAR(120) NULL AFTER store_desc'
    );
    clypex_ensure_user_column(
        $pdo,
        'store_id',
        'ALTER TABLE users ADD COLUMN store_id VARCHAR(64) NULL AFTER store_url'
    );
    clypex_ensure_user_column(
        $pdo,
        'last_name',
        'ALTER TABLE users ADD COLUMN last_name VARCHAR(120) NULL AFTER first_name'
    );
    clypex_ensure_user_column(
        $pdo,
        'balance_cents',
        'ALTER TABLE users ADD COLUMN balance_cents INT NOT NULL DEFAULT 0 AFTER verified'
    );
    clypex_ensure_user_column(
        $pdo,
        'subscription_plan',
        'ALTER TABLE users ADD COLUMN subscription_plan VARCHAR(32) NOT NULL DEFAULT "full" AFTER balance_cents'
    );
    clypex_ensure_user_column(
        $pdo,
        'subscription_status',
        'ALTER TABLE users ADD COLUMN subscription_status VARCHAR(32) NOT NULL DEFAULT "trialing" AFTER subscription_plan'
    );
    clypex_ensure_user_column(
        $pdo,
        'subscription_started_at',
        'ALTER TABLE users ADD COLUMN subscription_started_at DATETIME NULL AFTER subscription_status'
    );
    clypex_ensure_user_column(
        $pdo,
        'subscription_expires_at',
        'ALTER TABLE users ADD COLUMN subscription_expires_at DATETIME NULL AFTER subscription_started_at'
    );
    clypex_ensure_user_column(
        $pdo,
        'billing_details_json',
        'ALTER TABLE users ADD COLUMN billing_details_json LONGTEXT NULL AFTER subscription_expires_at'
    );
    clypex_ensure_user_column(
        $pdo,
        'password_reset_token',
        'ALTER TABLE users ADD COLUMN password_reset_token VARCHAR(64) NULL AFTER billing_details_json'
    );
    clypex_ensure_user_column(
        $pdo,
        'password_reset_expires_at',
        'ALTER TABLE users ADD COLUMN password_reset_expires_at DATETIME NULL AFTER password_reset_token'
    );

    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS store_catalog_data (
            user_id INT NOT NULL PRIMARY KEY,
            products_json LONGTEXT NOT NULL,
            categories_json LONGTEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            CONSTRAINT fk_store_catalog_data_user
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );

    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS user_store_sections (
            user_id INT NOT NULL,
            section_key VARCHAR(100) NOT NULL,
            payload_json LONGTEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (user_id, section_key),
            CONSTRAINT fk_user_store_sections_user
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );

    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS user_domains (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            domain_name VARCHAR(255) NOT NULL UNIQUE,
            verification_token VARCHAR(120) NOT NULL,
            status VARCHAR(32) NOT NULL DEFAULT "pending",
            dns_json LONGTEXT NOT NULL,
            verified_at DATETIME NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            CONSTRAINT fk_user_domains_user
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );

    $initialized = true;
}

function clypex_ensure_user_column(PDO $pdo, string $columnName, string $sql): void
{
    $stmt = $pdo->prepare(
        'SELECT COUNT(*) FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?'
    );
    $stmt->execute([DB_NAME, 'users', $columnName]);

    if ((int)$stmt->fetchColumn() === 0) {
        $pdo->exec($sql);
    }
}

function clypex_generate_verification_code(): string
{
    return str_pad((string)random_int(0, 999999), 6, '0', STR_PAD_LEFT);
}

function clypex_generate_verify_token(): string
{
    return bin2hex(random_bytes(32));
}

function clypex_verification_link(string $token): string
{
    return rtrim(SITE_URL, '/') . '/verify.php?token=' . urlencode($token);
}

function clypex_apply_security_headers(): void
{
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Permissions-Policy: accelerometer=(), camera=(), geolocation=(), gyroscope=(), microphone=(), payment=(), usb=()');
    header_remove('X-Powered-By');

    if (clypex_is_https_request()) {
        header('Strict-Transport-Security: max-age=31536000; includeSubDomains');
    }
}

function clypex_is_https_request(): bool
{
    return (
        (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off')
        || (string)($_SERVER['SERVER_PORT'] ?? '') === '443'
        || strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https'
    );
}

function clypex_start_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'domain' => '',
        'secure' => clypex_is_https_request(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);

    session_start();
}

function clypex_site_origin(): string
{
    $scheme = parse_url(SITE_URL, PHP_URL_SCHEME) ?: 'https';
    $host = parse_url(SITE_URL, PHP_URL_HOST) ?: '';
    $port = parse_url(SITE_URL, PHP_URL_PORT);

    if ($host === '') {
        return '';
    }

    $origin = strtolower($scheme) . '://' . strtolower($host);
    if ($port !== null) {
        $origin .= ':' . (int)$port;
    }

    return $origin;
}

function clypex_request_origin_allowed(): bool
{
    $siteOrigin = clypex_site_origin();
    if ($siteOrigin === '') {
        return true;
    }

    foreach (['HTTP_ORIGIN', 'HTTP_REFERER'] as $headerName) {
        $headerValue = trim((string)($_SERVER[$headerName] ?? ''));
        if ($headerValue === '') {
            continue;
        }

        $origin = parse_url($headerValue, PHP_URL_SCHEME);
        $host = parse_url($headerValue, PHP_URL_HOST);
        $port = parse_url($headerValue, PHP_URL_PORT);
        if (!$origin || !$host) {
            return false;
        }

        $normalized = strtolower($origin) . '://' . strtolower($host);
        if ($port !== null) {
            $normalized .= ':' . (int)$port;
        }

        return $normalized === $siteOrigin;
    }

    return true;
}

function clypex_require_same_origin_json(): void
{
    if (!clypex_request_origin_allowed()) {
        http_response_code(403);
        header('Content-Type: application/json');
        echo json_encode([
            'success' => false,
            'message' => 'Blocked by origin policy.',
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }
}

function clypex_client_ip(): string
{
    foreach (['HTTP_CF_CONNECTING_IP', 'HTTP_X_FORWARDED_FOR', 'REMOTE_ADDR'] as $headerName) {
        $raw = trim((string)($_SERVER[$headerName] ?? ''));
        if ($raw === '') {
            continue;
        }

        $candidate = trim(explode(',', $raw)[0]);
        if (filter_var($candidate, FILTER_VALIDATE_IP)) {
            return $candidate;
        }
    }

    return '0.0.0.0';
}

function clypex_rate_limit(string $scope, int $limit, int $windowSeconds): void
{
    if ($limit <= 0 || $windowSeconds <= 0) {
        return;
    }

    $dir = CLYPEX_RATE_LIMIT_DIR;
    if (!is_dir($dir)) {
        @mkdir($dir, 0775, true);
    }

    $bucket = floor(time() / $windowSeconds);
    $key = hash('sha256', $scope . '|' . clypex_client_ip() . '|' . $bucket);
    $path = $dir . DIRECTORY_SEPARATOR . $key . '.json';
    $now = time();

    $handle = fopen($path, 'c+');
    if (!$handle) {
        return;
    }

    try {
        if (!flock($handle, LOCK_EX)) {
            fclose($handle);
            return;
        }

        $existing = stream_get_contents($handle);
        $payload = is_string($existing) && trim($existing) !== ''
            ? json_decode($existing, true)
            : null;
        $count = (int)($payload['count'] ?? 0);
        $count++;

        ftruncate($handle, 0);
        rewind($handle);
        fwrite($handle, json_encode([
            'count' => $count,
            'updated_at' => $now,
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
        fflush($handle);
        flock($handle, LOCK_UN);
    } finally {
        fclose($handle);
    }

    if ($count > $limit) {
        http_response_code(429);
        header('Retry-After: ' . $windowSeconds);
        header('Content-Type: application/json');
        echo json_encode([
            'success' => false,
            'message' => 'Too many requests. Please wait a moment and try again.',
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    foreach (glob($dir . DIRECTORY_SEPARATOR . '*.json') ?: [] as $file) {
        if (@filemtime($file) !== false && @filemtime($file) < ($now - max($windowSeconds * 4, 3600))) {
            @unlink($file);
        }
    }
}

function clypex_runtime_sdk_url(): string
{
    return CLYPEX_RUNTIME_SDK_PATH;
}

function clypex_runtime_asset_url(string $path): string
{
    $normalizedPath = ltrim(trim($path), '/');
    if ($normalizedPath === '') {
        return CLYPEX_RUNTIME_ASSET_PATH;
    }

    return CLYPEX_RUNTIME_ASSET_PATH . '?path=' . rawurlencode($normalizedPath);
}

function clypex_runtime_asset_base(): string
{
    return CLYPEX_RUNTIME_ASSET_PATH . '?path=';
}

function clypex_html_escape(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
}

function clypex_asset_url(string $path): string
{
    return rtrim(SITE_URL, '/') . '/' . ltrim($path, '/');
}

function clypex_send_html_email(string $email, string $subject, string $htmlBody, string $plainBody): bool
{
    $boundary = 'clypex_' . bin2hex(random_bytes(12));

    $headers  = 'From: ' . MAIL_FROM_NAME . ' <' . MAIL_FROM . ">\r\n";
    $headers .= 'Reply-To: ' . MAIL_FROM . "\r\n";
    $headers .= "MIME-Version: 1.0\r\n";
    $headers .= 'Content-Type: multipart/alternative; boundary="' . $boundary . '"' . "\r\n";

    $body  = "--{$boundary}\r\n";
    $body .= "Content-Type: text/plain; charset=UTF-8\r\n";
    $body .= "Content-Transfer-Encoding: 8bit\r\n\r\n";
    $body .= $plainBody . "\r\n\r\n";
    $body .= "--{$boundary}\r\n";
    $body .= "Content-Type: text/html; charset=UTF-8\r\n";
    $body .= "Content-Transfer-Encoding: 8bit\r\n\r\n";
    $body .= $htmlBody . "\r\n\r\n";
    $body .= "--{$boundary}--";

    return mail($email, $subject, $body, $headers);
}

function clypex_render_auth_email(array $options): array
{
    $title = clypex_html_escape((string)($options['title'] ?? 'Clypex'));
    $introHtml = (string)($options['introHtml'] ?? '');
    $buttonText = clypex_html_escape((string)($options['buttonText'] ?? 'Open'));
    $buttonUrl = clypex_html_escape((string)($options['buttonUrl'] ?? rtrim(SITE_URL, '/')));
    $buttonUrlText = clypex_html_escape((string)($options['buttonUrl'] ?? rtrim(SITE_URL, '/')));
    $buttonLabel = clypex_html_escape((string)($options['buttonLabel'] ?? $buttonUrl));
    $footerContext = clypex_html_escape((string)($options['footerContext'] ?? 'You are receiving this email because of activity on your Clypex account.'));
    $supportEmail = clypex_html_escape(MAIL_FROM);
    $logoUrl = clypex_html_escape(clypex_asset_url('assets/brand/clypex-icon.png'));
    $year = date('Y');

    $html = '<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>' . $title . '</title>
</head>
<body style="margin:0;padding:0;background:#f5f7fb;color:#111827;font-family:Inter,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">' . clypex_html_escape((string)($options['preheader'] ?? '')) . '</div>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f5f7fb;">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:560px;">
          <tr>
            <td style="padding:0 0 18px 4px;">
              <img src="' . $logoUrl . '" alt="Clypex" width="40" height="40" style="display:block;border:0;width:40px;height:40px;">
            </td>
          </tr>
          <tr>
            <td style="background:#ffffff;border:1px solid #e4e7ec;border-radius:18px;padding:34px 32px;">
              <div style="font-size:18px;line-height:1.25;font-weight:700;color:#101828;margin:0 0 20px;">' . $title . '</div>
              <div style="font-size:15px;line-height:1.65;color:#344054;margin:0 0 26px;">' . $introHtml . '</div>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 28px;">
                <tr>
                  <td align="center" style="background:linear-gradient(180deg,#4f8dff 0%,#2f67ea 100%);border-radius:10px;">
                    <a href="' . $buttonUrl . '" style="display:inline-block;padding:14px 20px;font-size:15px;line-height:1;font-weight:700;color:#ffffff;text-decoration:none;">' . $buttonText . '</a>
                  </td>
                </tr>
              </table>
              <div style="font-size:15px;line-height:1.65;color:#101828;margin:0 0 22px;">Thanks,<br><strong>The Clypex Team</strong></div>
              <div style="height:1px;background:#eaecf0;margin:0 0 22px;"></div>
              <div style="font-size:13px;line-height:1.65;color:#475467;">
                If you\'re having trouble clicking the "' . $buttonText . '" button, copy and paste the following URL into your browser:<br>
                <a href="' . $buttonUrl . '" style="color:#2f67ea;text-decoration:underline;word-break:break-all;">' . $buttonLabel . '</a>
              </div>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:22px 18px 0;font-size:13px;line-height:1.7;color:#667085;">
              <div>&copy; ' . clypex_html_escape((string)$year) . ' Clypex UAB. All rights reserved.</div>
              <div style="margin-top:10px;">' . $footerContext . '</div>
              <div style="margin-top:4px;">Need help? <a href="mailto:' . $supportEmail . '" style="color:#2f67ea;text-decoration:underline;">' . $supportEmail . '</a></div>
              <div style="margin-top:14px;color:#98a2b3;">This email was sent from a notification-only address that cannot accept incoming email. Please do not reply directly to this message.</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>';

    $text = (string)($options['text'] ?? '');

    return [
        'html' => $html,
        'text' => $text,
    ];
}

function clypex_send_verification_code(string $email, string $code): bool
{
    $subject = 'Your Clypex verification code';
    $body = "Your Clypex verification code is: {$code}\n\nThis code expires in 15 minutes.\n\nIf you did not request this, you can ignore this email.";

    $headers  = 'From: ' . MAIL_FROM_NAME . ' <' . MAIL_FROM . ">\r\n";
    $headers .= 'Reply-To: ' . MAIL_FROM . "\r\n";
    $headers .= "MIME-Version: 1.0\r\n";
    $headers .= "Content-Type: text/plain; charset=UTF-8\r\n";

    return mail($email, $subject, $body, $headers);
}

function clypex_send_verification_link(string $email, string $token): bool
{
    $verificationLink = clypex_verification_link($token);
    $subject = 'Verify your Clypex account';
    $emailBody = clypex_render_auth_email([
        'preheader' => 'Verify your email address to activate your Clypex account.',
        'title' => 'Welcome to Clypex!',
        'introHtml' => 'We\'re thrilled you\'ve joined us. To get started, please verify your email address by clicking the button below:',
        'buttonText' => 'Verify email',
        'buttonUrl' => $verificationLink,
        'buttonLabel' => $verificationLink,
        'footerContext' => 'You are receiving this email because you signed up for a Clypex account.',
        'text' => "Welcome to Clypex!\n\nWe're thrilled you've joined us. To get started, please verify your email address by opening the link below:\n{$verificationLink}\n\nIf you did not create this account, you can ignore this email.\n\nThanks,\nThe Clypex Team"
    ]);

    return clypex_send_html_email($email, $subject, $emailBody['html'], $emailBody['text']);
}

function clypex_is_list_array($value): bool
{
    if (!is_array($value)) {
        return false;
    }

    if ($value === []) {
        return true;
    }

    return array_keys($value) === range(0, count($value) - 1);
}

function clypex_is_store_scoped_map($payload): bool
{
    if (!is_array($payload) || clypex_is_list_array($payload) || $payload === []) {
        return false;
    }

    if (array_key_exists('__default__', $payload)) {
        return true;
    }

    foreach ($payload as $key => $value) {
        if (!is_string($key)) {
            return false;
        }
        if (!is_array($value)) {
            return false;
        }
    }

    return true;
}

function clypex_read_store_scoped_payload($payload, string $storeId)
{
    if (!is_array($payload)) {
        return [];
    }

    if (!clypex_is_store_scoped_map($payload)) {
        return $payload;
    }

    if ($storeId !== '' && array_key_exists($storeId, $payload) && is_array($payload[$storeId])) {
        return $payload[$storeId];
    }

    if (array_key_exists('__default__', $payload) && is_array($payload['__default__'])) {
        return $payload['__default__'];
    }

    return [];
}

function clypex_write_store_scoped_payload($existingPayload, string $storeId, $value)
{
    if ($storeId === '') {
        return is_array($value) ? $value : [];
    }

    $map = [];
    if (is_array($existingPayload)) {
        if (clypex_is_store_scoped_map($existingPayload)) {
            foreach ($existingPayload as $key => $value) {
                $map[(string)$key] = $value;
            }
        } else {
            $map['__default__'] = $existingPayload;
        }
    }

    $map[$storeId] = is_array($value) ? $value : [];

    return $map;
}

function clypex_get_catalog_payload(PDO $pdo, int $userId, string $storeId = ''): array
{
    $stmt = $pdo->prepare(
        'SELECT products_json, categories_json FROM store_catalog_data WHERE user_id = ? LIMIT 1'
    );
    $stmt->execute([$userId]);
    $row = $stmt->fetch();

    if (!$row) {
        return [
            'products' => [],
            'categories' => [],
        ];
    }

    $products = json_decode($row['products_json'] ?? '[]', true);
    $categories = json_decode($row['categories_json'] ?? '[]', true);

    return [
        'products' => clypex_read_store_scoped_payload($products, trim($storeId)),
        'categories' => clypex_read_store_scoped_payload($categories, trim($storeId)),
    ];
}

function clypex_save_catalog_section(PDO $pdo, int $userId, string $section, array $items, string $storeId = ''): void
{
    $stmt = $pdo->prepare(
        'SELECT products_json, categories_json FROM store_catalog_data WHERE user_id = ? LIMIT 1'
    );
    $stmt->execute([$userId]);
    $row = $stmt->fetch();

    $productsPayload = json_decode(($row['products_json'] ?? '[]'), true);
    $categoriesPayload = json_decode(($row['categories_json'] ?? '[]'), true);

    if ($section === 'products') {
        $productsPayload = clypex_write_store_scoped_payload($productsPayload, trim($storeId), $items);
    } elseif ($section === 'categories') {
        $categoriesPayload = clypex_write_store_scoped_payload($categoriesPayload, trim($storeId), $items);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO store_catalog_data (user_id, products_json, categories_json)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE
            products_json = VALUES(products_json),
            categories_json = VALUES(categories_json),
            updated_at = CURRENT_TIMESTAMP'
    );

    $stmt->execute([
        $userId,
        json_encode($productsPayload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        json_encode($categoriesPayload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
    ]);
}

function clypex_normalize_runtime_asset_path(string $path): string
{
    $normalized = str_replace('\\', '/', trim($path));
    $normalized = preg_replace('#/+#', '/', $normalized) ?? $normalized;
    $normalized = ltrim($normalized, '/');

    if ($normalized === '' || str_contains($normalized, '..')) {
        return '';
    }

    return $normalized;
}

function clypex_fetch_remote_resource(string $url): array
{
    $headers = [
        'Accept: */*',
        'User-Agent: ClypexRuntimeProxy/1.0',
    ];

    if (function_exists('curl_init')) {
        $responseHeaders = [];
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_MAXREDIRS => 5,
            CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_TIMEOUT => 30,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_HEADERFUNCTION => static function ($curl, string $headerLine) use (&$responseHeaders): int {
                $length = strlen($headerLine);
                $trimmed = trim($headerLine);
                if ($trimmed === '' || !str_contains($trimmed, ':')) {
                    return $length;
                }

                [$name, $value] = explode(':', $trimmed, 2);
                $responseHeaders[strtolower(trim($name))] = trim($value);
                return $length;
            },
        ]);

        $body = curl_exec($ch);
        $status = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $error = curl_error($ch);
        curl_close($ch);

        if ($body !== false && $status >= 200 && $status < 400) {
            return [
                'ok' => true,
                'status' => $status,
                'body' => $body,
                'headers' => $responseHeaders,
            ];
        }

        return [
            'ok' => false,
            'status' => $status > 0 ? $status : 502,
            'body' => '',
            'headers' => $responseHeaders,
            'error' => $error !== '' ? $error : 'Failed to fetch remote resource.',
        ];
    }

    $context = stream_context_create([
        'http' => [
            'method' => 'GET',
            'header' => implode("\r\n", $headers),
            'follow_location' => 1,
            'timeout' => 30,
            'ignore_errors' => true,
        ],
    ]);

    $body = @file_get_contents($url, false, $context);
    $responseHeaders = [];
    foreach ($http_response_header ?? [] as $headerLine) {
        if (!str_contains($headerLine, ':')) {
            continue;
        }
        [$name, $value] = explode(':', $headerLine, 2);
        $responseHeaders[strtolower(trim($name))] = trim($value);
    }

    $statusLine = (string)(($http_response_header ?? [])[0] ?? '');
    preg_match('#\s(\d{3})\s#', $statusLine, $matches);
    $status = isset($matches[1]) ? (int)$matches[1] : 0;

    if ($body !== false && $status >= 200 && $status < 400) {
        return [
            'ok' => true,
            'status' => $status,
            'body' => $body,
            'headers' => $responseHeaders,
        ];
    }

    return [
        'ok' => false,
        'status' => $status > 0 ? $status : 502,
        'body' => '',
        'headers' => $responseHeaders,
        'error' => 'Failed to fetch remote resource.',
    ];
}

function clypex_detect_content_type(string $path, array $headers = []): string
{
    $remoteType = trim((string)($headers['content-type'] ?? ''));
    if ($remoteType !== '') {
        return preg_replace('/\s*;\s*charset=.*$/i', '', $remoteType) ?? $remoteType;
    }

    $extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));
    return match ($extension) {
        'js', 'mjs' => 'application/javascript',
        'css' => 'text/css',
        'svg' => 'image/svg+xml',
        'png' => 'image/png',
        'jpg', 'jpeg' => 'image/jpeg',
        'webp' => 'image/webp',
        'gif' => 'image/gif',
        'ico' => 'image/x-icon',
        'json' => 'application/json',
        'woff' => 'font/woff',
        'woff2' => 'font/woff2',
        'ttf' => 'font/ttf',
        default => 'application/octet-stream',
    };
}

function clypex_output_remote_resource(string $remoteUrl, string $cacheKey): void
{
    $response = clypex_fetch_remote_resource($remoteUrl);
    if (!$response['ok']) {
        http_response_code((int)($response['status'] ?? 502));
        header('Content-Type: text/plain; charset=utf-8');
        echo 'Failed to load runtime resource.';
        exit;
    }

    $headers = is_array($response['headers'] ?? null) ? $response['headers'] : [];
    header('Content-Type: ' . clypex_detect_content_type($cacheKey, $headers));
    header('Cache-Control: public, max-age=3600');

    if (!empty($headers['etag'])) {
        header('ETag: ' . $headers['etag']);
    }
    if (!empty($headers['last-modified'])) {
        header('Last-Modified: ' . $headers['last-modified']);
    }

    echo (string)$response['body'];
    exit;
}

function clypex_read_aurex_dist_html(): string
{
    $indexPath = __DIR__ . '/builder-template-aurex/dist/index.html';
    if (!is_file($indexPath)) {
        return '';
    }

    $html = file_get_contents($indexPath);
    return is_string($html) ? $html : '';
}

function clypex_render_aurex_html(string $html, array $options = []): string
{
    if ($html === '') {
        return '';
    }

    $storeName = trim((string)($options['storeName'] ?? 'Clypex Store'));
    $storeId = trim((string)($options['storeId'] ?? 'd3632f38-ae97-4dee-89eb-a088d65cd979'));
    $assetBase = rtrim((string)($options['assetBase'] ?? (rtrim(SITE_URL, '/') . '/builder-template-aurex/dist')), '/');
    $runtimeSdkUrl = (string)($options['runtimeSdkUrl'] ?? clypex_runtime_sdk_url());
    $runtimeAssetBase = (string)($options['runtimeAssetBase'] ?? clypex_runtime_asset_base());
    $runtimeData = isset($options['runtimeData']) && is_array($options['runtimeData']) ? $options['runtimeData'] : [];

    $html = preg_replace('/<title>.*?<\/title>/i', '<title>' . htmlspecialchars($storeName, ENT_QUOTES, 'UTF-8') . '</title>', $html) ?? $html;
    $html = str_replace('Komerza', 'Clypex', $html);
    $html = str_replace('mykomerza', 'myclypex', $html);
    $html = str_replace('https://cdn.komerza.com/komerza.min.js', $runtimeSdkUrl, $html);
    $html = str_replace('/clypex-runtime-sdk.php', $runtimeSdkUrl, $html);
    $html = str_replace('https://user-generated-content.komerza.com', $runtimeAssetBase, $html);
    $html = str_replace('/clypex-runtime-asset.php?path=', $runtimeAssetBase, $html);
    $html = str_replace('runtime.init("d3632f38-ae97-4dee-89eb-a088d65cd979")', 'runtime.init(' . json_encode($storeId) . ')', $html);
    $html = str_replace('globalThis.clypex.init("d3632f38-ae97-4dee-89eb-a088d65cd979")', 'globalThis.clypex.init(' . json_encode($storeId) . ')', $html);
    $html = str_replace('globalThis.komerza.init("d3632f38-ae97-4dee-89eb-a088d65cd979")', 'globalThis.clypex.init(' . json_encode($storeId) . ')', $html);
    $html = str_replace('src="/assets/', 'src="' . $assetBase . '/assets/', $html);
    $html = str_replace('href="/assets/', 'href="' . $assetBase . '/assets/', $html);
    $html = str_replace('src="/pm/', 'src="' . $assetBase . '/pm/', $html);
    $html = str_replace('href="/pm/', 'href="' . $assetBase . '/pm/', $html);

    if ($runtimeData) {
        $runtimeScript = '<script>window.__CLYPEX_STOREFRONT__='
            . json_encode($runtimeData, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT)
            . ';</script>';
        if (stripos($html, '</head>') !== false) {
            $html = preg_replace('/<\/head>/i', $runtimeScript . "\n</head>", $html, 1) ?? ($runtimeScript . $html);
        } else {
            $html = $runtimeScript . $html;
        }
    }

    return $html;
}

function clypex_scope_store_settings(array $settings, string $storeId): array
{
    $stores = isset($settings['stores']) && is_array($settings['stores']) ? $settings['stores'] : [];
    $scoped = isset($stores[$storeId]) && is_array($stores[$storeId]) ? $stores[$storeId] : [];
    $base = $settings;
    unset($base['stores'], $base['activeStoreId']);
    return array_merge($base, $scoped);
}

function clypex_settings_contains_store_slug(array $settings, string $slug): bool
{
    $target = strtolower(trim($slug));
    if ($target === '') {
        return false;
    }

    if (strtolower(trim((string)($settings['storeUrl'] ?? ''))) === $target) {
        return true;
    }

    $stores = isset($settings['stores']) && is_array($settings['stores']) ? $settings['stores'] : [];
    foreach ($stores as $storeSettings) {
        if (!is_array($storeSettings)) {
            continue;
        }
        if (strtolower(trim((string)($storeSettings['storeUrl'] ?? ''))) === $target) {
            return true;
        }
    }

    return false;
}

function clypex_find_user_by_store_slug(PDO $pdo, string $slug, ?int $excludeUserId = null): ?array
{
    $normalizedSlug = strtolower(trim($slug));
    if ($normalizedSlug === '') {
        return null;
    }

    $userSql = 'SELECT * FROM users WHERE store_url = ?';
    $userParams = [$normalizedSlug];
    if ($excludeUserId !== null) {
        $userSql .= ' AND id <> ?';
        $userParams[] = $excludeUserId;
    }
    $userSql .= ' LIMIT 1';
    $stmt = $pdo->prepare($userSql);
    $stmt->execute($userParams);
    $user = $stmt->fetch();
    if (is_array($user)) {
        return $user;
    }

    $sectionSql = 'SELECT s.user_id, s.section_key, s.payload_json, u.*
                   FROM user_store_sections s
                   INNER JOIN users u ON u.id = s.user_id
                   WHERE s.section_key IN ("settings", "builderStores") AND s.payload_json LIKE ?';
    $sectionParams = ['%"storeUrl":"'.$normalizedSlug.'"%'];
    if ($excludeUserId !== null) {
        $sectionSql .= ' AND s.user_id <> ?';
        $sectionParams[] = $excludeUserId;
    }
    $sectionSql .= ' ORDER BY s.updated_at DESC, s.user_id DESC';
    $stmt = $pdo->prepare($sectionSql);
    $stmt->execute($sectionParams);

    foreach ($stmt->fetchAll() as $row) {
        $settings = json_decode((string)($row['payload_json'] ?? 'null'), true);
        if (!is_array($settings)) {
            continue;
        }

        if (($row['section_key'] ?? '') === 'builderStores') {
            foreach ($settings as $store) {
                if (!is_array($store)) {
                    continue;
                }

                $candidateSlug = strtolower(trim((string)($store['slug'] ?? '')));
                if ($candidateSlug === $normalizedSlug) {
                    unset($row['payload_json']);
                    return $row;
                }
            }
            continue;
        }

        if (clypex_settings_contains_store_slug($settings, $normalizedSlug)) {
            unset($row['payload_json']);
            return $row;
        }
    }

    return null;
}

function clypex_find_user_by_store_id(PDO $pdo, string $storeId, ?int $excludeUserId = null): ?array
{
    $normalizedStoreId = trim($storeId);
    if ($normalizedStoreId === '') {
        return null;
    }

    $userSql = 'SELECT * FROM users WHERE store_id = ?';
    $userParams = [$normalizedStoreId];
    if ($excludeUserId !== null) {
        $userSql .= ' AND id <> ?';
        $userParams[] = $excludeUserId;
    }
    $userSql .= ' LIMIT 1';
    $stmt = $pdo->prepare($userSql);
    $stmt->execute($userParams);
    $user = $stmt->fetch();
    if (is_array($user)) {
        return $user;
    }

    $sectionSql = 'SELECT s.user_id, s.section_key, s.payload_json, u.*
                   FROM user_store_sections s
                   INNER JOIN users u ON u.id = s.user_id
                   WHERE s.section_key IN ("settings", "builderStores")
                     AND s.payload_json LIKE ?';
    $sectionParams = ['%' . $normalizedStoreId . '%'];
    if ($excludeUserId !== null) {
        $sectionSql .= ' AND s.user_id <> ?';
        $sectionParams[] = $excludeUserId;
    }
    $sectionSql .= ' ORDER BY s.updated_at DESC, s.user_id DESC';
    $stmt = $pdo->prepare($sectionSql);
    $stmt->execute($sectionParams);

    foreach ($stmt->fetchAll() as $row) {
        $payload = json_decode((string)($row['payload_json'] ?? 'null'), true);
        if (!is_array($payload)) {
            continue;
        }

        if (($row['section_key'] ?? '') === 'builderStores') {
            foreach ($payload as $store) {
                if (is_array($store) && trim((string)($store['id'] ?? '')) === $normalizedStoreId) {
                    unset($row['payload_json']);
                    return $row;
                }
            }
            continue;
        }

        if (trim((string)($payload['storeId'] ?? '')) === $normalizedStoreId) {
            unset($row['payload_json']);
            return $row;
        }

        $stores = isset($payload['stores']) && is_array($payload['stores']) ? $payload['stores'] : [];
        foreach ($stores as $storeSettings) {
            if (is_array($storeSettings) && trim((string)($storeSettings['storeId'] ?? '')) === $normalizedStoreId) {
                unset($row['payload_json']);
                return $row;
            }
        }
    }

    return null;
}

function clypex_get_user_storefront_defaults(PDO $pdo, int $userId): array
{
    $stmt = $pdo->prepare('SELECT store_name, store_url, store_id, email FROM users WHERE id = ? LIMIT 1');
    $stmt->execute([$userId]);
    $user = $stmt->fetch() ?: [];

    $settings = clypex_get_user_store_section($pdo, $userId, 'settings');
    $activeStoreId = is_array($settings) ? trim((string)($settings['activeStoreId'] ?? '')) : '';
    $scoped = ($activeStoreId !== '' && is_array($settings))
        ? clypex_scope_store_settings($settings, $activeStoreId)
        : (is_array($settings) ? $settings : []);

    $storeName = trim((string)($scoped['storeName'] ?? $user['store_name'] ?? 'My Store'));
    $storeUrl = strtolower(trim((string)($scoped['storeUrl'] ?? $user['store_url'] ?? '')));
    $storeId = trim((string)($scoped['storeId'] ?? $user['store_id'] ?? $activeStoreId));

    return [
        'storeName' => $storeName !== '' ? $storeName : 'My Store',
        'storeUrl' => $storeUrl !== '' ? $storeUrl : 'mystore',
        'storeId' => $storeId,
        'email' => trim((string)($user['email'] ?? '')),
    ];
}

function clypex_update_user_storefront_identity(PDO $pdo, int $userId, array $storeMeta): void
{
    $storeName = trim((string)($storeMeta['storeName'] ?? ''));
    $storeUrl = strtolower(trim((string)($storeMeta['storeUrl'] ?? '')));
    $storeId = trim((string)($storeMeta['storeId'] ?? ''));
    $storeDesc = isset($storeMeta['description']) ? trim((string)$storeMeta['description']) : null;

    $stmt = $pdo->prepare(
        'UPDATE users
         SET store_name = ?,
             store_url = ?,
             store_id = ?,
             store_desc = COALESCE(?, store_desc)
         WHERE id = ?'
    );
    $stmt->execute([
        $storeName !== '' ? $storeName : 'My Store',
        $storeUrl !== '' ? $storeUrl : 'mystore',
        $storeId !== '' ? $storeId : null,
        $storeDesc !== '' ? $storeDesc : null,
        $userId,
    ]);
}

function clypex_published_storefronts_dir(): string
{
    return __DIR__ . '/storage/published_storefronts';
}

function clypex_ensure_directory(string $path): void
{
    if (!is_dir($path)) {
        @mkdir($path, 0775, true);
    }
}

function clypex_save_published_storefront_snapshot(array $snapshot): void
{
    $store = isset($snapshot['store']) && is_array($snapshot['store']) ? $snapshot['store'] : [];
    $storeId = trim((string)($store['id'] ?? ''));
    $storeSlug = strtolower(trim((string)($store['slug'] ?? '')));

    if ($storeId === '' || $storeSlug === '') {
        return;
    }

    $dir = clypex_published_storefronts_dir();
    clypex_ensure_directory($dir);

    $storePath = $dir . '/' . preg_replace('/[^a-zA-Z0-9_-]+/', '_', $storeId) . '.json';
    file_put_contents($storePath, json_encode($snapshot, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));

    $indexPath = $dir . '/index.json';
    $index = [];
    if (is_file($indexPath)) {
        $decoded = json_decode((string)file_get_contents($indexPath), true);
        if (is_array($decoded)) {
            $index = $decoded;
        }
    }
    $index[$storeSlug] = $storeId;
    file_put_contents($indexPath, json_encode($index, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
}

function clypex_get_published_storefront_snapshot(string $storeId = '', string $storeSlug = ''): ?array
{
    $normalizedStoreId = trim($storeId);
    $normalizedSlug = strtolower(trim($storeSlug));
    $dir = clypex_published_storefronts_dir();

    if (!is_dir($dir)) {
        return null;
    }

    if ($normalizedSlug !== '') {
        $indexPath = $dir . '/index.json';
        if (is_file($indexPath)) {
            $decoded = json_decode((string)file_get_contents($indexPath), true);
            if (is_array($decoded) && !empty($decoded[$normalizedSlug])) {
                $indexedStoreId = trim((string)$decoded[$normalizedSlug]);
                if ($normalizedStoreId === '' || !is_file($dir . '/' . preg_replace('/[^a-zA-Z0-9_-]+/', '_', $normalizedStoreId) . '.json')) {
                    $normalizedStoreId = $indexedStoreId;
                }
            }
        }
    }

    if ($normalizedStoreId === '') {
        return null;
    }

    $storePath = $dir . '/' . preg_replace('/[^a-zA-Z0-9_-]+/', '_', $normalizedStoreId) . '.json';
    if (!is_file($storePath)) {
        return null;
    }

    $decoded = json_decode((string)file_get_contents($storePath), true);
    return is_array($decoded) ? $decoded : null;
}

function clypex_find_user_by_published_store(PDO $pdo, string $storeId = '', string $storeSlug = '', ?int $excludeUserId = null): ?array
{
    $normalizedStoreId = trim($storeId);
    $normalizedSlug = strtolower(trim($storeSlug));

    if ($normalizedStoreId === '' && $normalizedSlug === '') {
        return null;
    }

    $sectionSql = 'SELECT s.user_id, s.section_key, s.payload_json, u.*
                   FROM user_store_sections s
                   INNER JOIN users u ON u.id = s.user_id
                   WHERE s.section_key = "published_storefronts"';
    $sectionParams = [];

    if ($normalizedStoreId !== '' && $normalizedSlug !== '') {
        $sectionSql .= ' AND (s.payload_json LIKE ? OR s.payload_json LIKE ?)';
        $sectionParams[] = '%' . $normalizedStoreId . '%';
        $sectionParams[] = '%' . $normalizedSlug . '%';
    } elseif ($normalizedStoreId !== '') {
        $sectionSql .= ' AND s.payload_json LIKE ?';
        $sectionParams[] = '%' . $normalizedStoreId . '%';
    } else {
        $sectionSql .= ' AND s.payload_json LIKE ?';
        $sectionParams[] = '%' . $normalizedSlug . '%';
    }

    if ($excludeUserId !== null) {
        $sectionSql .= ' AND s.user_id <> ?';
        $sectionParams[] = $excludeUserId;
    }

    $sectionSql .= ' ORDER BY s.updated_at DESC, s.user_id DESC';
    $stmt = $pdo->prepare($sectionSql);
    $stmt->execute($sectionParams);

    foreach ($stmt->fetchAll() as $row) {
        $published = json_decode((string)($row['payload_json'] ?? 'null'), true);
        if (!is_array($published)) {
            continue;
        }

        foreach ($published as $entry) {
            if (!is_array($entry)) {
                continue;
            }

            $entryStoreId = trim((string)($entry['store']['id'] ?? $entry['settings']['storeId'] ?? ''));
            $entrySlug = strtolower(trim((string)($entry['store']['slug'] ?? $entry['settings']['storeUrl'] ?? '')));
            $matchesId = $normalizedStoreId !== '' && $entryStoreId === $normalizedStoreId;
            $matchesSlug = $normalizedSlug !== '' && $entrySlug === $normalizedSlug;

            if ($matchesId || $matchesSlug) {
                unset($row['payload_json']);
                return $row;
            }
        }
    }

    return null;
}

function clypex_decode_dns_config($json): array
{
    if (is_array($json)) {
        return $json;
    }

    $decoded = json_decode((string)$json, true);
    return is_array($decoded) ? $decoded : [];
}

function clypex_is_valid_store_section(string $section): bool
{
    return preg_match('/^[A-Za-z0-9_]{1,100}$/', $section) === 1;
}

function clypex_section_is_store_scoped(string $section): bool
{
    static $scoped = [
        'coupons' => true,
        'customers' => true,
        'reviews' => true,
        'dialogs' => true,
        'affiliateProgram' => true,
        'apiKeys' => true,
        'oauthApps' => true,
        'discordBot' => true,
        'teams' => true,
    ];

    return isset($scoped[$section]);
}

function clypex_get_user_store_sections(PDO $pdo, int $userId, string $storeId = ''): array
{
    $stmt = $pdo->prepare(
        'SELECT section_key, payload_json
         FROM user_store_sections
         WHERE user_id = ?'
    );
    $stmt->execute([$userId]);

    $sections = [];
    foreach ($stmt->fetchAll() as $row) {
        $section = (string)($row['section_key'] ?? '');
        if ($section === '') {
            continue;
        }

        $decoded = json_decode($row['payload_json'] ?? 'null', true);
        if (clypex_section_is_store_scoped($section)) {
            $sections[$section] = clypex_read_store_scoped_payload($decoded, trim($storeId));
        } else {
            $sections[$section] = $decoded;
        }
    }

    return $sections;
}

function clypex_get_user_store_section(PDO $pdo, int $userId, string $section, string $storeId = '')
{
    $stmt = $pdo->prepare(
        'SELECT payload_json
         FROM user_store_sections
         WHERE user_id = ? AND section_key = ?
         LIMIT 1'
    );
    $stmt->execute([$userId, $section]);
    $payload = $stmt->fetchColumn();

    if ($payload === false) {
        return null;
    }

    $decoded = json_decode((string)$payload, true);
    if (clypex_section_is_store_scoped($section)) {
        return clypex_read_store_scoped_payload($decoded, trim($storeId));
    }

    return $decoded;
}

function clypex_save_user_store_section(PDO $pdo, int $userId, string $section, $value, string $storeId = ''): void
{
    $payloadToStore = $value;
    if (clypex_section_is_store_scoped($section)) {
        $stmt = $pdo->prepare(
            'SELECT payload_json
             FROM user_store_sections
             WHERE user_id = ? AND section_key = ?
             LIMIT 1'
        );
        $stmt->execute([$userId, $section]);
        $existing = $stmt->fetchColumn();
        $existingDecoded = $existing === false ? null : json_decode((string)$existing, true);
        $payloadToStore = clypex_write_store_scoped_payload($existingDecoded, trim($storeId), $value);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO user_store_sections (user_id, section_key, payload_json)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE
            payload_json = VALUES(payload_json),
            updated_at = CURRENT_TIMESTAMP'
    );

    $stmt->execute([
        $userId,
        $section,
        json_encode($payloadToStore, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
    ]);
}

function clypex_app_secret(): string
{
    static $secret = null;

    if ($secret !== null) {
        return $secret;
    }

    $baseSecret = getenv('CLYPEX_APP_SECRET');
    if (!is_string($baseSecret) || trim($baseSecret) === '') {
        $baseSecret = DB_PASS . '|' . SITE_URL . '|' . DB_NAME;
    }

    $secret = hash('sha256', $baseSecret, true);
    return $secret;
}

function clypex_encrypt_string(string $value): string
{
    if ($value === '') {
        return '';
    }

    if (!function_exists('openssl_encrypt')) {
        return 'plain:' . base64_encode($value);
    }

    $cipher = 'aes-256-cbc';
    $ivLength = openssl_cipher_iv_length($cipher);
    $iv = random_bytes($ivLength);
    $encrypted = openssl_encrypt($value, $cipher, clypex_app_secret(), OPENSSL_RAW_DATA, $iv);

    if ($encrypted === false) {
        return 'plain:' . base64_encode($value);
    }

    return 'enc:' . base64_encode($iv . $encrypted);
}

function clypex_decrypt_string(?string $value): ?string
{
    if (!is_string($value) || $value === '') {
        return null;
    }

    if (strpos($value, 'plain:') === 0) {
        $decoded = base64_decode(substr($value, 6), true);
        return $decoded === false ? null : $decoded;
    }

    if (strpos($value, 'enc:') !== 0 || !function_exists('openssl_decrypt')) {
        return null;
    }

    $payload = base64_decode(substr($value, 4), true);
    if ($payload === false) {
        return null;
    }

    $cipher = 'aes-256-cbc';
    $ivLength = openssl_cipher_iv_length($cipher);
    if (strlen($payload) <= $ivLength) {
        return null;
    }

    $iv = substr($payload, 0, $ivLength);
    $encrypted = substr($payload, $ivLength);
    $decrypted = openssl_decrypt($encrypted, $cipher, clypex_app_secret(), OPENSSL_RAW_DATA, $iv);

    return $decrypted === false ? null : $decrypted;
}

function clypex_default_subscription_start(): string
{
    return gmdate('Y-m-d H:i:s');
}

function clypex_default_subscription_expiry(): string
{
    return gmdate('Y-m-d H:i:s', time() + (14 * 24 * 60 * 60));
}

function clypex_generate_password_reset_token(): string
{
    return bin2hex(random_bytes(32));
}

function clypex_password_reset_link(string $token): string
{
return rtrim(SITE_URL, '/') . '/reset-password?token=' . urlencode($token);
}

function clypex_send_password_reset_link(string $email, string $token): bool
{
    $resetLink = clypex_password_reset_link($token);
    $subject = 'Reset your Clypex password';
    $supportLink = 'mailto:' . MAIL_FROM;
    $emailBody = clypex_render_auth_email([
        'preheader' => 'Use this secure link to choose a new password for your account.',
        'title' => 'Change your password',
        'introHtml' => 'We\'ve received a request to change your password. If this was not you, please <a href="' . clypex_html_escape($supportLink) . '" style="color:#2f67ea;text-decoration:underline;">contact us immediately</a> to secure your account, otherwise click the button below:',
        'buttonText' => 'Change password',
        'buttonUrl' => $resetLink,
        'buttonLabel' => $resetLink,
        'footerContext' => 'You are receiving this email because a password reset was requested for your Clypex account.',
        'text' => "Change your password\n\nWe've received a request to change your password.\nIf this was not you, contact us immediately at " . MAIL_FROM . " to secure your account.\n\nOpen the link below to choose a new password:\n{$resetLink}\n\nThis link expires in 60 minutes.\n\nThanks,\nThe Clypex Team"
    ]);

    return clypex_send_html_email($email, $subject, $emailBody['html'], $emailBody['text']);
}
