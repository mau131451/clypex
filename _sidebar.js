/* Shared top navigation component */
(function () {
  const SETTINGS_KEY = 'clypex_store_settings_v1';
  const UI_THEME_KEY = 'clypex_ui_theme_v1';
  const SIDEBAR_CACHE_KEY = 'clypex_sidebar_markup_v2';
  const DEFAULT_STORE_ICON = 'assets/brand/storelogo.png';
  const LOCAL_PREVIEW_USER = {
    email: 'local@clypex.dev',
    store_name: 'Clypex Preview',
    store_url: 'preview'
  };

  function isLocalPreview() {
    const hostname = String(window.location.hostname || '').toLowerCase();
    return window.location.protocol === 'file:' || hostname === 'localhost' || hostname === '127.0.0.1';
  }

  function ensureLocalPreviewSession() {
    if (!isLocalPreview()) return;
    if (!sessionStorage.getItem('clypex_logged_in')) sessionStorage.setItem('clypex_logged_in', '1');
    if (!localStorage.getItem('clypex_logged_in')) localStorage.setItem('clypex_logged_in', '1');
    if (!sessionStorage.getItem('clypex_user')) sessionStorage.setItem('clypex_user', JSON.stringify(LOCAL_PREVIEW_USER));
    if (!localStorage.getItem('clypex_user')) localStorage.setItem('clypex_user', JSON.stringify(LOCAL_PREVIEW_USER));
  }

  function resolveLocalPreviewHref(href) {
    const value = String(href || '').trim();
    if (!value || !isLocalPreview()) return value;
    if (/^(?:[a-z]+:|\/\/|#|\?)/i.test(value)) return value;
    if (value === '/') return 'index.html';

    const parts = value.split(/([?#].*)/, 2);
    const path = parts[0] || '';
    const suffix = value.slice(path.length);

    if (!path || path.includes('/') || /\.[a-z0-9]+$/i.test(path)) return value;
    return path + '.html' + suffix;
  }

  function patchLocalPreviewLinks(root) {
    if (!isLocalPreview()) return;
    (root || document).querySelectorAll('a[href]').forEach(function (link) {
      const original = link.getAttribute('href');
      const next = resolveLocalPreviewHref(original);
      if (next && next !== original) link.setAttribute('href', next);
    });
  }

  window.clypexResolveHref = resolveLocalPreviewHref;

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function hexToRgb(hex) {
    const normalized = String(hex || '').replace('#', '');
    const expanded = normalized.length === 3
      ? normalized.split('').map(function (part) { return part + part; }).join('')
      : normalized;
    if (!/^[0-9a-fA-F]{6}$/.test(expanded)) return [59, 130, 246];
    return [
      parseInt(expanded.slice(0, 2), 16),
      parseInt(expanded.slice(2, 4), 16),
      parseInt(expanded.slice(4, 6), 16)
    ];
  }

  function shade(hex, factor) {
    const rgb = hexToRgb(hex).map(function (part) {
      return Math.max(0, Math.min(255, Math.round(part * factor)));
    });
    return '#' + rgb.map(function (part) {
      return part.toString(16).padStart(2, '0');
    }).join('');
  }

  function normalizeSettings(user, raw) {
    const accentColor = /^#[0-9a-fA-F]{6}$/.test(String(raw && raw.accentColor || '').trim())
      ? String(raw.accentColor).trim()
      : '#3B82F6';
    return {
      storeName: String(raw && raw.storeName || user.store_name || 'My Store').trim() || 'My Store',
      storeUrl: String(raw && raw.storeUrl || user.store_url || 'mystore').trim() || 'mystore',
      logoDataUrl: String(raw && raw.logoDataUrl || user.store_logo || '').trim(),
      accentColor: accentColor
    };
  }

  function applyTheme(settings) {
    const rgb = hexToRgb(settings.accentColor);
    const root = document.documentElement;
    root.style.setProperty('--accent-color', settings.accentColor);
    root.style.setProperty('--accent-color-rgb', rgb.join(', '));
    root.style.setProperty('--accent-hover', shade(settings.accentColor, 0.88));
    root.style.setProperty('--accent-soft', 'rgba(' + rgb.join(', ') + ', 0.16)');
    root.style.setProperty('--accent-softer', 'rgba(' + rgb.join(', ') + ', 0.10)');
    root.style.setProperty('--accent-border', 'rgba(' + rgb.join(', ') + ', 0.28)');
  }

  function storeBadgeMarkup(settings, fallbackText) {
    return settings.logoDataUrl
      ? '<img src="' + escapeHtml(settings.logoDataUrl) + '" alt="' + escapeHtml(settings.storeName) + '" style="width:100%;height:100%;object-fit:cover;display:block"/>'
      : '<img src="' + escapeHtml(DEFAULT_STORE_ICON) + '" alt="Clypex" style="width:100%;height:100%;object-fit:cover;display:block"/>';
  }

  function getUiTheme() {
    return String(localStorage.getItem(UI_THEME_KEY) || 'dark').toLowerCase() === 'light' ? 'light' : 'dark';
  }

  function applyUiTheme(theme) {
    const nextTheme = String(theme || getUiTheme()).toLowerCase() === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', nextTheme);
    localStorage.setItem(UI_THEME_KEY, nextTheme);
    return nextTheme;
  }

  function navigateTo(href) {
    window.location.href = resolveLocalPreviewHref(href);
  }

  function toAbsoluteUrl(url) {
    var target = String(url || '').trim();
    if (!target) return '';
    var resolved = typeof window.clypexResolveHref === 'function'
      ? window.clypexResolveHref(target)
      : target;
    try {
      return new URL(resolved, window.location.href).href;
    } catch (error) {
      return resolved;
    }
  }

  function renderStoreUrlLabel(url) {
    const slug = String(url || '').trim() || 'mystore';
    return slug + '.myclypex.com';
  }

  ensureLocalPreviewSession();

  const authFlag = sessionStorage.getItem('clypex_logged_in') || localStorage.getItem('clypex_logged_in');
  if (authFlag !== '1') {
    navigateTo('login');
    return;
  }

  let user = {};
  try {
    user = JSON.parse(sessionStorage.getItem('clypex_user') || localStorage.getItem('clypex_user') || '{}');
  } catch (error) {
    user = {};
  }

  const storeApi = window.ClypexStore || null;
  const settings = storeApi && typeof storeApi.getSettings === 'function'
    ? storeApi.getSettings()
    : normalizeSettings(user, readJSON(SETTINGS_KEY, {}));
  const activeStore = storeApi && typeof storeApi.getActiveStore === 'function'
    ? storeApi.getActiveStore()
    : null;
  const builderStores = storeApi && typeof storeApi.getBuilderStores === 'function'
    ? storeApi.getBuilderStores()
    : [];
  const brandSettings = storeApi && typeof storeApi.getStoreSettings === 'function'
    ? storeApi.getStoreSettings(activeStore && activeStore.id)
    : settings;
  applyTheme(settings);
  applyUiTheme();

  const email = user.email || '';
  const username = email.split('@')[0] || 'User';
  const avatar = (username[0] || 'U').toUpperCase();
  const currentFile = location.pathname.split('/').pop() || '';
  const page = (currentFile.replace(/\.(html|php)$/i, '') || 'index').toLowerCase();

  const navItems = [
    { label: 'Dashboard', href: 'dashboard', pages: ['index', 'dashboard'] },
    { label: 'Orders', href: 'orders', pages: ['orders'] },
    { label: 'Products', href: 'products', pages: ['products'] },
    { label: 'Categories', href: 'categories', pages: ['categories'] },
    { label: 'Coupons', href: 'coupons', pages: ['coupons'] },
    { label: 'Discount Dialogs', href: 'discount-dialogs', pages: ['discount-dialogs'] },
    { label: 'Customers', href: 'customers', pages: ['customers'] },
    { label: 'Reviews', href: 'reviews', pages: ['reviews'] },
    { label: 'Affiliates', href: 'affiliates', pages: ['affiliates'] },
    { label: 'Builder', href: 'builder', pages: ['builder'] },
    { label: 'Settings', href: 'settings', pages: ['settings', 'account-settings'] },
    { label: 'Payment Methods', href: 'payments', pages: ['payments'] },
    { label: 'Teams', href: 'teams', pages: ['teams'] },
    { label: 'OAuth Applications', href: 'oauth', pages: ['oauth'] },
    { label: 'API Keys', href: 'api-keys', pages: ['api', 'api-keys'] }
  ];

  const titles = {
    index: 'Dashboard',
    dashboard: 'Dashboard',
    orders: 'Orders',
    products: 'Products',
    categories: 'Categories',
    coupons: 'Coupons',
    'discount-dialogs': 'Discount Dialogs',
    customers: 'Customers',
    reviews: 'Reviews',
    affiliates: 'Affiliates',
    builder: 'Builder',
    settings: 'Settings',
    payments: 'Payment Methods',
    teams: 'Teams',
    oauth: 'OAuth Applications',
    api: 'API Keys',
    'api-keys': 'API Keys',
    'account-settings': 'Account Settings'
  };
  document.title = (titles[page] || page || 'Dashboard') + ' - Clypex Dashboard';

  const mount = document.getElementById('sidebar');
  if (!mount) return;

  const otherBuilderStores = builderStores.filter(function (store) {
    return !(activeStore && activeStore.id === store.id);
  });

  mount.innerHTML = [
    '<div class="topbar-shell">',
    '  <div class="topbar">',
    '    <button class="topbar-brand topbar-store-trigger" id="topbar-store-trigger" type="button" aria-label="Open store menu">',
    '      <div class="topbar-brandmark" id="topbar-store-brand">' + storeBadgeMarkup(brandSettings, avatar) + '</div>',
    '      <div class="topbar-brandcopy">',
    '        <div class="topbar-brandname" id="topbar-store-name">' + escapeHtml(brandSettings.storeName) + '</div>',
    '        <div class="topbar-brandurl" id="topbar-store-url">' + escapeHtml(renderStoreUrlLabel(brandSettings.storeUrl)) + '</div>',
    '      </div>',
    '      <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M4 5.5 7 8.5l3-3" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    '    </button>',
    '    <div class="topbar-tabs" id="global-top-tabs">',
         navItems.map(function (item) {
           const isActive = item.pages.indexOf(page) !== -1;
           return '<a class="topbar-tab' + (isActive ? ' active' : '') + '" href="' + item.href + '">' + item.label + '</a>';
         }).join(''),
    '      <span class="tab-slider-indicator" aria-hidden="true"></span>',
    '    </div>',
    '    <div class="topbar-actions">',
    '      <button class="topbar-user" id="topbar-user-btn" type="button" aria-label="Open account menu">',
    '        <span class="topbar-user-avatar">' + escapeHtml(avatar) + '</span>',
    '        <span class="topbar-user-copy">',
    '          <span class="topbar-user-name">' + escapeHtml(username) + '</span>',
    '          <span class="topbar-user-email">' + escapeHtml(email) + '</span>',
    '        </span>',
    '        <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M4 5.5 7 8.5l3-3" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    '      </button>',
    '    </div>',
    '  </div>',
    '</div>',
    '<div id="store-popup" class="store-popup" style="display:none">',
    '  <div class="store-popup-head">',
    '    <div class="store-popup-brandmark" id="store-popup-brandmark">' + storeBadgeMarkup(brandSettings, avatar) + '</div>',
    '    <div class="store-popup-copy">',
    '      <div class="store-popup-name" id="store-popup-name">' + escapeHtml(brandSettings.storeName) + '</div>',
    '      <div class="store-popup-url" id="store-popup-url">' + escapeHtml(renderStoreUrlLabel(brandSettings.storeUrl)) + '</div>',
    '    </div>',
    '  </div>',
    '  <div class="store-popup-list" id="store-popup-list"' + (otherBuilderStores.length ? '' : ' style="display:none"') + '>',
         otherBuilderStores.map(function (store) {
           const scoped = storeApi && typeof storeApi.getStoreSettings === 'function'
             ? storeApi.getStoreSettings(store.id)
             : { storeName: store.name, storeUrl: store.slug, logoDataUrl: store.logoDataUrl || '' };
           return '<div class="store-popup-store-row">' +
             '<button class="store-popup-store" type="button" data-store-id="' + escapeHtml(store.id) + '">' +
             '<span class="store-popup-store-icon">' + storeBadgeMarkup(scoped, avatar) + '</span>' +
             '<span class="store-popup-store-copy"><span class="store-popup-store-name">' + escapeHtml(scoped.storeName || store.name) + '</span><span class="store-popup-store-url">' + escapeHtml(renderStoreUrlLabel(scoped.storeUrl || store.slug)) + '</span></span>' +
             '</button>' +
             (builderStores.length > 1 ? '<button class="store-popup-delete" type="button" data-delete-store="' + escapeHtml(store.id) + '" aria-label="Delete store"><svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M4.4 3.2h6.2M5.4 3.2V2.6c0-.4.3-.7.7-.7h2.8c.4 0 .7.3.7.7v.6M3.9 4.4l.4 6.2c0 .6.5 1 1.1 1h4.2c.6 0 1-.4 1.1-1l.4-6.2M6.1 5.7v3.7M8.9 5.7v3.7" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg></button>' : '') +
             '</div>';
         }).join(''),
    '  </div>',
    '  <div class="pp-divider" id="store-popup-divider"' + (otherBuilderStores.length ? '' : ' style="display:none"') + '></div>',
    '  <div class="pp-items">',
    '    <button class="pp-item" type="button" id="view-store-btn">',
    '      <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M4.9 3.1h7v7M11.9 3.1 4.5 10.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.8 8.4v2a1.5 1.5 0 0 1-1.5 1.5H4.6A1.5 1.5 0 0 1 3.1 10.4V4.7A1.5 1.5 0 0 1 4.6 3.2h2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>',
    '      View Store',
    '    </button>',
    '    <button class="pp-item" type="button" id="create-store-btn">',
    '      <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M7.5 3v9M3 7.5h9" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>',
    '      Create New Store',
    '    </button>',
    '  </div>',
    '</div>',
    '<div id="profile-popup" class="profile-popup" style="display:none">',
    '  <div class="pp-header">',
    '    <div class="pp-avatar">' + escapeHtml(avatar) + '</div>',
    '    <div>',
    '      <div class="pp-name">' + escapeHtml(username) + '</div>',
    '      <div class="pp-email">' + escapeHtml(email) + '</div>',
    '    </div>',
    '  </div>',
    '  <div class="pp-items">',
    '    <button class="pp-item" type="button" data-nav-href="account-settings?tab=profile">',
    '      <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><circle cx="7.5" cy="5" r="2.2" stroke="currentColor" stroke-width="1.2"/><path d="M3.1 12c.6-2.1 2.4-3.4 4.4-3.4s3.8 1.3 4.4 3.4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>',
    '      Account Settings',
    '    </button>',
    '    <button class="pp-item" type="button" data-nav-href="account-settings?tab=billing">',
    '      <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><rect x="1.5" y="3" width="12" height="9" rx="1.5" stroke="currentColor" stroke-width="1.2"/><path d="M1.5 6h12" stroke="currentColor" stroke-width="1.2"/></svg>',
    '      Billing',
    '    </button>',
    '    <button class="pp-item" type="button" data-nav-href="settings">',
    '      <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><circle cx="7.5" cy="7.5" r="1.5" stroke="currentColor" stroke-width="1.2"/><path d="M7.5 1.5v1M7.5 12.5v1M1.5 7.5h1M12.5 7.5h1M3.4 3.4l.7.7M10.9 10.9l.7.7M3.4 11.6l.7-.7M10.9 4.1l.7-.7" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>',
    '      Store Settings',
    '    </button>',
    '    <button class="pp-item" type="button" id="theme-menu-btn">',
    '      <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M8.6 2.3A5.4 5.4 0 1 0 12.7 9 4.6 4.6 0 0 1 8.6 2.3Z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>',
    '      Theme',
    '      <span class="pp-item-right" id="theme-current-label">' + escapeHtml(getUiTheme() === 'light' ? 'Light' : 'Dark') + '</span>',
    '    </button>',
    '    <div class="pp-divider"></div>',
    '    <button class="pp-item danger" type="button" id="sign-out-btn">',
    '      <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M5.5 2.5H3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h2.5M10 10.5l3-3-3-3M13 7.5H5.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    '      Sign out',
    '    </button>',
    '  </div>',
    '</div>',
    '<div id="theme-popup" class="profile-popup theme-popup" style="display:none">',
    '  <div class="pp-items">',
    '    <button class="pp-item" type="button" data-theme-option="light">',
    '      <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><circle cx="7.5" cy="7.5" r="2.2" stroke="currentColor" stroke-width="1.2"/><path d="M7.5 1.8v1.4M7.5 11.8v1.4M1.8 7.5h1.4M11.8 7.5h1.4M3.3 3.3l1 1M10.7 10.7l1 1M3.3 11.7l1-1M10.7 4.3l1-1" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>',
    '      Light',
    '    </button>',
    '    <button class="pp-item" type="button" data-theme-option="dark">',
    '      <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M8.6 2.3A5.4 5.4 0 1 0 12.7 9 4.6 4.6 0 0 1 8.6 2.3Z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>',
    '      Dark',
    '    </button>',
    '  </div>',
    '</div>',
    '<div id="create-store-modal" class="store-modal-backdrop" style="display:none">',
    '  <div class="store-modal" role="dialog" aria-modal="true" aria-labelledby="create-store-title">',
    '    <div class="store-modal-header">',
    '      <div id="create-store-title" class="store-modal-title">Create New Store</div>',
    '      <button id="create-store-close" class="store-modal-close" type="button" aria-label="Close">',
    '        <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4.5 4.5 13.5 13.5M13.5 4.5 4.5 13.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    '      </button>',
    '    </div>',
    '    <div class="store-modal-body">',
    '      <div class="store-modal-hero">',
    '        <div class="store-modal-hero-icon"><img src="' + escapeHtml(DEFAULT_STORE_ICON) + '" alt="Clypex"/></div>',
    '        <div class="store-modal-hero-title">Start a New Store</div>',
    '        <div class="store-modal-hero-copy">Create a new store to sell your digital products and services.</div>',
    '      </div>',
    '      <div class="store-modal-field">',
    '        <label class="store-modal-label" for="sidebar-store-name">Store Name <span>*</span></label>',
    '        <input id="sidebar-store-name" class="store-modal-input" type="text" maxlength="64" placeholder="My Awesome Store" autocomplete="off"/>',
    '      </div>',
    '      <div class="store-modal-field">',
    '        <label class="store-modal-label" for="sidebar-store-url">Store URL <span>*</span></label>',
    '        <div class="store-modal-url-row">',
    '          <input id="sidebar-store-url" class="store-modal-input" type="text" maxlength="64" placeholder="mystore" autocomplete="off"/>',
    '          <div class="store-modal-url-suffix">.myclypex.com</div>',
    '        </div>',
    '        <div class="store-modal-hint">This will be your store\'s web address</div>',
    '      </div>',
    '      <div class="store-modal-field">',
    '        <label class="store-modal-label" for="sidebar-store-description">Description</label>',
    '        <textarea id="sidebar-store-description" class="store-modal-textarea" rows="4" placeholder="Describe what you sell and how your store will be used."></textarea>',
    '      </div>',
    '      <div class="store-modal-note">',
    '        <div class="store-modal-note-title">Getting Started</div>',
    '        <div class="store-modal-note-copy">After creating your store, you\'ll be guided through setting up products, customizing your storefront, and configuring payment methods.</div>',
    '      </div>',
    '    </div>',
    '    <div class="store-modal-footer">',
    '      <button id="create-store-cancel" class="btn-act" type="button">Cancel</button>',
    '      <button id="create-store-submit" class="btn-primary" type="button" disabled>Create Store</button>',
    '    </div>',
    '  </div>',
    '</div>',
    '<div id="delete-store-modal" class="store-modal-backdrop" style="display:none">',
    '  <div class="store-modal store-delete-modal" role="dialog" aria-modal="true" aria-labelledby="delete-store-title">',
    '    <div class="store-modal-header">',
    '      <div id="delete-store-title" class="store-modal-title">Delete Store</div>',
    '      <button id="delete-store-close" class="store-modal-close" type="button" aria-label="Close">',
    '        <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4.5 4.5 13.5 13.5M13.5 4.5 4.5 13.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    '      </button>',
    '    </div>',
    '    <div class="store-modal-body">',
    '      <div class="store-delete-icon"><svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M5.5 4.2h9M6.8 4.2v-.9c0-.5.4-.9.9-.9h4.6c.5 0 .9.4.9.9v.9M4.9 5.8l.6 8.3c0 .7.6 1.3 1.4 1.3h6.2c.8 0 1.4-.6 1.4-1.3l.6-8.3M8 7.7v4.8M12 7.7v4.8" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg></div>',
    '      <div id="delete-store-copy" class="store-delete-copy">Type the store name to permanently delete it.</div>',
    '      <div class="store-modal-field">',
    '        <label class="store-modal-label" for="delete-store-input">Store Name</label>',
    '        <input id="delete-store-input" class="store-modal-input" type="text" autocomplete="off" placeholder="Enter store name"/>',
    '        <div class="store-modal-hint">This action removes the store from your dashboard and builder.</div>',
    '      </div>',
    '    </div>',
    '    <div class="store-modal-footer">',
    '      <button id="delete-store-cancel" class="btn-act" type="button">Cancel</button>',
    '      <button id="delete-store-submit" class="btn-danger" type="button" disabled>Delete Store</button>',
    '    </div>',
    '  </div>',
    '</div>'
  ].join('');

  mount.querySelectorAll('a[href="api"], a[href="api.html"], a[href="/api"], a[href="/api/"]').forEach(function (link) {
    link.setAttribute('href', 'api-keys');
  });

  try {
    sessionStorage.setItem(SIDEBAR_CACHE_KEY, mount.innerHTML);
  } catch (error) {}

  patchLocalPreviewLinks(mount);
  patchLocalPreviewLinks(document);

  function renderStorePopupList() {
    var popupList = document.getElementById('store-popup-list');
    var popupDivider = document.getElementById('store-popup-divider');
    if (!popupList) return;
    var stores = storeApi && typeof storeApi.getBuilderStores === 'function'
      ? storeApi.getBuilderStores()
      : [];
    var currentStore = storeApi && typeof storeApi.getActiveStore === 'function'
      ? storeApi.getActiveStore()
      : null;
    var visibleStores = stores.filter(function (store) {
      return !(currentStore && currentStore.id === store.id);
    });
    popupList.style.display = visibleStores.length ? '' : 'none';
    if (popupDivider) popupDivider.style.display = visibleStores.length ? '' : 'none';
    popupList.innerHTML = visibleStores.map(function (store) {
      var scoped = storeApi && typeof storeApi.getStoreSettings === 'function'
        ? storeApi.getStoreSettings(store.id)
        : { storeName: store.name, storeUrl: store.slug, logoDataUrl: store.logoDataUrl || '' };
      return '<div class="store-popup-store-row">' +
        '<button class="store-popup-store" type="button" data-store-id="' + escapeHtml(store.id) + '">' +
        '<span class="store-popup-store-icon">' + storeBadgeMarkup(scoped, avatar) + '</span>' +
        '<span class="store-popup-store-copy"><span class="store-popup-store-name">' + escapeHtml(scoped.storeName || store.name) + '</span><span class="store-popup-store-url">' + escapeHtml(renderStoreUrlLabel(scoped.storeUrl || store.slug)) + '</span></span>' +
        '</button>' +
        (stores.length > 1 ? '<button class="store-popup-delete" type="button" data-delete-store="' + escapeHtml(store.id) + '" aria-label="Delete store"><svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M4.4 3.2h6.2M5.4 3.2V2.6c0-.4.3-.7.7-.7h2.8c.4 0 .7.3.7.7v.6M3.9 4.4l.4 6.2c0 .6.5 1 1.1 1h4.2c.6 0 1-.4 1.1-1l.4-6.2M6.1 5.7v3.7M8.9 5.7v3.7" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg></button>' : '') +
        '</div>';
    }).join('');

    popupList.querySelectorAll('[data-store-id]').forEach(function (button) {
      button.addEventListener('click', function () {
        var storeId = button.getAttribute('data-store-id') || '';
        if (storeApi && typeof storeApi.setActiveStore === 'function' && storeId) {
          document.body.classList.add('store-switching');
          var overlay = document.getElementById('store-switch-overlay');
          if (overlay) overlay.style.display = 'flex';
          storeApi.setActiveStore(storeId);
          window.setTimeout(function () {
            window.location.reload();
          }, 120);
        }
      });
    });
    popupList.querySelectorAll('[data-delete-store]').forEach(function (button) {
      button.addEventListener('click', function (event) {
        event.stopPropagation();
        closeMenu(document.getElementById('store-popup'));
        setDeleteStoreModal(true, button.getAttribute('data-delete-store') || '');
      });
    });
  }

  var deleteStoreTargetId = '';

  function getStoreById(storeId) {
    var stores = storeApi && typeof storeApi.getBuilderStores === 'function'
      ? storeApi.getBuilderStores()
      : [];
    return stores.find(function (store) { return store.id === storeId; }) || null;
  }

  function updateDeleteStoreSubmitState() {
    var input = document.getElementById('delete-store-input');
    var submitButton = document.getElementById('delete-store-submit');
    var targetStore = getStoreById(deleteStoreTargetId);
    if (!input || !submitButton || !targetStore) return;
    submitButton.disabled = input.value.trim() !== String(targetStore.name || '').trim();
  }

  function setDeleteStoreModal(open, storeId) {
    var modal = document.getElementById('delete-store-modal');
    var input = document.getElementById('delete-store-input');
    var copy = document.getElementById('delete-store-copy');
    var title = document.getElementById('delete-store-title');
    if (!modal || !input || !copy || !title) return;
    deleteStoreTargetId = open ? String(storeId || '') : '';
    modal.style.display = open ? 'flex' : 'none';
    if (!open) {
      input.value = '';
      updateDeleteStoreSubmitState();
      return;
    }
    var store = getStoreById(deleteStoreTargetId);
    if (!store) {
      modal.style.display = 'none';
      deleteStoreTargetId = '';
      return;
    }
    title.textContent = 'Delete ' + String(store.name || 'Store');
    copy.innerHTML = 'Type <strong>' + escapeHtml(store.name) + '</strong> to permanently delete this store.';
    input.value = '';
    updateDeleteStoreSubmitState();
    window.setTimeout(function () {
      input.focus();
    }, 30);
  }

  function refreshBranding(nextSettings) {
    const brand = storeApi && typeof storeApi.getStoreSettings === 'function'
      ? storeApi.getStoreSettings(nextSettings && nextSettings.activeStoreId)
      : normalizeSettings(user, nextSettings || {});
    const nameNode = document.getElementById('topbar-store-name');
    const urlNode = document.getElementById('topbar-store-url');
    const badgeNode = document.getElementById('topbar-store-brand');
    const popupName = document.getElementById('store-popup-name');
    const popupUrl = document.getElementById('store-popup-url');
    const popupBrand = document.getElementById('store-popup-brandmark');
    if (nameNode) nameNode.textContent = brand.storeName;
    if (urlNode) urlNode.textContent = renderStoreUrlLabel(brand.storeUrl);
    if (badgeNode) badgeNode.innerHTML = storeBadgeMarkup(brand, avatar);
    if (popupName) popupName.textContent = brand.storeName;
    if (popupUrl) popupUrl.textContent = renderStoreUrlLabel(brand.storeUrl);
    if (popupBrand) popupBrand.innerHTML = storeBadgeMarkup(brand, avatar);
    applyTheme(brand);
    renderStorePopupList();
  }

  function closeMenu(menu) {
    if (!menu) return;
    menu.style.display = 'none';
  }

  function openFloatingMenu(menu, anchor) {
    if (!menu || !anchor) return;
    menu.style.display = 'block';
    const rect = anchor.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    const left = Math.max(16, Math.min(rect.right - menuRect.width, window.innerWidth - menuRect.width - 16));
    const top = Math.min(rect.bottom + 12, window.innerHeight - menuRect.height - 16);
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
  }

  window.sbUserMenu = function () {
    const popup = document.getElementById('profile-popup');
    const button = document.getElementById('topbar-user-btn');
    if (!popup || !button) return;
    if (popup.style.display === 'block') {
      closeMenu(popup);
      return;
    }
    openFloatingMenu(popup, button);
  };

  window.sbStoreMenu = function () {
    const popup = document.getElementById('store-popup');
    const button = document.getElementById('topbar-store-trigger');
    const profilePopup = document.getElementById('profile-popup');
    const themePopup = document.getElementById('theme-popup');
    if (!popup || !button) return;
    closeMenu(profilePopup);
    closeMenu(themePopup);
    if (popup.style.display === 'block') {
      closeMenu(popup);
      return;
    }
    openFloatingMenu(popup, button);
  };

  window.sbThemeMenu = function () {
    const popup = document.getElementById('theme-popup');
    const button = document.getElementById('theme-menu-btn');
    if (!popup || !button) return;
    if (popup.style.display === 'block') {
      closeMenu(popup);
      return;
    }
    openFloatingMenu(popup, button);
  };

  window.sbLogout = function () {
    sessionStorage.removeItem('clypex_logged_in');
    sessionStorage.removeItem('clypex_user');
    localStorage.removeItem('clypex_logged_in');
    localStorage.removeItem('clypex_user');
    if (isLocalPreview()) {
      navigateTo('login');
      return;
    }
    window.location.href = 'logout.php';
  };

  const userButton = document.getElementById('topbar-user-btn');
  const storeButton = document.getElementById('topbar-store-trigger');
  if (userButton) {
    userButton.addEventListener('click', function (event) {
      event.stopPropagation();
      window.sbUserMenu();
    });
  }
  if (storeButton) {
    storeButton.addEventListener('click', function (event) {
      event.stopPropagation();
      window.sbStoreMenu();
    });
  }

  document.querySelectorAll('[data-nav-href]').forEach(function (button) {
    button.addEventListener('click', function () {
      navigateTo(button.getAttribute('data-nav-href'));
    });
  });

  document.getElementById('sign-out-btn')?.addEventListener('click', function () {
    window.sbLogout();
  });
  document.getElementById('theme-menu-btn')?.addEventListener('click', function (event) {
    event.stopPropagation();
    window.sbThemeMenu();
  });
  document.querySelectorAll('[data-theme-option]').forEach(function (button) {
    button.addEventListener('click', function () {
      var theme = button.getAttribute('data-theme-option') || 'dark';
      applyUiTheme(theme);
      var label = document.getElementById('theme-current-label');
      if (label) label.textContent = theme === 'light' ? 'Light' : 'Dark';
      closeMenu(document.getElementById('theme-popup'));
      closeMenu(document.getElementById('profile-popup'));
    });
  });

  document.getElementById('view-store-btn')?.addEventListener('click', async function () {
    var previewWindow = window.open('', '_blank');
    var publishResult = storeApi && typeof storeApi.publishStore === 'function'
      ? await storeApi.publishStore()
      : null;
    if (publishResult && publishResult.success === false) {
      if (previewWindow && !previewWindow.closed) previewWindow.close();
      window.alert(publishResult.message || 'Publish failed.');
      return;
    }
    if (!publishResult && storeApi && typeof storeApi.flushPendingSaves === 'function') {
      await storeApi.flushPendingSaves();
    }
    var target = publishResult && publishResult.storefrontUrl
      ? publishResult.storefrontUrl
      : (storeApi && typeof storeApi.getQueryStorefrontUrl === 'function'
        ? storeApi.getQueryStorefrontUrl()
        : (storeApi && typeof storeApi.getStorefrontUrl === 'function'
          ? storeApi.getStorefrontUrl()
            : 'storefront.php'));
    var absoluteTarget = toAbsoluteUrl(target);
    if (previewWindow && !previewWindow.closed) {
      try {
        previewWindow.location.href = absoluteTarget;
        return;
      } catch (error) {}
    }
    var popup = window.open(absoluteTarget, '_blank', 'noopener');
    if (!popup) {
      window.location.href = absoluteTarget;
    }
  });

  function updateCreateStoreSubmitState() {
    var nameInput = document.getElementById('sidebar-store-name');
    var slugInput = document.getElementById('sidebar-store-url');
    var submitButton = document.getElementById('create-store-submit');
    if (!nameInput || !slugInput || !submitButton) return;
    submitButton.disabled = !nameInput.value.trim() || !slugInput.value.trim();
  }

  function setCreateStoreModal(open) {
    var modal = document.getElementById('create-store-modal');
    if (!modal) return;
    modal.style.display = open ? 'flex' : 'none';
    if (open) {
      var nameInput = document.getElementById('sidebar-store-name');
      var urlInput = document.getElementById('sidebar-store-url');
      var descriptionInput = document.getElementById('sidebar-store-description');
      if (nameInput) nameInput.value = '';
      if (urlInput) {
        urlInput.value = '';
        urlInput.dataset.edited = '';
      }
      if (descriptionInput) descriptionInput.value = '';
      updateCreateStoreSubmitState();
      window.setTimeout(function () {
        if (nameInput) nameInput.focus();
      }, 30);
    }
  }

  document.getElementById('create-store-btn')?.addEventListener('click', function () {
    closeMenu(document.getElementById('store-popup'));
    setCreateStoreModal(true);
  });

  document.getElementById('create-store-close')?.addEventListener('click', function () {
    setCreateStoreModal(false);
  });

  document.getElementById('create-store-cancel')?.addEventListener('click', function () {
    setCreateStoreModal(false);
  });

  document.getElementById('sidebar-store-name')?.addEventListener('input', function (event) {
    var name = event.target.value || '';
    var urlInput = document.getElementById('sidebar-store-url');
    if (urlInput && !urlInput.dataset.edited) {
      urlInput.value = storeApi && typeof storeApi.slugify === 'function'
        ? storeApi.slugify(name)
        : String(name).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    }
    updateCreateStoreSubmitState();
  });

  document.getElementById('sidebar-store-url')?.addEventListener('input', function (event) {
    var value = event.target.value || '';
    event.target.dataset.edited = value ? '1' : '';
    event.target.value = storeApi && typeof storeApi.slugify === 'function'
      ? storeApi.slugify(value)
      : String(value).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    updateCreateStoreSubmitState();
  });

  document.getElementById('create-store-submit')?.addEventListener('click', function () {
    var nameInput = document.getElementById('sidebar-store-name');
    var urlInput = document.getElementById('sidebar-store-url');
    var descriptionInput = document.getElementById('sidebar-store-description');
    if (!nameInput || !urlInput || !storeApi || typeof storeApi.createBuilderStore !== 'function') return;
    var name = nameInput.value.trim();
    var slug = urlInput.value.trim();
    if (!name || !slug) return;
    document.body.classList.add('store-switching');
    var overlay = document.getElementById('store-switch-overlay');
    if (overlay) overlay.style.display = 'flex';
    storeApi.createBuilderStore({
      name: name,
      slug: slug,
      description: descriptionInput ? descriptionInput.value.trim() : '',
      template: 'apex',
      source: 'template',
      status: 'draft'
    });
    setCreateStoreModal(false);
    window.setTimeout(function () {
      window.location.reload();
    }, 120);
  });

  document.getElementById('create-store-modal')?.addEventListener('click', function (event) {
    if (event.target && event.target.id === 'create-store-modal') {
      setCreateStoreModal(false);
    }
  });

  document.getElementById('delete-store-input')?.addEventListener('input', function () {
    updateDeleteStoreSubmitState();
  });

  document.getElementById('delete-store-close')?.addEventListener('click', function () {
    setDeleteStoreModal(false);
  });

  document.getElementById('delete-store-cancel')?.addEventListener('click', function () {
    setDeleteStoreModal(false);
  });

  document.getElementById('delete-store-submit')?.addEventListener('click', function () {
    if (!storeApi || typeof storeApi.deleteBuilderStore !== 'function' || !deleteStoreTargetId) return;
    document.body.classList.add('store-switching');
    var overlay = document.getElementById('store-switch-overlay');
    if (overlay) overlay.style.display = 'flex';
    storeApi.deleteBuilderStore(deleteStoreTargetId);
    setDeleteStoreModal(false);
    window.setTimeout(function () {
      window.location.reload();
    }, 120);
  });

  document.getElementById('delete-store-modal')?.addEventListener('click', function (event) {
    if (event.target && event.target.id === 'delete-store-modal') {
      setDeleteStoreModal(false);
    }
  });

  document.addEventListener('click', function (event) {
    const popup = document.getElementById('profile-popup');
    const storePopup = document.getElementById('store-popup');
    const themePopup = document.getElementById('theme-popup');
    const button = document.getElementById('topbar-user-btn');
    const storeTrigger = document.getElementById('topbar-store-trigger');
    const themeTrigger = document.getElementById('theme-menu-btn');
    if (popup && button && !popup.contains(event.target) && !button.contains(event.target)) {
      closeMenu(popup);
    }
    if (storePopup && storeTrigger && !storePopup.contains(event.target) && !storeTrigger.contains(event.target)) {
      closeMenu(storePopup);
    }
    if (themePopup && themeTrigger && !themePopup.contains(event.target) && !themeTrigger.contains(event.target)) {
      closeMenu(themePopup);
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      setCreateStoreModal(false);
      setDeleteStoreModal(false);
    }
  });

  const animatedTabGroups = [];

  function resolveContainers(target) {
    if (!target) return [];
    if (typeof target === 'string') return Array.from(document.querySelectorAll(target));
    if (Array.isArray(target)) return target.filter(Boolean);
    if (target instanceof Element) return [target];
    if (typeof NodeList !== 'undefined' && target instanceof NodeList) return Array.from(target);
    return [];
  }

  function ensureAnimatedTabs(container) {
    if (!container) return;
    container.classList.add('clypex-animated-tabs');
    var indicator = container.querySelector('.tab-slider-indicator');
    if (!indicator) {
      indicator = document.createElement('span');
      indicator.className = 'tab-slider-indicator';
      indicator.setAttribute('aria-hidden', 'true');
      container.appendChild(indicator);
    } else {
      container.appendChild(indicator);
    }

    var items = Array.from(container.children).filter(function (node) {
      return node !== indicator && node.nodeType === 1 && !node.classList.contains('tab-slider-indicator');
    });

    function update(activeNode) {
      var active = activeNode || items.find(function (node) {
        return node.classList.contains('active') || node.getAttribute('aria-current') === 'page';
      });

      if (!active) {
        indicator.style.opacity = '0';
        indicator.style.width = '0px';
        indicator.style.transform = 'translateX(0px)';
        return;
      }

      indicator.style.opacity = '1';
      indicator.style.width = active.offsetWidth + 'px';
      indicator.style.transform = 'translateX(' + active.offsetLeft + 'px)';
    }

    if (!container.__tabIndicatorBound) {
      items.forEach(function (item) {
        item.addEventListener('click', function () {
          items.forEach(function (node) {
            node.classList.remove('active');
            if (node.getAttribute('aria-current') === 'page') {
              node.removeAttribute('aria-current');
            }
          });
          item.classList.add('active');
          if (item.tagName !== 'BUTTON') {
            item.setAttribute('aria-current', 'page');
          }
          window.requestAnimationFrame(function () {
            update(item);
            if (typeof item.scrollIntoView === 'function') {
              item.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
            }
          });
        });
      });

      container.addEventListener('scroll', function () {
        update();
      }, { passive: true });

      container.__tabIndicatorBound = true;
    }

    container.__tabIndicatorUpdate = update;
    window.requestAnimationFrame(function () {
      update();
    });
  }

  window.clypexRefreshAnimatedTabs = function (target) {
    resolveContainers(target).forEach(function (container) {
      if (animatedTabGroups.indexOf(container) === -1) animatedTabGroups.push(container);
      ensureAnimatedTabs(container);
    });
  };

  window.initTabs = function (selector) {
    document.querySelectorAll(selector || '.ftab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        const group = this.closest('.filter-row, .filter-tabs, .settings-tabs');
        if (group) {
          group.querySelectorAll('.ftab, .settings-tab').forEach(function (item) {
            item.classList.remove('active');
          });
        }
        this.classList.add('active');
      });
    });
    document.querySelectorAll('.settings-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        const group = this.closest('.settings-tabs');
        if (group) {
          group.querySelectorAll('.settings-tab').forEach(function (item) {
            item.classList.remove('active');
          });
        }
        this.classList.add('active');
      });
    });
  };

  function initAnimatedTabs() {
    window.clypexRefreshAnimatedTabs('#global-top-tabs', '.topbar-tab');
    window.clypexRefreshAnimatedTabs('.orders-tabs', '.orders-tab');
    window.clypexRefreshAnimatedTabs('.ftabs', '.ftab');
    window.clypexRefreshAnimatedTabs('.settings-tabs', '.settings-tab');
    window.clypexRefreshAnimatedTabs('.account-tabs', '.account-tab');
    window.clypexRefreshAnimatedTabs('.editor-tabs', '.editor-tab');
    window.clypexRefreshAnimatedTabs('.categories-tabs', '.categories-tab');
    window.clypexRefreshAnimatedTabs('.dialog-tabs', '.dialog-tab');
    window.clypexRefreshAnimatedTabs('.customers-tabs', '.customers-tab');
    window.clypexRefreshAnimatedTabs('.reviews-tabs', '.reviews-tab');
  }

  window.addEventListener('resize', function () {
    animatedTabGroups.forEach(function (container) {
      if (container && typeof container.__tabIndicatorUpdate === 'function') {
        container.__tabIndicatorUpdate();
      }
    });
    const popup = document.getElementById('profile-popup');
    const button = document.getElementById('topbar-user-btn');
    const storePopup = document.getElementById('store-popup');
    const storeTrigger = document.getElementById('topbar-store-trigger');
    const themePopup = document.getElementById('theme-popup');
    const themeTrigger = document.getElementById('theme-menu-btn');
    if (popup && button && popup.style.display === 'block') {
      openFloatingMenu(popup, button);
    }
    if (storePopup && storeTrigger && storePopup.style.display === 'block') {
      openFloatingMenu(storePopup, storeTrigger);
    }
    if (themePopup && themeTrigger && themePopup.style.display === 'block') {
      openFloatingMenu(themePopup, themeTrigger);
    }
  });

  window.requestAnimationFrame(initAnimatedTabs);
  renderStorePopupList();

  window.addEventListener('clypex:settings-updated', function (event) {
    if (event && event.detail) refreshBranding(event.detail);
  });
  window.addEventListener('clypex:active-store-changed', function (event) {
    if (event && event.detail && event.detail.settings) refreshBranding(event.detail.settings);
  });

  document.body.insertAdjacentHTML('beforeend', '<div id="store-switch-overlay" class="store-switch-overlay" style="display:none"><div class="store-switch-spinner"></div><div class="store-switch-title">Switching Stores</div><div class="store-switch-copy">Loading your store data...</div></div>');
})();
