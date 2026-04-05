(function () {
  const STORAGE_API_URL = 'api/storage.php';
  const PUBLISH_API_URL = 'api/publish.php';
  const PRODUCTS_API_URL = 'api/products.php';
  const CATEGORIES_API_URL = 'api/categories.php';
  const STOREFRONT_BASE_DOMAIN = 'myclypex.store';
  const KEYS = {
    user: 'clypex_user',
    settings: 'clypex_store_settings_v1',
    activeStore: 'clypex_active_store_v1',
    builderStores: 'clypex_builder_stores_v1',
    builderProjects: 'clypex_builder_projects_v1',
    products: 'clypex_products_v1',
    coupons: 'clypex_coupons_v1',
    categories: 'clypex_categories_v1',
    customers: 'clypex_customers_v1',
    reviews: 'clypex_reviews_v1',
    dialogs: 'clypex_discount_dialogs_v1',
    affiliateProgram: 'clypex_affiliate_program_v1',
    apiKeys: 'clypex_api_keys_v1',
    oauthApps: 'clypex_oauth_apps_v1',
    accountSettings: 'clypex_account_settings_v1',
    discordBot: 'clypex_discord_bot_v1',
    teams: 'clypex_teams_v1'
  };

  const SECTION_DEFS = {
    settings: { key: KEYS.settings, event: 'clypex:settings-updated', fallback: {}, normalize: normalizeSettings },
    builderStores: { key: KEYS.builderStores, event: 'clypex:builder-stores-updated', fallback: [], normalize: normalizeBuilderStores },
    builderProjects: { key: KEYS.builderProjects, event: 'clypex:builder-projects-updated', fallback: {}, normalize: normalizeBuilderProjects },
    coupons: { key: KEYS.coupons, event: 'clypex:coupons-updated', fallback: [], normalize: normalizeCoupons },
    customers: { key: KEYS.customers, event: 'clypex:customers-updated', fallback: [], normalize: normalizeCustomers },
    reviews: { key: KEYS.reviews, event: 'clypex:reviews-updated', fallback: [], normalize: normalizeReviews },
    dialogs: { key: KEYS.dialogs, event: 'clypex:dialogs-updated', fallback: [], normalize: normalizeDialogs },
    affiliateProgram: { key: KEYS.affiliateProgram, event: 'clypex:affiliate-program-updated', fallback: {}, normalize: normalizeAffiliateProgram },
    apiKeys: { key: KEYS.apiKeys, event: 'clypex:api-keys-updated', fallback: [], normalize: normalizeApiKeys },
    oauthApps: { key: KEYS.oauthApps, event: 'clypex:oauth-apps-updated', fallback: [], normalize: normalizeOauthApps },
    accountSettings: { key: KEYS.accountSettings, event: 'clypex:account-settings-updated', fallback: {}, normalize: normalizeAccountSettings },
    discordBot: { key: KEYS.discordBot, event: 'clypex:discord-bot-updated', fallback: {}, normalize: normalizeDiscordBot },
    teams: { key: KEYS.teams, event: 'clypex:teams-updated', fallback: [], normalize: normalizeTeams }
  };
  const STORE_SCOPED_SECTIONS = new Set([
    'coupons',
    'customers',
    'reviews',
    'dialogs',
    'affiliateProgram',
    'apiKeys',
    'oauthApps',
    'discordBot',
    'teams'
  ]);

  const KEY_TO_SECTION = Object.keys(SECTION_DEFS).reduce((map, section) => {
    map[SECTION_DEFS[section].key] = section;
    return map;
  }, {});

  let saveQueue = Promise.resolve();
  let pendingSectionPayloads = {};

  function getScopedRequestStoreId() {
    return String(
      readRaw(KEYS.activeStore) ||
      ''
    ).trim();
  }

  function readRaw(key) {
    try {
      if (key === 'clypex_logged_in' || key === KEYS.user) {
        return sessionStorage.getItem(key) ?? localStorage.getItem(key);
      }
      return localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function writeRaw(key, value) {
    try {
      if (key === 'clypex_logged_in' || key === KEYS.user) {
        sessionStorage.setItem(key, value);
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, value);
      }
    } catch (error) {
      return value;
    }
    return value;
  }

  function readJSON(key, fallback) {
    const section = KEY_TO_SECTION[key];
    if (section) {
      return getSection(section);
    }

    try {
      const raw = readRaw(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (error) {
      return fallback;
    }
  }

  function parseRawJSON(raw, fallback) {
    try {
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (error) {
      return fallback;
    }
  }

  function isSectionStoreScoped(section) {
    return STORE_SCOPED_SECTIONS.has(String(section || ''));
  }

  function getSectionTimestamp(section, value) {
    if (!value) return 0;

    if (section === 'settings') {
      const activeStoreId = String(value.activeStoreId || '').trim();
      const scopedEntry = activeStoreId && value.stores && typeof value.stores === 'object'
        ? value.stores[activeStoreId]
        : null;
      return Number(
        scopedEntry && scopedEntry.updatedAt ||
        value.updatedAt ||
        0
      ) || 0;
    }

    if (section === 'builderStores') {
      return (Array.isArray(value) ? value : []).reduce(function (max, item) {
        return Math.max(max, Number(item && item.updatedAt || item && item.createdAt || 0) || 0);
      }, 0);
    }

    if (Array.isArray(value)) {
      return value.reduce(function (max, item) {
        return Math.max(max, Number(item && item.updatedAt || item && item.createdAt || 0) || 0);
      }, 0);
    }

    return Number(value.updatedAt || value.createdAt || 0) || 0;
  }

  function writeJSON(key, value) {
    const section = KEY_TO_SECTION[key];
    if (section) {
      return saveSection(section, value);
    }

    writeRaw(key, JSON.stringify(value));
    return value;
  }

  function deepEqual(a, b) {
    return JSON.stringify(a) === JSON.stringify(b);
  }

  function userScope() {
    const user = readJSON(KEYS.user, {});
    const activeStoreId = String(readRaw(KEYS.activeStore) || '').trim();
    const parts = [
      user.id,
      user.user_id,
      activeStoreId || user.store_id,
      user.email
    ].filter(Boolean);

    const raw = parts.length ? parts.join('_') : 'guest';
    return String(raw).toLowerCase().replace(/[^a-z0-9_-]+/g, '_') || 'guest';
  }

  function legacyUserScopes() {
    const user = readJSON(KEYS.user, {});
    const activeStoreId = String(readRaw(KEYS.activeStore) || '').trim();
    const candidates = [];
    const legacyParts = [
      user.id,
      user.user_id,
      user.email,
      user.store_url,
      user.store_id
    ].filter(Boolean);

    if (legacyParts.length) {
      candidates.push(String(legacyParts.join('_')).toLowerCase().replace(/[^a-z0-9_-]+/g, '_') || 'guest');
    }

    const semiLegacyParts = [
      user.id,
      user.user_id,
      activeStoreId || user.store_id,
      user.store_url,
      user.email
    ].filter(Boolean);

    if (semiLegacyParts.length) {
      candidates.push(String(semiLegacyParts.join('_')).toLowerCase().replace(/[^a-z0-9_-]+/g, '_') || 'guest');
    }

    return candidates.filter(function (scope, index, list) {
      return scope && list.indexOf(scope) === index && scope !== userScope();
    });
  }

  function scopedKey(baseKey) {
    const scope = userScope();
    return scope === 'guest' ? baseKey : baseKey + '__' + scope;
  }

  function readScopedJSON(key, fallback) {
    const scoped = scopedKey(key);
    const scopedRaw = readRaw(scoped);
    let raw = scopedRaw;

    if (raw == null) {
      const legacyScopes = legacyUserScopes();
      for (let index = 0; index < legacyScopes.length; index += 1) {
        const legacyScopedKey = key + '__' + legacyScopes[index];
        const legacyScopedRaw = readRaw(legacyScopedKey);
        if (legacyScopedRaw != null) {
          raw = legacyScopedRaw;
          writeRaw(scoped, legacyScopedRaw);
          break;
        }
      }
    }

    if (raw == null) {
      const legacyRaw = scoped !== key ? readRaw(key) : null;
      raw = legacyRaw;
      if (legacyRaw != null && scoped !== key) {
        writeRaw(scoped, legacyRaw);
      }
    }

    try {
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (error) {
      return fallback;
    }
  }

  function writeScopedJSON(key, value) {
    writeRaw(scopedKey(key), JSON.stringify(value));
    return value;
  }

  function getSection(section) {
    const def = SECTION_DEFS[section];
    if (!def) return null;
    if (isSectionStoreScoped(section)) {
      return def.normalize(readScopedJSON(def.key, clone(def.fallback)));
    }

    const globalFallback = clone(def.fallback);
    const globalValue = parseRawJSON(readRaw(def.key), globalFallback);
    const scopedValue = readScopedJSON(def.key, globalFallback);

    const hasGlobalValue = !deepEqual(globalValue, globalFallback);
    const hasScopedValue = !deepEqual(scopedValue, globalFallback);

    if (hasGlobalValue && hasScopedValue) {
      const globalTimestamp = getSectionTimestamp(section, globalValue);
      const scopedTimestamp = getSectionTimestamp(section, scopedValue);
      if (scopedTimestamp > globalTimestamp) {
        writeRaw(def.key, JSON.stringify(scopedValue));
        return def.normalize(scopedValue);
      }
      return def.normalize(globalValue);
    }

    if (hasGlobalValue) {
      return def.normalize(globalValue);
    }

    if (hasScopedValue) {
      writeRaw(def.key, JSON.stringify(scopedValue));
      return def.normalize(scopedValue);
    }

    return def.normalize(globalFallback);
  }

  function setSectionCache(section, value, options) {
    const def = SECTION_DEFS[section];
    if (!def) return value;

    const normalized = def.normalize(value);
    const previous = getSection(section);
    if (isSectionStoreScoped(section)) {
      writeScopedJSON(def.key, normalized);
    } else {
      writeRaw(def.key, JSON.stringify(normalized));
    }

    if (!options || options.emit !== false) {
      if (!deepEqual(previous, normalized)) {
        window.dispatchEvent(new CustomEvent(def.event, { detail: normalized }));
      }
    }

    return normalized;
  }

  function hasUsefulSectionValue(section, value) {
    const def = SECTION_DEFS[section];
    if (!def) return false;
    return !deepEqual(def.normalize(value), def.normalize(clone(def.fallback)));
  }

  function queueSectionSave(section, value) {
    if (!isAuthenticated()) return Promise.resolve(value);
    const storeId = isSectionStoreScoped(section) ? getScopedRequestStoreId() : '';
    pendingSectionPayloads[section] = {
      section: section,
      value: value,
      storeId: storeId
    };
    saveQueue = saveQueue
      .then(() => fetch(STORAGE_API_URL, {
        method: 'POST',
        credentials: 'same-origin',
        keepalive: true,
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ section, value, storeId })
      }))
      .then(function (response) {
        if (!response || !response.ok) {
          throw new Error('Storage request failed');
        }
        delete pendingSectionPayloads[section];
        return response;
      })
      .catch(() => null);
    return saveQueue.then(() => value);
  }

  function flushSectionPayloadsWithBeacon() {
    if (typeof navigator === 'undefined' || typeof navigator.sendBeacon !== 'function') {
      return false;
    }

    const entries = Object.keys(pendingSectionPayloads).reduce(function (result, key) {
        if (!Object.prototype.hasOwnProperty.call(pendingSectionPayloads, key)) {
          return result;
        }
      result.push(pendingSectionPayloads[key]);
        return result;
    }, []);

    if (!entries.length) {
      return false;
    }

    try {
      const payload = new Blob([JSON.stringify({ entries: entries })], {
        type: 'application/json'
      });
      const sent = navigator.sendBeacon(STORAGE_API_URL, payload);
      if (sent) {
        pendingSectionPayloads = {};
      }
      return sent;
    } catch (error) {
      return false;
    }
  }

  async function requestCatalogItems(url, method, body) {
    var targetUrl = url;
    if ((method || 'GET').toUpperCase() === 'GET') {
      var storeId = getScopedRequestStoreId();
      if (storeId) {
        targetUrl += (targetUrl.indexOf('?') === -1 ? '?' : '&') + 'storeId=' + encodeURIComponent(storeId);
      }
    }

    const response = await fetch(targetUrl, {
      method: method || 'GET',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: body ? JSON.stringify(Object.assign({}, body, {
        storeId: body && body.storeId ? body.storeId : getScopedRequestStoreId()
      })) : undefined
    });

    const payload = await response.json().catch(function () {
      return {};
    });

    if (!response.ok || payload.success === false) {
      throw new Error(payload.message || 'Catalog request failed');
    }

    return payload;
  }

  async function hydrateCatalogCaches() {
    if (!isAuthenticated()) return;

    try {
      const productsPayload = await requestCatalogItems(PRODUCTS_API_URL, 'GET');
      const products = Array.isArray(productsPayload.items) ? productsPayload.items : [];
      writeScopedJSON(KEYS.products, products);
      window.dispatchEvent(new CustomEvent('clypex:products-updated', {
        detail: products
      }));
    } catch (error) {}

    try {
      const categoriesPayload = await requestCatalogItems(CATEGORIES_API_URL, 'GET');
      const categories = Array.isArray(categoriesPayload.items) ? categoriesPayload.items : [];
      writeScopedJSON(KEYS.categories, categories);
      window.dispatchEvent(new CustomEvent('clypex:categories-updated', {
        detail: categories
      }));
    } catch (error) {}
  }

  function saveSection(section, value) {
    const normalized = setSectionCache(section, value);
    queueSectionSave(section, normalized);
    return normalized;
  }

  function flushPendingSaves() {
    return Promise.resolve(saveQueue).catch(function () {
      return null;
    });
  }

  function pageNeedsCatalogHydration() {
    if (typeof window === 'undefined') return false;
    var path = String(window.location.pathname || '').toLowerCase();
    return /\/(products|categories|builder|coupons)(?:\.html)?\/?$/.test(path)
      || /storefront\.php$/.test(path)
      || /builder-template-aurex-preview\.php$/.test(path);
  }

  async function publishStore(storeId) {
    if (!isAuthenticated()) {
      return {
        success: false,
        message: 'You are not signed in.'
      };
    }

    const targetStoreId = String(
      storeId ||
      getActiveStoreId() ||
      ''
    ).trim();

    if (!targetStoreId) {
      return {
        success: false,
        message: 'Missing active store ID.'
      };
    }

    await flushPendingSaves();

    const settings = getSettings();
    const builderStores = getBuilderStores();
    const builderProjects = getBuilderProjects();
    const products = getProducts();
    const categories = getCategories();
    const coupons = getCoupons();
    const reviews = getReviews();
    const dialogs = getDialogs();
    const affiliateProgram = getAffiliateProgram();

    const response = await fetch(PUBLISH_API_URL, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storeId: targetStoreId,
        settings,
        builderStores,
        builderProjects,
        products,
        categories,
        coupons,
        reviews,
        dialogs,
        affiliateProgram
      })
    }).catch(function () {
      return {
        ok: false,
        json: function () {
          return Promise.resolve({
            success: false,
            message: 'Publish request failed.'
          });
        }
      };
    });

    if (!response || !response.ok) {
      const errorPayload = response && typeof response.json === 'function'
        ? await response.json().catch(function () { return null; })
        : null;
      return errorPayload || {
        success: false,
        message: 'Publish request failed.'
      };
    }

    const payload = await response.json().catch(function () {
      return null;
    });

    if (!payload || payload.success !== true) {
      return payload || {
        success: false,
        message: 'Publish request failed.'
      };
    }

    const nextStore = payload.store && typeof payload.store === 'object'
      ? payload.store
      : null;

    if (nextStore) {
      const updatedStores = getBuilderStores().map(function (store) {
        return store.id === targetStoreId
          ? {
              ...store,
              name: nextStore.name || store.name,
              slug: nextStore.slug || store.slug,
              status: 'published',
              updatedAt: Date.now()
            }
          : store;
      });
      saveBuilderStores(updatedStores);
      saveSettings({
        activeStoreId: targetStoreId,
        storeName: nextStore.name || (getStoreSettings(targetStoreId).storeName || ''),
        storeUrl: nextStore.slug || (getStoreSettings(targetStoreId).storeUrl || ''),
        storeId: nextStore.id || targetStoreId
      });
    }

    await flushPendingSaves();
    return payload;
  }

  function isAuthenticated() {
    return readRaw('clypex_logged_in') === '1';
  }

  async function hydrateRemoteSections() {
    if (!isAuthenticated()) {
      applyTheme(getSettings());
      return;
    }

    try {
      const storeId = getScopedRequestStoreId();
      const requestUrl = storeId
        ? (STORAGE_API_URL + '?storeId=' + encodeURIComponent(storeId))
        : STORAGE_API_URL;
      const response = await fetch(requestUrl, {
        credentials: 'same-origin',
        headers: { 'Accept': 'application/json' }
      });

      if (!response.ok) {
        applyTheme(getSettings());
        return;
      }

      const payload = await response.json();
      const sections = payload && payload.sections && typeof payload.sections === 'object'
        ? payload.sections
        : {};

      Object.keys(SECTION_DEFS).forEach(section => {
        if (Object.prototype.hasOwnProperty.call(sections, section)) {
          setSectionCache(section, sections[section], { emit: true });
        } else {
          const localValue = getSection(section);
          if (hasUsefulSectionValue(section, localValue)) {
            queueSectionSave(section, localValue);
          }
        }
      });
    } catch (error) {
    }

    if (pageNeedsCatalogHydration()) {
      await hydrateCatalogCaches();
    }

    applyTheme(getSettings());
  }

  function slugify(value) {
    return String(value || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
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
    const normalized = String(hex || '').trim().replace('#', '');
    const expanded = normalized.length === 3
      ? normalized.split('').map(part => part + part).join('')
      : normalized;

    if (!/^[0-9a-fA-F]{6}$/.test(expanded)) return [59, 130, 246];

    return [
      parseInt(expanded.slice(0, 2), 16),
      parseInt(expanded.slice(2, 4), 16),
      parseInt(expanded.slice(4, 6), 16)
    ];
  }

  function rgbToHex(rgb) {
    return '#' + rgb.map(part => {
      const safe = Math.max(0, Math.min(255, Math.round(part)));
      return safe.toString(16).padStart(2, '0');
    }).join('');
  }

  function shade(hex, factor) {
    return rgbToHex(hexToRgb(hex).map(part => part * factor));
  }

  function createStoreId() {
    const template = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx';
    return template.replace(/[xy]/g, char => {
      const rand = Math.random() * 16 | 0;
      const value = char === 'x' ? rand : (rand & 0x3 | 0x8);
      return value.toString(16);
    });
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function normalizeStoreSettingsEntry(raw, user, fallbackStore) {
    const source = raw && typeof raw === 'object' ? raw : {};
    const name = String(
      source.storeName ||
      (fallbackStore && fallbackStore.name) ||
      user.store_name ||
      'My Store'
    ).trim() || 'My Store';
    const fallbackSlug = slugify(name) || 'mystore';
    const storeUrl = slugify(
      source.storeUrl ||
      (fallbackStore && fallbackStore.slug) ||
      user.store_url ||
      fallbackSlug
    ) || fallbackSlug;
    const storeId = String(
      source.storeId ||
      (fallbackStore && fallbackStore.id) ||
      user.store_id ||
      ''
    ).trim() || createStoreId();
    const maintenanceMessage = String(
      source.maintenanceMessage ||
      "We're currently performing scheduled maintenance.\nPlease check back soon!"
    ).trim();

    return {
      storeName: name,
      storeUrl,
      storeId,
      description: String(source.description || '').trim(),
      currency: String(source.currency || 'USD').toUpperCase(),
      supportEmail: String(source.supportEmail || user.email || '').trim(),
      termsUrl: String(source.termsUrl || '').trim(),
      privacyUrl: String(source.privacyUrl || '').trim(),
      refundUrl: String(source.refundUrl || '').trim(),
      logoDataUrl: String(source.logoDataUrl || '').trim(),
      bannerDataUrl: String(source.bannerDataUrl || '').trim(),
      accentColor: /^#[0-9a-fA-F]{6}$/.test(String(source.accentColor || '').trim())
        ? String(source.accentColor).trim()
        : '#3B82F6',
      prependProductNameToReceipt: Boolean(source.prependProductNameToReceipt),
      automaticReviews: Boolean(source.automaticReviews),
      supportTicketsEnabled: Object.prototype.hasOwnProperty.call(source, 'supportTicketsEnabled')
        ? Boolean(source.supportTicketsEnabled)
        : true,
      maintenanceMode: Boolean(source.maintenanceMode),
      maintenanceMessage,
      updatedAt: Number(source.updatedAt || Date.now())
    };
  }

  function normalizeSettings(raw) {
    const user = readJSON(KEYS.user, {});
    const builderStores = normalizeBuilderStores(readScopedJSON(KEYS.builderStores, []));
    const fallbackStore = builderStores[0] || null;
    const source = raw && typeof raw === 'object' ? raw : {};
    const requestedActiveStoreId = String(
      readRaw(KEYS.activeStore) ||
      source.activeStoreId ||
      (fallbackStore && fallbackStore.id) ||
      ''
    ).trim();
    const activeStore = builderStores.find(store => store.id === requestedActiveStoreId) || fallbackStore;
    const activeStoreId = activeStore ? activeStore.id : '';
    const storesSource = source.stores && typeof source.stores === 'object' ? source.stores : {};
    const stores = {};

    Object.keys(storesSource).forEach(storeId => {
      const nextStore = builderStores.find(item => item.id === storeId) || null;
      stores[String(storeId)] = normalizeStoreSettingsEntry(storesSource[storeId], user, nextStore);
    });

    if (activeStoreId && !stores[activeStoreId]) {
      stores[activeStoreId] = normalizeStoreSettingsEntry({
        ...source,
        logoDataUrl: source.logoDataUrl || user.store_logo || ''
      }, user, activeStore);
    }

    const entry = activeStoreId
      ? stores[activeStoreId]
      : normalizeStoreSettingsEntry({
          ...source,
          logoDataUrl: source.logoDataUrl || user.store_logo || ''
        }, user, activeStore);

    return {
      activeStoreId,
      stores,
      ...entry
    };
  }

  function applyTheme(settings) {
    const next = normalizeSettings(settings || getSettings());
    const root = document.documentElement;
    const rgb = hexToRgb(next.accentColor);
    root.style.setProperty('--accent-color', next.accentColor);
    root.style.setProperty('--accent-color-rgb', rgb.join(', '));
    root.style.setProperty('--accent-hover', shade(next.accentColor, 0.88));
    root.style.setProperty('--accent-soft', 'rgba(' + rgb.join(', ') + ', 0.16)');
    root.style.setProperty('--accent-softer', 'rgba(' + rgb.join(', ') + ', 0.10)');
    root.style.setProperty('--accent-border', 'rgba(' + rgb.join(', ') + ', 0.28)');
    return next;
  }

  function getSettings() {
    return getSection('settings');
  }

  function persistActiveStoreId(storeId) {
    if (storeId) writeRaw(KEYS.activeStore, String(storeId));
  }

  function syncUserFromSettings(normalized) {
    const user = readJSON(KEYS.user, {});
    writeJSON(KEYS.user, {
      ...user,
      store_name: normalized.storeName,
      store_url: normalized.storeUrl,
      store_id: normalized.storeId,
      store_logo: normalized.logoDataUrl || ''
    });
  }

  function saveSettings(nextSettings) {
    const current = getSettings();
    const activeStoreId = String(
      nextSettings && nextSettings.activeStoreId ||
      current.activeStoreId ||
      (getBuilderStores()[0] && getBuilderStores()[0].id) ||
      ''
    ).trim();
    const currentStores = current.stores && typeof current.stores === 'object' ? current.stores : {};
    const entry = normalizeStoreSettingsEntry({
      ...(currentStores[activeStoreId] || current),
      ...nextSettings,
      updatedAt: Date.now()
    }, readJSON(KEYS.user, {}), getBuilderStores().find(store => store.id === activeStoreId) || null);
    const normalized = saveSection('settings', {
      activeStoreId,
      stores: {
        ...currentStores,
        [activeStoreId]: entry
      }
    });
    persistActiveStoreId(normalized.activeStoreId);
    syncUserFromSettings(normalized);
    applyTheme(normalized);
    if (activeStoreId) {
      const nextStores = getBuilderStores().map(store => store.id === activeStoreId
        ? {
            ...store,
            name: entry.storeName,
            slug: entry.storeUrl,
            updatedAt: Date.now()
          }
        : store
      );
      saveBuilderStores(nextStores);
    }
    return normalized;
  }

  function getProducts() {
    const items = readScopedJSON(KEYS.products, []);
    return Array.isArray(items) ? items : [];
  }

  function saveProducts(items) {
    return saveSection('products', Array.isArray(items) ? items : []);
  }

  function getCoupons() {
    return getSection('coupons');
  }

  function saveCoupons(coupons) {
    return saveSection('coupons', coupons);
  }

  function getCategories() {
    const items = readScopedJSON(KEYS.categories, []);
    return Array.isArray(items) ? items : [];
  }

  function normalizeCustomer(customer, index) {
    const createdAt = Number(customer && customer.createdAt || Date.now());
    const email = String(customer && customer.email || '').trim().toLowerCase();
    const name = String(customer && customer.name || '').trim() || (email ? email.split('@')[0] : 'Customer ' + (index + 1));
    const orderCount = Math.max(0, Number(customer && customer.orderCount || 0));
    const totalSpent = Math.max(0, Number(customer && customer.totalSpent || 0));
    const tier = String(customer && customer.tier || (
      totalSpent >= 500 ? 'vip' :
      orderCount >= 3 ? 'regular' :
      createdAt > Date.now() - 1000 * 60 * 60 * 24 * 14 ? 'new' :
      'active'
    ));
    const affiliate = customer && customer.affiliate && typeof customer.affiliate === 'object' ? customer.affiliate : {};

    return {
      id: customer && customer.id || ('cust_' + createdAt + '_' + index),
      email,
      name,
      country: String(customer && customer.country || 'United States'),
      status: String(customer && customer.status || 'active'),
      tier,
      orderCount,
      totalSpent,
      createdAt,
      joinedAt: Number(customer && customer.joinedAt || createdAt),
      lastSeenAt: Number(customer && customer.lastSeenAt || createdAt),
      notes: String(customer && customer.notes || '').trim(),
      isAffiliate: Boolean(customer && customer.isAffiliate),
      affiliate: {
        code: String(affiliate.code || '').trim(),
        status: String(affiliate.status || 'pending'),
        commissionRate: Math.max(1, Number(affiliate.commissionRate || 20)),
        clicks: Math.max(0, Number(affiliate.clicks || 0)),
        conversions: Math.max(0, Number(affiliate.conversions || 0)),
        earnings: Math.max(0, Number(affiliate.earnings || 0)),
        referredCustomers: Math.max(0, Number(affiliate.referredCustomers || 0)),
        since: Number(affiliate.since || createdAt)
      }
    };
  }

  function normalizeCustomers(items) {
    return (Array.isArray(items) ? items : []).map(normalizeCustomer);
  }

  function getCustomers() {
    return getSection('customers');
  }

  function saveCustomers(customers) {
    return saveSection('customers', customers);
  }

  function createCustomer(payload) {
    const customers = getCustomers();
    const email = String(payload && payload.email || '').trim().toLowerCase();
    if (!email) throw new Error('Email is required');
    const existing = customers.find(customer => customer.email === email);
    if (existing) return existing;

    const next = normalizeCustomer({
      ...payload,
      id: 'cust_' + Date.now(),
      createdAt: Date.now(),
      lastSeenAt: Date.now()
    }, customers.length);

    customers.unshift(next);
    saveCustomers(customers);
    return next;
  }

  function updateCustomer(id, updates) {
    const customers = getCustomers().map(customer => (
      customer.id === id ? normalizeCustomer({ ...customer, ...updates }, 0) : customer
    ));
    saveCustomers(customers);
    return customers.find(customer => customer.id === id) || null;
  }

  function normalizeReview(review, index) {
    const createdAt = Number(review && review.createdAt || Date.now());
    return {
      id: review && review.id || ('review_' + createdAt + '_' + index),
      customerId: String(review && review.customerId || ''),
      customerName: String(review && review.customerName || 'Anonymous'),
      productId: String(review && review.productId || ''),
      productName: String(review && review.productName || 'Unknown product'),
      rating: Math.max(1, Math.min(5, Number(review && review.rating || 5))),
      title: String(review && review.title || '').trim(),
      body: String(review && review.body || '').trim(),
      replied: Boolean(review && review.replied),
      replyText: String(review && review.replyText || '').trim(),
      flagged: Boolean(review && review.flagged),
      createdAt
    };
  }

  function normalizeReviews(items) {
    return (Array.isArray(items) ? items : []).map(normalizeReview);
  }

  function getReviews() {
    return getSection('reviews');
  }

  function saveReviews(reviews) {
    return saveSection('reviews', reviews);
  }

  function normalizeDialog(dialog, index) {
    return {
      id: dialog && dialog.id || ('dialog_' + Date.now() + '_' + index),
      title: String(dialog && dialog.title || '').trim(),
      message: String(dialog && dialog.message || '').trim(),
      buttonText: String(dialog && dialog.buttonText || 'Get Code').trim() || 'Get Code',
      couponId: String(dialog && dialog.couponId || ''),
      trigger: String(dialog && dialog.trigger || 'page_load'),
      delay: Math.max(0, Number(dialog && dialog.delay || 0)),
      showOncePerSession: Boolean(dialog && dialog.showOncePerSession),
      showOnceEver: Boolean(dialog && dialog.showOnceEver),
      enabled: dialog && Object.prototype.hasOwnProperty.call(dialog, 'enabled') ? Boolean(dialog.enabled) : true,
      createdAt: Number(dialog && dialog.createdAt || Date.now())
    };
  }

  function normalizeDialogs(items) {
    return (Array.isArray(items) ? items : []).map(normalizeDialog);
  }

  function getDialogs() {
    return getSection('dialogs');
  }

  function saveDialogs(dialogs) {
    return saveSection('dialogs', dialogs);
  }

  function normalizeAffiliateProgram(program) {
    const raw = program && typeof program === 'object' ? program : {};
    return {
      enabled: Boolean(raw.enabled),
      commissionRate: Math.max(1, Number(raw.commissionRate || 20)),
      cookieDays: Math.max(7, Number(raw.cookieDays || 30))
    };
  }

  function getAffiliateProgram() {
    return getSection('affiliateProgram');
  }

  function saveAffiliateProgram(program) {
    return saveSection('affiliateProgram', {
      ...getAffiliateProgram(),
      ...program
    });
  }

  function normalizeBuilderStore(store, index) {
    const createdAt = Number(store && store.createdAt || Date.now());
    const name = String(store && store.name || '').trim() || ('Store ' + (index + 1));
    const template = String(store && store.template || 'blank');
    return {
      id: String(store && store.id || ('builder_store_' + createdAt + '_' + index)),
      name,
      slug: slugify(store && store.slug || name) || ('store-' + (index + 1)),
      template,
      source: String(store && store.source || (template === 'blank' ? 'scratch' : 'template')),
      status: String(store && store.status || 'draft'),
      logoDataUrl: String(store && store.logoDataUrl || '').trim(),
      bannerDataUrl: String(store && store.bannerDataUrl || '').trim(),
      createdAt,
      updatedAt: Number(store && store.updatedAt || createdAt)
    };
  }

  function normalizeBuilderStores(items) {
    const byId = new Map();
    const bySlug = new Map();

    (Array.isArray(items) ? items : []).forEach(function (item, index) {
      const normalized = normalizeBuilderStore(item, index);
      if (!normalized.id) return;

      const existingById = byId.get(normalized.id);
      if (!existingById || Number(normalized.updatedAt || 0) >= Number(existingById.updatedAt || 0)) {
        byId.set(normalized.id, normalized);
      }
    });

    Array.from(byId.values()).forEach(function (store) {
      const slugKey = String(store.slug || '').trim().toLowerCase();
      if (!slugKey) {
        bySlug.set('id:' + store.id, store);
        return;
      }

      const existing = bySlug.get(slugKey);
      if (!existing || Number(store.updatedAt || 0) >= Number(existing.updatedAt || 0)) {
        bySlug.set(slugKey, store);
      }
    });

    return Array.from(bySlug.values()).sort(function (a, b) {
      return Number(b.updatedAt || 0) - Number(a.updatedAt || 0);
    });
  }

  function getBuilderStores() {
    return getSection('builderStores');
  }

  function saveBuilderStores(stores) {
    return saveSection('builderStores', stores);
  }

  function createBuilderStore(payload) {
    const stores = getBuilderStores();
    const next = normalizeBuilderStore({
      ...payload,
      id: createStoreId(),
      createdAt: Date.now(),
      updatedAt: Date.now()
    }, stores.length);
    stores.unshift(next);
    saveBuilderStores(stores);
    persistActiveStoreId(next.id);
    saveSettings({
      activeStoreId: next.id,
      storeName: next.name,
      storeUrl: next.slug,
      storeId: next.id,
      description: String(payload && payload.description || '').trim(),
      logoDataUrl: String(payload && payload.logoDataUrl || '').trim()
    });
    return next;
  }

  function deleteBuilderStore(storeId) {
    const targetStoreId = String(storeId || '').trim();
    if (!targetStoreId) return getBuilderStores();

    const nextStores = getBuilderStores().filter(store => store.id !== targetStoreId);
    saveBuilderStores(nextStores);

    const projects = getBuilderProjects();
    if (projects && Object.prototype.hasOwnProperty.call(projects, targetStoreId)) {
      delete projects[targetStoreId];
      saveBuilderProjects(projects);
    }

    const settings = getSettings();
    const nextScopedStores = settings.stores && typeof settings.stores === 'object'
      ? { ...settings.stores }
      : {};
    if (Object.prototype.hasOwnProperty.call(nextScopedStores, targetStoreId)) {
      delete nextScopedStores[targetStoreId];
    }

    const nextActiveStoreId = settings.activeStoreId === targetStoreId
      ? (nextStores[0] && nextStores[0].id) || ''
      : settings.activeStoreId;

    const normalized = saveSection('settings', {
      activeStoreId: nextActiveStoreId,
      stores: nextScopedStores
    });

    if (nextActiveStoreId) {
      persistActiveStoreId(nextActiveStoreId);
      syncUserFromSettings(normalized);
      applyTheme(normalized);
    } else {
      writeRaw(KEYS.activeStore, '');
    }

    window.dispatchEvent(new CustomEvent('clypex:builder-stores-updated', {
      detail: nextStores
    }));

    return nextStores;
  }

  function getActiveStoreId() {
    const stores = getBuilderStores();
    const requested = String(readRaw(KEYS.activeStore) || '').trim();
    if (requested && stores.some(store => store.id === requested)) return requested;
    return stores[0] ? stores[0].id : '';
  }

  function getActiveStore() {
    const storeId = getActiveStoreId();
    return getBuilderStores().find(store => store.id === storeId) || null;
  }

  function getStoreSettings(storeId) {
    const settings = getSettings();
    const targetStoreId = String(storeId || settings.activeStoreId || getActiveStoreId() || '').trim();
    if (!targetStoreId) return settings;
    const scoped = settings.stores && settings.stores[targetStoreId];
    return normalizeStoreSettingsEntry(scoped || settings, readJSON(KEYS.user, {}), getBuilderStores().find(store => store.id === targetStoreId) || null);
  }

  function setActiveStore(storeId) {
    const targetStoreId = String(storeId || '').trim();
    const store = getBuilderStores().find(item => item.id === targetStoreId);
    if (!store) return getSettings();
    persistActiveStoreId(targetStoreId);
    const scoped = getStoreSettings(targetStoreId);
    const normalized = saveSection('settings', {
      ...getSettings(),
      activeStoreId: targetStoreId,
      stores: {
        ...(getSettings().stores || {}),
        [targetStoreId]: scoped
      }
    });
    syncUserFromSettings(normalized);
    applyTheme(normalized);
    window.dispatchEvent(new CustomEvent('clypex:active-store-changed', {
      detail: {
        storeId: targetStoreId,
        store,
        settings: normalized
      }
    }));
    return normalized;
  }

  function getStorefrontUrl(storeId) {
    const store = storeId
      ? getBuilderStores().find(item => item.id === String(storeId))
      : getActiveStore();
    const settings = getStoreSettings(store && store.id);
    const slug = String(settings.storeUrl || store && store.slug || '').trim();
    if (!slug) return 'storefront.php';
    if (typeof window !== 'undefined' && /^https?:$/i.test(String(window.location.protocol || ''))) {
      return window.location.protocol + '//' + slug + '.' + STOREFRONT_BASE_DOMAIN;
    }
    return 'storefront.php?store=' + encodeURIComponent(slug) + '&storeId=' + encodeURIComponent(store && store.id || settings.storeId || '');
  }

  function getQueryStorefrontUrl(storeId) {
    const store = storeId
      ? getBuilderStores().find(item => item.id === String(storeId))
      : getActiveStore();
    const settings = getStoreSettings(store && store.id);
    const slug = String(settings.storeUrl || store && store.slug || '').trim();
    const resolvedStoreId = String(store && store.id || settings.storeId || '').trim();
    if (!slug || !resolvedStoreId) return 'storefront.php';
    return 'storefront.php?store=' + encodeURIComponent(slug) + '&storeId=' + encodeURIComponent(resolvedStoreId);
  }

  function normalizeBuilderProjects(raw) {
    const source = raw && typeof raw === 'object' ? raw : {};
    return Object.keys(source).reduce((projects, storeId) => {
      if (source[storeId] && typeof source[storeId] === 'object') {
        projects[String(storeId)] = source[storeId];
      }
      return projects;
    }, {});
  }

  function getBuilderProjects() {
    return getSection('builderProjects');
  }

  function saveBuilderProjects(projects) {
    return saveSection('builderProjects', projects);
  }

  function getBuilderProject(storeId) {
    const projects = getBuilderProjects();
    return projects[String(storeId)] || null;
  }

  function saveBuilderProject(storeId, project) {
    const projects = getBuilderProjects();
    projects[String(storeId)] = project;
    saveBuilderProjects(projects);
    return project;
  }

  function normalizeApiKey(key, index) {
    return {
      id: String(key && key.id || ('key_' + Date.now() + '_' + index)),
      name: String(key && key.name || '').trim(),
      preview: String(key && key.preview || '').trim(),
      permissions: Array.isArray(key && key.permissions) ? key.permissions.map(String) : [],
      ipWhitelist: Array.isArray(key && key.ipWhitelist) ? key.ipWhitelist.map(String) : [],
      createdAt: Number(key && key.createdAt || Date.now())
    };
  }

  function normalizeApiKeys(items) {
    return (Array.isArray(items) ? items : []).map(normalizeApiKey);
  }

  function getApiKeys() {
    return getSection('apiKeys');
  }

  function saveApiKeys(items) {
    return saveSection('apiKeys', items);
  }

  function normalizeOauthApp(app, index) {
    return {
      id: String(app && app.id || ('oauth_' + Date.now() + '_' + index)),
      name: String(app && app.name || '').trim(),
      redirects: Array.isArray(app && app.redirects) ? app.redirects.map(String).filter(Boolean) : [],
      permissions: Array.isArray(app && app.permissions) ? app.permissions.map(String).filter(Boolean) : [],
      termsUrl: String(app && app.termsUrl || '').trim(),
      privacyUrl: String(app && app.privacyUrl || '').trim(),
      createdAt: Number(app && app.createdAt || Date.now())
    };
  }

  function normalizeOauthApps(items) {
    return (Array.isArray(items) ? items : []).map(normalizeOauthApp);
  }

  function getOauthApps() {
    return getSection('oauthApps');
  }

  function saveOauthApps(items) {
    return saveSection('oauthApps', items);
  }

  function normalizeAccountSettings(raw) {
    const user = readJSON(KEYS.user, {});
    const source = raw && typeof raw === 'object' ? raw : {};
    const email = String(source.email || user.email || '').trim();
    const firstName = String(source.firstName || user.first_name || (email ? email.split('@')[0] : 'User')).trim() || 'User';
    const lastName = String(source.lastName || user.last_name || 'Unknown').trim() || 'Unknown';
    const joinedAt = Number(source.joinedAt || user.createdAt || Date.now());

    return {
      firstName,
      lastName,
      email,
      joinedAt,
      emailVerified: source && Object.prototype.hasOwnProperty.call(source, 'emailVerified') ? Boolean(source.emailVerified) : true,
      twoFactorEnabled: Boolean(source.twoFactorEnabled),
      passwordUpdatedAt: Number(source.passwordUpdatedAt || (Date.now() - 2 * 24 * 60 * 60 * 1000)),
      businessLegalName: String(source.businessLegalName || '').trim(),
      businessType: String(source.businessType || '').trim(),
      taxId: String(source.taxId || '').trim(),
      addressLine1: String(source.addressLine1 || '').trim(),
      addressLine2: String(source.addressLine2 || '').trim(),
      city: String(source.city || '').trim(),
      stateProvince: String(source.stateProvince || '').trim(),
      postalCode: String(source.postalCode || '').trim(),
      country: String(source.country || 'United States of America').trim() || 'United States of America'
    };
  }

  function getAccountSettings() {
    return getSection('accountSettings');
  }

  function saveAccountSettings(next) {
    const normalized = saveSection('accountSettings', {
      ...getAccountSettings(),
      ...next
    });

    const user = readJSON(KEYS.user, {});
    writeJSON(KEYS.user, {
      ...user,
      email: normalized.email,
      first_name: normalized.firstName,
      last_name: normalized.lastName
    });

    return normalized;
  }

  function normalizeDiscordBot(raw) {
    const source = raw && typeof raw === 'object' ? raw : {};
    return {
      guildId: String(source.guildId || '').trim(),
      clientId: String(source.clientId || '').trim(),
      clientSecret: String(source.clientSecret || '').trim(),
      botToken: String(source.botToken || '').trim()
    };
  }

  function getDiscordBot() {
    return getSection('discordBot');
  }

  function saveDiscordBot(next) {
    return saveSection('discordBot', next);
  }

  function normalizeTeam(team, index) {
    return {
      id: String(team && team.id || ('team_' + Date.now() + '_' + index)),
      name: String(team && team.name || '').trim() || ('Team ' + (index + 1)),
      stores: Array.isArray(team && team.stores) ? team.stores.map(String).filter(Boolean) : [],
      createdAt: Number(team && team.createdAt || Date.now())
    };
  }

  function normalizeTeams(items) {
    return (Array.isArray(items) ? items : []).map(normalizeTeam);
  }

  function getTeams() {
    return getSection('teams');
  }

  function saveTeams(items) {
    return saveSection('teams', items);
  }

  function normalizeCoupons(items) {
    return Array.isArray(items) ? items : [];
  }

  function formatCurrency(amount, currency) {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: String(currency || getSettings().currency || 'USD').toUpperCase(),
        maximumFractionDigits: 2
      }).format(Number(amount || 0));
    } catch (error) {
      return '$' + Number(amount || 0).toFixed(2);
    }
  }

  function formatDate(value) {
    return new Date(value).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  const ready = hydrateRemoteSections();
  applyTheme(getSettings());

  window.ClypexStore = {
    KEYS,
    ready,
    readJSON,
    writeJSON,
    slugify,
    escapeHtml,
    getSettings,
    saveSettings,
    applyTheme,
    getActiveStoreId,
    getActiveStore,
    setActiveStore,
    getStoreSettings,
    getStorefrontUrl,
    getQueryStorefrontUrl,
    getProducts,
    saveProducts,
    getCoupons,
    saveCoupons,
    getCategories,
    getCustomers,
    saveCustomers,
    createCustomer,
    updateCustomer,
    getReviews,
    saveReviews,
    getDialogs,
    saveDialogs,
    getAffiliateProgram,
    saveAffiliateProgram,
    getBuilderStores,
    saveBuilderStores,
    createBuilderStore,
    deleteBuilderStore,
    getBuilderProjects,
    saveBuilderProjects,
    getBuilderProject,
    saveBuilderProject,
    getApiKeys,
    saveApiKeys,
    getOauthApps,
    saveOauthApps,
    getAccountSettings,
    saveAccountSettings,
    getDiscordBot,
    saveDiscordBot,
    getTeams,
    saveTeams,
    publishStore,
    flushPendingSaves,
    formatCurrency,
    formatDate
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', function () {
      flushSectionPayloadsWithBeacon();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        flushSectionPayloadsWithBeacon();
      }
    });
  }
})();
