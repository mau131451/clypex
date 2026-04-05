<?php
require_once __DIR__ . '/config.php';

$pdo = clypex_db();
$context = clypex_resolve_storefront_context($pdo);

if ($context === null) {
    http_response_code(404);
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Store not found</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#070707;color:#f4f4f5;font-family:Arial,sans-serif}main{max-width:520px;padding:32px;text-align:center}h1{margin:0 0 12px;font-size:32px}p{margin:0;color:#a1a1aa;line-height:1.6}</style></head><body><main><h1>Store not found</h1><p>This storefront is not available yet. Publish a site in Builder and make sure the domain or store URL is configured correctly.</p></main></body></html>';
    exit;
}

$user = $context['user'];
$settings = $context['settings'];
$project = $context['project'];
$store = $context['store'];
$catalog = is_array($context['catalog'] ?? null) ? $context['catalog'] : ['products' => [], 'categories' => []];
$sections = is_array($context['sections'] ?? null) ? $context['sections'] : [];
$storeName = trim((string)($settings['storeName'] ?? $user['store_name'] ?? 'Store'));
$storeId = trim((string)($settings['storeId'] ?? ''));

if (!is_array($store) || !$store) {
    clypex_render_store_not_setup($storeName);
    exit;
}

if (in_array((string)($store['template'] ?? ''), ['aurex', 'apex'], true)) {
    $html = clypex_read_aurex_dist_html();

    if ($html !== false && $html !== '') {
        header('Content-Type: text/html; charset=utf-8');
        echo clypex_render_aurex_html($html, [
            'storeName' => $storeName,
            'storeId' => $storeId !== '' ? $storeId : 'd3632f38-ae97-4dee-89eb-a088d65cd979',
            'assetBase' => rtrim(SITE_URL, '/') . '/builder-template-aurex/dist',
            'runtimeSdkUrl' => clypex_runtime_sdk_url(),
            'runtimeAssetBase' => clypex_runtime_asset_base(),
            'runtimeData' => [
                'store' => [
                    'id' => $storeId !== '' ? $storeId : (string)($store['id'] ?? ''),
                    'name' => $storeName,
                    'slug' => (string)($settings['storeUrl'] ?? $store['slug'] ?? ''),
                    'description' => (string)($settings['description'] ?? ''),
                ],
                'settings' => is_array($settings) ? $settings : [],
                'products' => is_array($catalog['products'] ?? null) ? $catalog['products'] : [],
                'categories' => is_array($catalog['categories'] ?? null) ? $catalog['categories'] : [],
                'coupons' => is_array($sections['coupons'] ?? null) ? $sections['coupons'] : [],
                'reviews' => is_array($sections['reviews'] ?? null) ? $sections['reviews'] : [],
                'dialogs' => is_array($sections['dialogs'] ?? null) ? $sections['dialogs'] : [],
                'affiliateProgram' => is_array($sections['affiliateProgram'] ?? null) ? $sections['affiliateProgram'] : [],
                'stripeIntegration' => is_array($sections['stripeIntegration'] ?? null) ? $sections['stripeIntegration'] : null,
            ],
        ]);
        exit;
    }
}

$files = is_array($project['files'] ?? null) ? $project['files'] : [];
$html = (string)($files['index.html'] ?? '');
$css = (string)($files['style.css'] ?? '');

if ($html === '') {
    clypex_render_store_not_setup($storeName);
    exit;
}

$injected = $css !== ''
    ? (stripos($html, '</head>') !== false
        ? preg_replace('/<\/head>/i', "<style>\n{$css}\n</style>\n</head>", $html, 1)
        : "<style>\n{$css}\n</style>\n" . $html)
    : $html;

header('Content-Type: text/html; charset=utf-8');
echo $injected;
exit;

function clypex_resolve_storefront_context(PDO $pdo): ?array
{
    $host = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
    $host = preg_replace('/:\d+$/', '', $host) ?? $host;
    $primaryHost = strtolower((string)parse_url(SITE_URL, PHP_URL_HOST));
    $storeSlug = '';
    $requestedStoreId = isset($_GET['storeId']) ? trim((string)$_GET['storeId']) : '';

    if (preg_match('#^/s/([a-z0-9-]+)#i', (string)($_SERVER['REQUEST_URI'] ?? ''), $matches)) {
        $storeSlug = strtolower($matches[1]);
    } elseif (isset($_GET['store'])) {
        $storeSlug = strtolower(trim((string)$_GET['store']));
    } elseif ($host !== '' && $host !== $primaryHost && $host !== 'www.' . $primaryHost && $host !== 'localhost' && $host !== '127.0.0.1') {
        if (str_ends_with($host, '.' . STOREFRONT_BASE_DOMAIN)) {
            $storeSlug = substr($host, 0, -1 * (strlen(STOREFRONT_BASE_DOMAIN) + 1));
        } else {
            $stmt = $pdo->prepare(
                'SELECT u.*, d.dns_json
                 FROM user_domains d
                 INNER JOIN users u ON u.id = d.user_id
                 WHERE d.domain_name = ? AND d.status = "active"
                 LIMIT 1'
            );
            $stmt->execute([$host]);
            $user = $stmt->fetch();
            if (is_array($user)) {
                $dns = clypex_decode_dns_config($user['dns_json'] ?? '{}');
                $binding = isset($dns['storeBinding']) && is_array($dns['storeBinding']) ? $dns['storeBinding'] : [];
                $boundStoreId = trim((string)($binding['storeId'] ?? ''));
                $boundStoreSlug = trim((string)($binding['storeUrl'] ?? ''));
                return clypex_build_storefront_context(
                    $pdo,
                    $user,
                    $requestedStoreId !== '' ? $requestedStoreId : $boundStoreId,
                    $boundStoreSlug
                );
            }
        }
    }

    $snapshot = clypex_get_published_storefront_snapshot($requestedStoreId, $storeSlug);
    if (is_array($snapshot)) {
        $snapshotUserId = (int)($snapshot['userId'] ?? 0);
        $snapshotUser = null;
        if ($snapshotUserId > 0) {
            $stmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
            $stmt->execute([$snapshotUserId]);
            $snapshotUser = $stmt->fetch() ?: null;
        }

        return [
            'user' => is_array($snapshotUser) ? $snapshotUser : [
                'id' => $snapshotUserId,
                'store_name' => (string)($snapshot['store']['name'] ?? 'Store'),
            ],
            'settings' => is_array($snapshot['settings'] ?? null) ? $snapshot['settings'] : [],
            'store' => is_array($snapshot['store'] ?? null) ? $snapshot['store'] : [],
            'project' => is_array($snapshot['project'] ?? null) ? $snapshot['project'] : null,
            'catalog' => [
                'products' => is_array($snapshot['products'] ?? null) ? $snapshot['products'] : [],
                'categories' => is_array($snapshot['categories'] ?? null) ? $snapshot['categories'] : [],
            ],
            'sections' => [
                'coupons' => is_array($snapshot['coupons'] ?? null) ? $snapshot['coupons'] : [],
                'reviews' => is_array($snapshot['reviews'] ?? null) ? $snapshot['reviews'] : [],
                'dialogs' => is_array($snapshot['dialogs'] ?? null) ? $snapshot['dialogs'] : [],
                'affiliateProgram' => is_array($snapshot['affiliateProgram'] ?? null) ? $snapshot['affiliateProgram'] : [],
                'stripeIntegration' => is_array($snapshot['stripeIntegration'] ?? null) ? $snapshot['stripeIntegration'] : null,
            ],
        ];
    }

    if ($storeSlug !== '') {
        $user = clypex_find_user_by_store_slug($pdo, $storeSlug);
        if (is_array($user)) {
            $context = clypex_build_storefront_context($pdo, $user, $requestedStoreId, $storeSlug);
            if (is_array($context)) {
                return $context;
            }
        }
    }

    if ($requestedStoreId !== '') {
        $user = clypex_find_user_by_store_id($pdo, $requestedStoreId);
        if (is_array($user)) {
            return clypex_build_storefront_context($pdo, $user, $requestedStoreId, $storeSlug);
        }
    }

    $user = clypex_find_user_by_published_store($pdo, $requestedStoreId, $storeSlug);
    if (is_array($user)) {
        return clypex_build_storefront_context($pdo, $user, $requestedStoreId, $storeSlug);
    }

    if ($requestedStoreId !== '' || $storeSlug !== '') {
        clypex_start_session();
        $sessionUserId = isset($_SESSION['user_id']) ? (int)$_SESSION['user_id'] : 0;
        if ($sessionUserId > 0) {
            $stmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
            $stmt->execute([$sessionUserId]);
            $sessionUser = $stmt->fetch();
            if (is_array($sessionUser)) {
                $context = clypex_build_storefront_context($pdo, $sessionUser, $requestedStoreId, $storeSlug);
                if (is_array($context)) {
                    return $context;
                }
            }
        }
    }

    return null;
}

function clypex_build_storefront_context(PDO $pdo, array $user, string $requestedStoreId = '', string $requestedSlug = ''): ?array
{
    $publishedStorefronts = clypex_load_store_section($pdo, (int)$user['id'], 'published_storefronts') ?: [];
    $publishedEntry = clypex_select_published_storefront($publishedStorefronts, $requestedStoreId, $requestedSlug);
    if (is_array($publishedEntry)) {
        $publishedStore = isset($publishedEntry['store']) && is_array($publishedEntry['store']) ? $publishedEntry['store'] : [];
        $publishedSettings = isset($publishedEntry['settings']) && is_array($publishedEntry['settings']) ? $publishedEntry['settings'] : [];
        $publishedProject = isset($publishedEntry['project']) && is_array($publishedEntry['project']) ? $publishedEntry['project'] : null;
        $publishedProducts = isset($publishedEntry['products']) && is_array($publishedEntry['products']) ? $publishedEntry['products'] : [];
        $publishedCategories = isset($publishedEntry['categories']) && is_array($publishedEntry['categories']) ? $publishedEntry['categories'] : [];
        $publishedCoupons = isset($publishedEntry['coupons']) && is_array($publishedEntry['coupons']) ? $publishedEntry['coupons'] : [];
        $publishedReviews = isset($publishedEntry['reviews']) && is_array($publishedEntry['reviews']) ? $publishedEntry['reviews'] : [];
        $publishedDialogs = isset($publishedEntry['dialogs']) && is_array($publishedEntry['dialogs']) ? $publishedEntry['dialogs'] : [];
        $publishedAffiliateProgram = isset($publishedEntry['affiliateProgram']) && is_array($publishedEntry['affiliateProgram']) ? $publishedEntry['affiliateProgram'] : [];
        $publishedStripeIntegration = isset($publishedEntry['stripeIntegration']) && is_array($publishedEntry['stripeIntegration']) ? $publishedEntry['stripeIntegration'] : null;

        return [
            'user' => $user,
            'settings' => $publishedSettings,
            'store' => $publishedStore,
            'project' => $publishedProject,
            'catalog' => [
                'products' => $publishedProducts,
                'categories' => $publishedCategories,
            ],
            'sections' => [
                'coupons' => $publishedCoupons,
                'reviews' => $publishedReviews,
                'dialogs' => $publishedDialogs,
                'affiliateProgram' => $publishedAffiliateProgram,
                'stripeIntegration' => $publishedStripeIntegration,
            ],
        ];
    }

    $settings = clypex_load_store_section($pdo, (int)$user['id'], 'settings') ?: [];
    $builderStores = clypex_load_store_section($pdo, (int)$user['id'], 'builderStores') ?: [];
    $builderProjects = clypex_load_store_section($pdo, (int)$user['id'], 'builderProjects') ?: [];

    if (!is_array($builderStores) || !$builderStores) {
        return null;
    }

    usort($builderStores, static function ($left, $right): int {
        $leftPublished = (string)($left['status'] ?? '') === 'published';
        $rightPublished = (string)($right['status'] ?? '') === 'published';
        if ($leftPublished !== $rightPublished) {
            return $leftPublished ? -1 : 1;
        }
        return (int)($right['updatedAt'] ?? 0) <=> (int)($left['updatedAt'] ?? 0);
    });

    $store = clypex_select_store_context($builderStores, is_array($settings) ? $settings : [], $requestedStoreId, $requestedSlug);
    if (!$store) {
        return null;
    }
    $project = is_array($builderProjects[(string)($store['id'] ?? '')] ?? null)
        ? $builderProjects[(string)$store['id']]
        : null;
    $scopedSettings = clypex_scope_store_settings(is_array($settings) ? $settings : [], (string)($store['id'] ?? ''));
    $storeId = (string)($store['id'] ?? '');
    $catalog = clypex_get_catalog_payload($pdo, (int)$user['id'], $storeId);
    $coupons = clypex_get_user_store_section($pdo, (int)$user['id'], 'coupons', $storeId);
    $reviews = clypex_get_user_store_section($pdo, (int)$user['id'], 'reviews', $storeId);
    $dialogs = clypex_get_user_store_section($pdo, (int)$user['id'], 'dialogs', $storeId);
    $affiliateProgram = clypex_get_user_store_section($pdo, (int)$user['id'], 'affiliateProgram', $storeId);
    $stripeIntegration = clypex_get_user_store_section($pdo, (int)$user['id'], 'stripe_integration', $storeId);

    return [
        'user' => $user,
        'settings' => $scopedSettings,
        'store' => $store,
        'project' => $project,
        'catalog' => is_array($catalog) ? $catalog : ['products' => [], 'categories' => []],
        'sections' => [
            'coupons' => is_array($coupons) ? $coupons : [],
            'reviews' => is_array($reviews) ? $reviews : [],
            'dialogs' => is_array($dialogs) ? $dialogs : [],
            'affiliateProgram' => is_array($affiliateProgram) ? $affiliateProgram : [],
            'stripeIntegration' => is_array($stripeIntegration) ? $stripeIntegration : null,
        ],
    ];
}

function clypex_select_store_context(array $builderStores, array $settings, string $requestedStoreId, string $requestedSlug): ?array
{
    $storesMap = isset($settings['stores']) && is_array($settings['stores']) ? $settings['stores'] : [];

    foreach ($builderStores as $store) {
        if ($requestedStoreId !== '' && (string)($store['id'] ?? '') === $requestedStoreId) {
            return $store;
        }
    }

    foreach ($builderStores as $store) {
        $storeId = (string)($store['id'] ?? '');
        $scoped = isset($storesMap[$storeId]) && is_array($storesMap[$storeId]) ? $storesMap[$storeId] : [];
        $candidateSlug = strtolower((string)($scoped['storeUrl'] ?? $store['slug'] ?? ''));
        if ($requestedSlug !== '' && $candidateSlug === strtolower($requestedSlug)) {
            return $store;
        }
    }

    foreach ($builderStores as $store) {
        if ((string)($store['id'] ?? '') === (string)($settings['activeStoreId'] ?? '')) {
            return $store;
        }
    }

    return $builderStores[0] ?? null;
}

function clypex_select_published_storefront($publishedStorefronts, string $requestedStoreId, string $requestedSlug): ?array
{
    if (!is_array($publishedStorefronts) || !$publishedStorefronts) {
        return null;
    }

    $normalizedSlug = strtolower(trim($requestedSlug));
    $normalizedStoreId = trim($requestedStoreId);

    if ($normalizedStoreId !== '' && isset($publishedStorefronts[$normalizedStoreId]) && is_array($publishedStorefronts[$normalizedStoreId])) {
        return $publishedStorefronts[$normalizedStoreId];
    }

    foreach ($publishedStorefronts as $entry) {
        if (!is_array($entry)) {
            continue;
        }

        $entryStore = isset($entry['store']) && is_array($entry['store']) ? $entry['store'] : [];
        $entrySettings = isset($entry['settings']) && is_array($entry['settings']) ? $entry['settings'] : [];
        $entryStoreId = trim((string)($entryStore['id'] ?? $entrySettings['storeId'] ?? ''));
        $entrySlug = strtolower(trim((string)($entryStore['slug'] ?? $entrySettings['storeUrl'] ?? '')));

        if ($normalizedStoreId !== '' && $entryStoreId === $normalizedStoreId) {
            return $entry;
        }

        if ($normalizedSlug !== '' && $entrySlug === $normalizedSlug) {
            return $entry;
        }
    }

    return null;
}

function clypex_render_store_not_setup(string $storeName): void
{
    http_response_code(200);
    header('Content-Type: text/html; charset=utf-8');
    $safeName = htmlspecialchars($storeName !== '' ? $storeName : 'Store', ENT_QUOTES, 'UTF-8');
    echo '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' . $safeName . ' not setup</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;overflow:hidden;background:radial-gradient(circle at 18% 16%,rgba(95,31,43,.22),transparent 30%),radial-gradient(circle at 84% 88%,rgba(48,77,128,.26),transparent 30%),linear-gradient(135deg,#0a090c 0%,#090909 48%,#0b1220 100%);color:#fff;font-family:Inter,Arial,sans-serif}main{position:relative;z-index:1;max-width:720px;padding:32px;text-align:center}img{width:52px;height:52px;border-radius:12px;display:block;margin:0 auto 22px;box-shadow:0 18px 40px rgba(0,0,0,.3)}.badge{width:56px;height:56px;border-radius:999px;background:rgba(245,158,11,.14);display:grid;place-items:center;margin:0 auto 22px;color:#fbbf24}h1{margin:0 0 14px;font-size:60px;line-height:1;font-weight:700;letter-spacing:-.05em}p{margin:0 auto 28px;max-width:520px;color:rgba(255,255,255,.62);font-size:18px;line-height:1.65}.btn{display:inline-flex;align-items:center;justify-content:center;height:44px;padding:0 22px;border-radius:10px;background:#2f66df;color:#fff;text-decoration:none;font-weight:700}.foot{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);font-size:14px;color:rgba(255,255,255,.5)}</style></head><body><main><img src="assets/brand/clypex-icon.png" alt="Clypex"/><div class="badge"><svg width="26" height="26" viewBox="0 0 26 26" fill="none"><path d="M13 4.1 23 21.9H3L13 4.1Zm0 6v5.4m0 3.3h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div><h1>Store not setup</h1><p>This store has not been configured yet. Publish the storefront in Builder and connect the correct domain or store URL to bring it live.</p><a class="btn" href="builder">Build your store</a></main><div class="foot">Powered by Clypex</div></body></html>';
}

function clypex_load_store_section(PDO $pdo, int $userId, string $section)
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

    return json_decode((string)$payload, true);
}
