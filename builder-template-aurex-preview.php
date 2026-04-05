<?php
require_once __DIR__ . '/config.php';

$storeId = trim((string)($_GET['storeId'] ?? 'd3632f38-ae97-4dee-89eb-a088d65cd979'));
$html = clypex_read_aurex_dist_html();

if ($html === '') {
    http_response_code(500);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Apex preview bundle is missing.';
    exit;
}

header('Content-Type: text/html; charset=utf-8');
$rendered = clypex_render_aurex_html($html, [
    'storeName' => 'Clypex Apex Preview',
    'storeId' => $storeId,
    'assetBase' => './builder-template-aurex/dist',
    'runtimeSdkUrl' => './clypex-runtime-sdk.php',
    'runtimeAssetBase' => './clypex-runtime-asset.php?path=',
]);

$previewRuntime = <<<'HTML'
<script src="./clypex-store.js"></script>
<style>
html, body {
  min-height: 100%;
  background: #050505 !important;
}
body {
  margin: 0;
  overflow-x: hidden;
}
#root {
  min-height: 100vh;
  background: #050505;
}
</style>
<script>
(function () {
  var globalRef = typeof globalThis !== 'undefined' ? globalThis : window;
  var params = new URLSearchParams(window.location.search);
  var storeId = String(params.get('storeId') || '').trim();
  var storeApi = window.ClypexStore || null;
  var previewReportedReady = false;
  var originalConsoleError = window.console && typeof window.console.error === 'function'
    ? window.console.error.bind(window.console)
    : null;
  var originalConsoleWarn = window.console && typeof window.console.warn === 'function'
    ? window.console.warn.bind(window.console)
    : null;

  function postToBuilder(type, payload) {
    try {
      if (!window.parent || window.parent === window) return;
      window.parent.postMessage(Object.assign({
        source: 'clypex-builder-preview',
        type: type,
        storeId: storeId
      }, payload || {}), '*');
    } catch (error) {}
  }

  function stringifyConsoleArgs(args) {
    return Array.prototype.map.call(args || [], function (item) {
      if (typeof item === 'string') return item;
      if (item instanceof Error) return item.message || String(item);
      try {
        return JSON.stringify(item);
      } catch (error) {
        return String(item);
      }
    }).join(' ').trim();
  }

  function reportConsole(level, message) {
    var text = String(message || '').trim();
    if (!text) return;
    postToBuilder('console', {
      level: level || 'info',
      message: text
    });
  }

  function reportReady() {
    if (previewReportedReady) return;
    previewReportedReady = true;
    postToBuilder('ready', {
      href: window.location.href
    });
  }

  function fetchJsonSync(url) {
    try {
      var request = new XMLHttpRequest();
      request.open('GET', url, false);
      request.send(null);
      if (request.status >= 200 && request.status < 300) {
        return JSON.parse(request.responseText || '{}');
      }
    } catch (error) {}
    return null;
  }

  function withStoreId(url) {
    try {
      var target = new URL(url, window.location.href);
      if (storeId) {
        target.searchParams.set('storeId', storeId);
      }
      return target.toString();
    } catch (error) {
      return url;
    }
  }

  function showPreviewError(message) {
    reportConsole('error', message);
    var root = document.getElementById('root');
    var body = document.body;
    if (!body) return;
    body.style.margin = '0';
    body.style.minHeight = '100vh';
    body.style.background = '#06090f';
    body.innerHTML = '<div style="min-height:100vh;display:grid;place-items:center;padding:32px;background:radial-gradient(circle at 18% 16%,rgba(95,31,43,.22),transparent 30%),radial-gradient(circle at 84% 88%,rgba(48,77,128,.26),transparent 30%),linear-gradient(135deg,#0a090c 0%,#090909 48%,#0b1220 100%);color:#fff;font-family:Inter,Arial,sans-serif"><div style="width:min(100%,620px);text-align:center"><div style="width:58px;height:58px;border-radius:16px;background:rgba(239,68,68,.12);display:grid;place-items:center;margin:0 auto 18px;color:#ff8b8b;font-size:28px">!</div><h1 style="margin:0 0 12px;font-size:34px;line-height:1.1">Preview failed</h1><p style="margin:0 auto;max-width:520px;color:rgba(255,255,255,.72);font-size:15px;line-height:1.7">' + String(message || 'Unknown error').replace(/[&<>"]/g, function (char) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[char]; }) + '</p></div></div>';
    if (root && root.parentNode) root.parentNode.removeChild(root);
  }

  window.addEventListener('error', function (event) {
    if (!event || !event.message) return;
    reportConsole('error', event.message);
    showPreviewError(event.message);
  });

  window.addEventListener('unhandledrejection', function (event) {
    var reason = event && event.reason;
    var message = typeof reason === 'string'
      ? reason
      : (reason && reason.message ? reason.message : 'Unhandled promise rejection');
    reportConsole('error', message);
    showPreviewError(message);
  });

  if (window.console && typeof window.console.error === 'function') {
    window.console.error = function () {
      reportConsole('error', stringifyConsoleArgs(arguments));
      if (originalConsoleError) originalConsoleError.apply(null, arguments);
    };
  }

  if (window.console && typeof window.console.warn === 'function') {
    window.console.warn = function () {
      reportConsole('warning', stringifyConsoleArgs(arguments));
      if (originalConsoleWarn) originalConsoleWarn.apply(null, arguments);
    };
  }

  function normalizeVisibility(value) {
    if (typeof value === 'number' && isFinite(value)) return value;
    if (value === 'public') return 0;
    if (value === 'unlisted') return 1;
    if (value === 'private') return 2;
    return 0;
  }

  function normalizeStockMode(value, quantity, variant) {
    if (typeof value === 'number' && isFinite(value)) return value;
    var mode = String(value || '').toLowerCase();
    if (mode === 'unlimited') return 1;
    if (mode === 'manual' || mode === 'fixed') return 2;
    if (mode === 'ignored') return 1;
    if (mode === 'out_of_stock' || mode === 'out-of-stock') return 2;
    if (variant && variant.stockMode != null) return Number(variant.stockMode) || 0;
    return Number(quantity || 0) > 0 ? 2 : 0;
  }

  function getVariantPreviewStock(variant) {
    if (!variant || typeof variant !== 'object') return 0;

    var mode = String(variant.stockMode || '').toLowerCase();
    if (mode === 'manual' || mode === 'fixed') {
      return Number(variant.stockQuantity || variant.stock || 0);
    }

    var delivery = variant.delivery && typeof variant.delivery === 'object' ? variant.delivery : {};
    var selectedMethods = Array.isArray(delivery.selectedMethods) ? delivery.selectedMethods : [];
    var total = 0;

    if (selectedMethods.indexOf('license_keys') !== -1) {
      total += Array.isArray(delivery.licenseKeys) ? delivery.licenseKeys.length : 0;
    }

    if (selectedMethods.indexOf('file_downloads') !== -1) {
      total += Array.isArray(delivery.files) ? delivery.files.length : 0;
    }

    return total;
  }

  function normalizeImageNames(product) {
    if (Array.isArray(product && product.imageNames) && product.imageNames.length) {
      return product.imageNames.map(String).filter(Boolean);
    }

    if (Array.isArray(product && product.images) && product.images.length) {
      return product.images.map(function (image) {
        if (!image || typeof image !== 'object') return '';
        return String(image.data || image.url || image.src || '').trim();
      }).filter(Boolean);
    }

    if (typeof product.image === 'string' && product.image.trim()) {
      return [product.image.trim()];
    }

    return [];
  }

  function getImageCount(product) {
    return normalizeImageNames(product).length;
  }

  function mergeCatalogItems(preferredItems, fallbackItems) {
    var fallbackMap = Array.isArray(fallbackItems)
      ? fallbackItems.reduce(function (map, item) {
          if (!item || typeof item !== 'object') return map;
          var key = String(item.id || item.slug || '');
          if (key) map[key] = item;
          return map;
        }, {})
      : {};

    if (!Array.isArray(preferredItems) || !preferredItems.length) {
      return Array.isArray(fallbackItems) ? fallbackItems : [];
    }

    return preferredItems.map(function (item) {
      if (!item || typeof item !== 'object') return item;
      var key = String(item.id || item.slug || '');
      var fallback = key && fallbackMap[key] ? fallbackMap[key] : null;
      if (!fallback || typeof fallback !== 'object') return item;

      if (getImageCount(item) > 0 || getImageCount(fallback) === 0) {
        return item;
      }

      return Object.assign({}, fallback, item, {
        images: Array.isArray(fallback.images) ? fallback.images : (Array.isArray(item.images) ? item.images : []),
        imageNames: getImageCount(fallback) ? normalizeImageNames(fallback) : normalizeImageNames(item)
      });
    });
  }

  function buildRuntimeData() {
    if (!storeApi) {
      return {
        store: {
          id: storeId,
          name: 'Apex Store',
          slug: 'mystore',
          description: ''
        },
        settings: {
          storeName: 'Apex Store',
          storeUrl: 'mystore',
          logoDataUrl: '/assets/brand/clypex-icon.png',
          bannerDataUrl: ''
        },
        products: [],
        categories: [],
        coupons: [],
        reviews: [],
        dialogs: [],
        affiliateProgram: {},
        stripeIntegration: null
      };
    }

    var builderStores = typeof storeApi.getBuilderStores === 'function' ? storeApi.getBuilderStores() : [];
    var activeStore = storeId && Array.isArray(builderStores)
      ? (builderStores.find(function (item) { return item && String(item.id || '') === storeId; }) || null)
      : (typeof storeApi.getActiveStore === 'function' ? storeApi.getActiveStore() : null);
    var settings = typeof storeApi.getStoreSettings === 'function'
      ? storeApi.getStoreSettings(storeId)
      : (typeof storeApi.getSettings === 'function' ? storeApi.getSettings() : {});
    var products = typeof storeApi.getProducts === 'function' ? storeApi.getProducts() : [];
    var categories = typeof storeApi.getCategories === 'function' ? storeApi.getCategories() : [];
    var coupons = typeof storeApi.getCoupons === 'function' ? storeApi.getCoupons() : [];
    var reviews = typeof storeApi.getReviews === 'function' ? storeApi.getReviews() : [];
    var dialogs = typeof storeApi.getDialogs === 'function' ? storeApi.getDialogs() : [];
    var affiliateProgram = typeof storeApi.getAffiliateProgram === 'function' ? storeApi.getAffiliateProgram() : {};

    var productsPayload = fetchJsonSync(withStoreId('./api/products.php'));
    var apiProducts = productsPayload && Array.isArray(productsPayload.items) ? productsPayload.items : [];
    products = mergeCatalogItems(Array.isArray(products) ? products : [], apiProducts);
    if ((!Array.isArray(products) || !products.length) && apiProducts.length) {
      products = apiProducts;
    }

    var categoriesPayload = fetchJsonSync(withStoreId('./api/categories.php'));
    var apiCategories = categoriesPayload && Array.isArray(categoriesPayload.items) ? categoriesPayload.items : [];
    if ((!Array.isArray(categories) || !categories.length) && apiCategories.length) {
      categories = apiCategories;
    }

    if ((!settings || !Object.keys(settings).length) && storeApi && typeof storeApi.getSettings === 'function') {
      settings = storeApi.getSettings() || {};
    }

    var mappedProducts = products.map(function (product, index) {
      var imageNames = normalizeImageNames(product);
      var variants = Array.isArray(product.variants) && product.variants.length
        ? product.variants
        : [{
            id: 'var_' + String(product.id || index),
            name: 'Default',
            price: Number(product.price || 0),
            stockMode: product.stock > 0 ? 'manual' : 'calculated',
            stockQuantity: Number(product.stock || 0)
          }];
      return {
        id: String(product.id || 'product_' + index),
        slug: String(product.slug || product.id || ('product-' + index)).trim(),
        name: String(product.name || 'Untitled product'),
        description: String(product.description || ''),
        metadata: String(product.metadata || ''),
        visibility: normalizeVisibility(product.visibility),
        isBestSeller: Boolean(product.bestSeller),
        order: index,
        imageNames: imageNames,
        variants: variants.map(function (variant, variantIndex) {
          var variantStock = getVariantPreviewStock(variant);
          return {
            id: String(variant.id || ('variant_' + index + '_' + variantIndex)),
            name: String(variant.name || 'Default'),
            cost: Number(variant.price || variant.cost || 0),
            stockMode: normalizeStockMode(variant.stockMode, variantStock, variant),
            stock: Number(variantStock || 0),
            stockQuantity: Number(variantStock || 0),
            order: variantIndex
          };
        })
      };
    });

    var mappedCategories = categories.map(function (category, index) {
      var productIds = Array.isArray(category.productIds) ? category.productIds.map(String) : [];
      var linkedProduct = mappedProducts.find(function (product) {
        return productIds.indexOf(String(product.id || '')) !== -1;
      });
      return {
        id: String(category.id || 'category_' + index),
        name: String(category.name || 'Category'),
        slug: String(category.slug || category.id || ('category-' + index)),
        visibility: normalizeVisibility(category.visibility),
        order: index,
        productCount: Array.isArray(category.productIds) ? category.productIds.length : 0,
        imageName: linkedProduct && linkedProduct.imageNames[0] ? linkedProduct.imageNames[0] : '',
        products: productIds
      };
    });

    return {
      store: {
        id: String(settings.storeId || (activeStore && activeStore.id) || storeId || ''),
        name: String(settings.storeName || (activeStore && activeStore.name) || 'Apex Store').trim() || 'Apex Store',
        slug: String(settings.storeUrl || (activeStore && activeStore.slug) || 'mystore').trim() || 'mystore',
        description: String(settings.description || '').trim()
      },
      settings: {
        ...settings,
        storeName: String(settings.storeName || (activeStore && activeStore.name) || 'Apex Store').trim() || 'Apex Store',
        storeUrl: String(settings.storeUrl || (activeStore && activeStore.slug) || 'mystore').trim() || 'mystore',
        storeId: String(settings.storeId || (activeStore && activeStore.id) || storeId || ''),
        logoDataUrl: String(settings.logoDataUrl || '/assets/brand/clypex-icon.png'),
        bannerDataUrl: String(settings.bannerDataUrl || '')
      },
      products: mappedProducts,
      categories: mappedCategories,
      coupons: Array.isArray(coupons) ? coupons : [],
      reviews: Array.isArray(reviews) ? reviews : [],
      dialogs: Array.isArray(dialogs) ? dialogs : [],
      affiliateProgram: affiliateProgram && typeof affiliateProgram === 'object' ? affiliateProgram : {},
      stripeIntegration: null
    };
  }

  function createFormatter() {
    var formatter;
    try {
      formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
    } catch (error) {
      formatter = {
        format: function (value) {
          return '$' + Number(value || 0).toFixed(2);
        }
      };
    }

    if (typeof formatter.formatPrice !== 'function') {
      formatter.formatPrice = function (value, currency) {
        try {
          return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currency || 'USD'
          }).format(Number(value || 0));
        } catch (error) {
          return formatter.format(Number(value || 0));
        }
      };
    }

    return formatter;
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function findProduct(storefront, slugOrId) {
    var products = Array.isArray(storefront && storefront.products) ? storefront.products : [];
    return products.find(function (item) {
      return item && (String(item.id || '') === String(slugOrId || '') || String(item.slug || '') === String(slugOrId || ''));
    }) || null;
  }

  function buildPreviewApi(storefront) {
    var basket = [];

    function getBasketSnapshot() {
      return basket.map(function (item) {
        var product = findProduct(storefront, item.productId) || {};
        var variants = Array.isArray(product.variants) ? product.variants : [];
        var variant = variants.find(function (entry) {
          return String(entry.id || '') === String(item.variantId || '');
        }) || variants[0] || {};
        return {
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          name: product.name || 'Product',
          price: Number(variant.cost || 0),
          image: product.imageNames && product.imageNames[0] ? './clypex-runtime-asset.php?path=' + encodeURIComponent(product.imageNames[0]) : ''
        };
      });
    }

    return {
      init: function () {
        return Promise.resolve({ success: true });
      },
      getStore: function () {
        return Promise.resolve({
          success: true,
          data: clone({
            products: storefront.products || [],
            categories: storefront.categories || [],
            name: storefront.store && storefront.store.name || '',
            description: storefront.store && storefront.store.description || ''
          })
        });
      },
      getProduct: function (slugOrId) {
        var product = findProduct(storefront, slugOrId);
        return Promise.resolve(product
          ? { success: true, data: clone(product) }
          : { success: false, data: null });
      },
      getProductReviews: function () {
        return Promise.resolve({ success: true, data: clone(storefront.reviews || []) });
      },
      getStoreLogoUrl: function () {
        return Promise.resolve(storefront.settings && storefront.settings.logoDataUrl ? storefront.settings.logoDataUrl : '');
      },
      getStoreBannerUrl: function () {
        return Promise.resolve(storefront.settings && storefront.settings.bannerDataUrl ? storefront.settings.bannerDataUrl : '');
      },
      createFormatter: function () {
        return Promise.resolve(createFormatter());
      },
      getBasket: function () {
        return getBasketSnapshot();
      },
      addToBasket: function (productId, variantId, quantity) {
        var existing = basket.find(function (item) {
          return item.productId === productId && item.variantId === variantId;
        });
        if (existing) {
          existing.quantity += Math.max(1, Number(quantity || 1));
          return;
        }
        basket.push({
          productId: productId,
          variantId: variantId,
          quantity: Math.max(1, Number(quantity || 1))
        });
      },
      removeFromBasket: function (productId, variantId) {
        basket = basket.filter(function (item) {
          return !(item.productId === productId && item.variantId === variantId);
        });
      },
      clearBasket: function () {
        basket = [];
      },
      checkout: function () {
        return Promise.resolve({
          success: false,
          message: 'Checkout is disabled in Builder preview.'
        });
      }
    };
  }

  var storefront = buildRuntimeData();
  function applyCatalogSync(catalog) {
    if (!catalog || typeof catalog !== 'object') return;
    var nextProducts = Array.isArray(catalog.products) ? catalog.products : [];
    var nextCategories = Array.isArray(catalog.categories) ? catalog.categories : [];
    if (catalog.store && typeof catalog.store === 'object') {
      storefront.store = Object.assign({}, storefront.store || {}, catalog.store);
    }
    if (catalog.settings && typeof catalog.settings === 'object') {
      storefront.settings = Object.assign({}, storefront.settings || {}, catalog.settings);
    }
    storefront.products = nextProducts;
    storefront.categories = nextCategories;
    globalRef.__CLYPEX_STOREFRONT__ = storefront;
    reportConsole('info', 'Template preview catalog synced: ' + String(nextProducts.length) + ' products, ' + String(nextCategories.length) + ' categories');
    try {
      window.dispatchEvent(new CustomEvent('clypex:products-updated', { detail: nextProducts }));
      window.dispatchEvent(new CustomEvent('clypex:categories-updated', { detail: nextCategories }));
    } catch (error) {}
  }
  globalRef.__CLYPEX_STOREFRONT__ = storefront;
  globalRef.clypex = buildPreviewApi(storefront);
  globalRef.komerza = globalRef.clypex;

  window.addEventListener('message', function (event) {
    var payload = event && event.data;
    if (!payload || payload.source !== 'clypex-builder-host') return;
    if (payload.type !== 'catalog-sync') return;
    if (payload.storeId && storeId && String(payload.storeId) !== String(storeId)) return;
    applyCatalogSync(payload.catalog || null);
  });

  window.addEventListener('load', function () {
    window.setTimeout(reportReady, 300);
  });

  window.setTimeout(function () {
    var root = document.getElementById('root');
    if (root && !root.innerHTML.trim()) {
      showPreviewError('The Apex app did not mount. This usually means one of the preview scripts or dynamic imports failed to load.');
    }
  }, 3500);
})();
</script>
HTML;

if (stripos($rendered, '</head>') !== false) {
    $rendered = preg_replace('/<\/head>/i', $previewRuntime . "\n</head>", $rendered, 1) ?? ($previewRuntime . $rendered);
} else {
    $rendered = $previewRuntime . $rendered;
}
echo $rendered;
