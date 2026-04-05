(async function () {
  const $ = id => document.getElementById(id);
  const storeApi = window.ClypexStore || {};
  if (storeApi.ready) await storeApi.ready;

  const TEMPLATE_ID = "apex";
  const LEGACY_TEMPLATE_ID = "aurex";
  const TELEGRAM_SHARE_URL = "https://t.me/share/url?url=https%3A%2F%2Fclypex.local&text=Hi%20Clypex%2C%20I%20want%20a%20custom%20website.";
  const templateFiles = (window.ClypexTemplateFiles && (window.ClypexTemplateFiles.apex || window.ClypexTemplateFiles.aurex)) || {};
  const TEMPLATE_DIST_BASE = "builder-template-aurex/dist/";
  const TEMPLATE_DIST_INDEX_HTML = "<!doctype html><html lang=\"en\" class=\"dark\"><head><meta charset=\"UTF-8\" /><meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\" /><title>Apex</title><link rel=\"dns-prefetch\" href=\"https://fonts.googleapis.com\" /><link rel=\"preconnect\" href=\"https://fonts.googleapis.com\" crossorigin /><link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin /><link href=\"https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,200..800;1,200..800&amp;display=swap\" rel=\"stylesheet\" /><script type=\"module\" crossorigin src=\"/assets/index-eD6UVXv2.js\"></script><link rel=\"stylesheet\" crossorigin href=\"/assets/index-DvD-mifY.css\"></head><body style=\"background: #05080f\"><div id=\"root\"></div></body></html>";
  const SCRATCH_FILES = {
    "index.html": "<!DOCTYPE html>\n<html lang=\"en\"><head><meta charset=\"UTF-8\"/><meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\"/><title>New Store</title><link rel=\"stylesheet\" href=\"style.css\"/></head><body><main class=\"hero\"><h1>Build your storefront</h1><p>Edit HTML and CSS from the left side, then preview the result.</p></main></body></html>\n",
    "style.css": "body{margin:0;min-height:100vh;font-family:Inter,Arial,sans-serif;color:#fff;background:linear-gradient(135deg,#090909 0%,#08111f 100%)}.hero{min-height:100vh;display:grid;place-items:center;padding:64px;text-align:center}h1{font-size:56px;margin:0 0 14px}p{margin:0;color:rgba(255,255,255,.72)}\n",
    "README.md": "# Blank canvas\n"
  };

  const el = {
    openBuilderBtn: $("open-builder-btn"),
    previewStoreBtn: $("preview-store-btn"),
    goSettingsBtn: $("go-settings-btn"),
    configureDomainBtn: $("configure-domain-btn"),
    contactTelegramBtn: $("contact-telegram-btn"),
    builderApp: $("builder-app"),
    builderLoading: $("builder-loading"),
    builderWorkspace: $("builder-workspace"),
    builderBackBtn: $("builder-back-btn"),
    builderAvatar: $("builder-avatar"),
    builderCreateBtn: $("builder-create-btn"),
    builderBrowseBtn: $("builder-browse-btn"),
    builderTemplateAurex: $("builder-template-aurex"),
    storeSearchInput: $("builder-store-search"),
    storesEmpty: $("builder-stores-empty"),
    storesGrid: $("builder-stores-grid"),
    choiceModalRoot: $("builder-choice-modal-root"),
    formModalRoot: $("builder-form-modal-root"),
    startScratchBtn: $("builder-start-scratch-btn"),
    changeTemplateBtn: $("builder-change-template-btn"),
    formBackBtn: $("builder-form-back-btn"),
    storeNameInput: $("builder-store-name-input"),
    createStoreSubmit: $("builder-create-store-submit"),
    editorScreen: $("builder-editor-screen"),
    editorBack: $("builder-editor-back"),
    editorSave: $("builder-editor-save"),
    editorPublish: $("builder-editor-publish"),
    editorSettings: $("builder-editor-settings"),
    editorStoreName: $("builder-editor-store-name"),
    editorSearch: $("builder-editor-search"),
    previewLoader: $("builder-preview-loader"),
    previewTabbar: document.querySelector(".builder-preview-tabbar"),
    previewActions: document.querySelector(".builder-preview-actions"),
    previewFrame: $("builder-preview-frame"),
    previewPanel: document.querySelector(".builder-preview-panel"),
    codePanel: document.querySelector(".builder-code-panel"),
    codeEmpty: $("builder-code-empty"),
    codeEditor: $("builder-code-editor"),
    codeTextarea: $("builder-code-textarea"),
    editorNote: $("builder-editor-note"),
    toolbar: document.querySelector(".builder-editor-toolbar"),
    sidebarSection: document.querySelector(".builder-sidebar-section"),
    sidebarContent: document.querySelector(".builder-sidebar-content"),
    sidebarFooter: document.querySelector(".builder-sidebar-footer"),
    codeHeader: document.querySelector(".builder-code-header"),
    fileTree: $("builder-file-tree"),
    editorCanvas: document.querySelector(".builder-editor-canvas")
  };

  const state = { stores: typeof storeApi.getBuilderStores === "function" ? storeApi.getBuilderStores() : [], query: "", store: null, project: null, files: {}, openFile: "", objectUrl: "", noteTimer: 0, bootTimer: 0, editorBootTimer: 0, templateBuildTimer: 0, previewLoaderTimer: 0, previewLoadToken: 0, previewLoadStartedAt: 0, previewReady: false, previewLoading: false, publishMenuOpen: false, publishPopoverOpen: false, publishToastTimer: 0, publishLogs: [], publishStep: "", runtimeConsoleMessages: [], consoleDismissedIds: [], expanded: {}, sidebarMode: "files", activePane: "preview", templatePreviewDoc: "", settingsSection: "general", settingsInnerTab: { seo: "global", theme: "colors" }, previewDevice: "desktop", consoleOpen: false, consoleMessages: [], deleteTargetStoreId: "", templatePreviewHtmlPromise: null, templatePreviewAssets: [], createTemplate: "blank", createSource: "scratch", previewCatalogSignature: "", previewSyncTimer: 0, previewSyncBusy: false, previewCatalogData: null };

  const clone = value => JSON.parse(JSON.stringify(value));
  const escapeHtml = value => String(value == null ? "" : value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\"/g, "&quot;").replace(/'/g, "&#39;");
  const wait = ms => new Promise(resolve => window.setTimeout(resolve, ms));
  const getBuilderStores = () => typeof storeApi.getBuilderStores === "function" ? storeApi.getBuilderStores() : [];
  const saveBuilderStores = items => typeof storeApi.saveBuilderStores === "function" ? storeApi.saveBuilderStores(items) : items;
  const createBuilderStore = payload => typeof storeApi.createBuilderStore === "function" ? storeApi.createBuilderStore(payload) : payload;
  const deleteBuilderStore = storeId => typeof storeApi.deleteBuilderStore === "function" ? storeApi.deleteBuilderStore(storeId) : getBuilderStores().filter(item => item.id !== storeId);
  const getBuilderProject = storeId => typeof storeApi.getBuilderProject === "function" ? storeApi.getBuilderProject(storeId) : null;
  const saveBuilderProject = (storeId, project) => typeof storeApi.saveBuilderProject === "function" ? storeApi.saveBuilderProject(storeId, project) : project;
  const fileName = path => String(path || "").split("/").pop() || path;
  const initials = () => { const user = typeof storeApi.readJSON === "function" && storeApi.KEYS ? storeApi.readJSON(storeApi.KEYS.user, {}) : {}; return String(user.store_name || user.name || user.email || "C").trim().charAt(0).toUpperCase() || "C"; };
  const fmtDate = ts => new Date(ts || Date.now()).toLocaleDateString("en-US", { month: "numeric", day: "numeric", year: "numeric" });
  const editedAgo = ts => { const m = Math.max(1, Math.floor((Date.now() - Number(ts || Date.now())) / 60000)); return m < 60 ? "Edited " + m + "m ago" : m < 1440 ? "Edited " + Math.floor(m / 60) + "h ago" : "Edited " + fmtDate(ts); };
  const escapeRegExp = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const SETTINGS_SECTIONS = ["general", "seo", "theme", "appearance", "images", "environment", "backups", "editor", "ai"];
  const isTemplateStore = store => Boolean(store) && [TEMPLATE_ID, LEGACY_TEMPLATE_ID].includes(String(store.template || "").toLowerCase());

  async function fetchJson(url, options) {
    const response = await fetch(typeof window.clypexResolveHref === "function" ? window.clypexResolveHref(url) : url, Object.assign({
      credentials: "same-origin",
      headers: { Accept: "application/json" }
    }, options || {}));
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(payload && payload.message ? payload.message : ("Request failed with " + response.status));
      error.payload = payload;
      throw error;
    }
    return payload;
  }

  function getTemplateName() {
    return "Apex";
  }

  function getDefaultProjectSettings() {
    return {
      general: {
        storeName: ""
      },
      seo: {
        title: "",
        description: "",
        ogImage: ""
      },
      theme: {
        accent: "#3b82f6",
        background: "#090d16",
        panel: "#171717",
        text: "#f3f4f6"
      },
      appearance: {
        mode: "system"
      },
      environment: {
        vars: []
      },
      editor: {
        fontSize: 13,
        tabSize: 2,
        wordWrap: false,
        lineNumbers: true,
        autoSave: true,
        breadcrumbs: true
      },
      ai: {
        provider: "komi"
      }
    };
  }

  function mergeProjectSettings(source) {
    const defaults = getDefaultProjectSettings();
    const incoming = source && typeof source === "object" ? source : {};
    return {
      general: Object.assign({}, defaults.general, incoming.general || {}),
      seo: Object.assign({}, defaults.seo, incoming.seo || {}),
      theme: Object.assign({}, defaults.theme, incoming.theme || {}),
      appearance: Object.assign({}, defaults.appearance, incoming.appearance || {}),
      environment: {
        vars: Array.isArray(incoming.environment && incoming.environment.vars)
          ? incoming.environment.vars.map(item => ({
              key: String(item && item.key || ""),
              value: String(item && item.value || "")
            }))
          : []
      },
      editor: Object.assign({}, defaults.editor, incoming.editor || {}),
      ai: Object.assign({}, defaults.ai, incoming.ai || {})
    };
  }

  function normalizePreviewVisibility(value) {
    return value === "public" || value === 0 ? 0 : 1;
  }

  function normalizePreviewStockMode(value, quantity) {
    const mode = String(value || "").toLowerCase();
    if (mode === "unlimited") return 1;
    if (mode === "manual") return Number(quantity || 0) > 0 ? 2 : 3;
    if (mode === "out_of_stock" || mode === "out-of-stock") return 3;
    return 0;
  }

  function getPreviewPlaceholder() {
    return "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'%3E%3Cdefs%3E%3ClinearGradient id='bg' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop stop-color='%2309111f'/%3E%3Cstop offset='1' stop-color='%23192436'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='400' height='300' rx='28' fill='url(%23bg)'/%3E%3Ccircle cx='90' cy='86' r='42' fill='%233b82f6' fill-opacity='.32'/%3E%3Ccircle cx='140' cy='206' r='62' fill='%232560eb' fill-opacity='.18'/%3E%3Cpath d='M154 150h92' stroke='%23ffffff' stroke-opacity='.86' stroke-width='20' stroke-linecap='round'/%3E%3Cpath d='M200 104v92' stroke='%23ffffff' stroke-opacity='.86' stroke-width='20' stroke-linecap='round'/%3E%3C/svg%3E";
  }

  function readPreviewCatalogEndpoint(path, storeId) {
    try {
      const targetStoreId = String(storeId || (state.store && state.store.id) || "").trim();
      const requestUrl = new URL(typeof window.clypexResolveHref === "function" ? window.clypexResolveHref(path) : path, window.location.href);
      if (targetStoreId) requestUrl.searchParams.set("storeId", targetStoreId);
      const request = new XMLHttpRequest();
      request.open("GET", requestUrl.toString(), false);
      request.send(null);
      if (request.status >= 200 && request.status < 300) {
        const payload = JSON.parse(request.responseText || "{}");
        return Array.isArray(payload && payload.items) ? payload.items : [];
      }
    } catch (error) {}
    return [];
  }

  function revokeTemplatePreviewAssets() {
    (state.templatePreviewAssets || []).forEach(url => {
      try {
        URL.revokeObjectURL(url);
      } catch (error) {}
    });
    state.templatePreviewAssets = [];
  }

  function buildPreviewCatalog() {
    const targetStoreId = String((state.store && state.store.id) || "").trim();
    const localProductsSnapshot = readLocalCatalogSnapshot("clypex_products_v1", "clypex_products_v1_meta");
    const localCategoriesSnapshot = readLocalCatalogSnapshot("clypex_categories_v1", "clypex_categories_v1_meta");
    const products = (() => {
      const items = typeof storeApi.getProducts === "function" ? storeApi.getProducts() : [];
      if (Array.isArray(items) && items.length) return items;
      const endpointItems = readPreviewCatalogEndpoint("api/products.php", targetStoreId);
      if (Array.isArray(endpointItems) && endpointItems.length) return endpointItems;
      return Array.isArray(localProductsSnapshot.items) ? localProductsSnapshot.items : [];
    })();
    const categories = (() => {
      const items = typeof storeApi.getCategories === "function" ? storeApi.getCategories() : [];
      if (Array.isArray(items) && items.length) return items;
      const endpointItems = readPreviewCatalogEndpoint("api/categories.php", targetStoreId);
      if (Array.isArray(endpointItems) && endpointItems.length) return endpointItems;
      return Array.isArray(localCategoriesSnapshot.items) ? localCategoriesSnapshot.items : [];
    })();
    const settings = typeof storeApi.getStoreSettings === "function" && state.store ? storeApi.getStoreSettings(state.store.id) : (typeof storeApi.getSettings === "function" ? storeApi.getSettings() : {});
    const storeName = String(settings.storeName || (state.store && state.store.name) || "Apex Store").trim() || "Apex Store";
    const storeDescription = String(settings.description || "").trim();
    const firstProductImage = product => Array.isArray(product.images) && product.images[0] && product.images[0].data ? product.images[0].data : "";
    const firstCategoryImage = category => {
      const productIds = Array.isArray(category.productIds) ? category.productIds.map(String) : [];
      const linkedProduct = products.find(product => productIds.includes(String(product.id || "")));
      return linkedProduct ? firstProductImage(linkedProduct) : "";
    };

    const mappedProducts = products.map((product, index) => {
      const variants = Array.isArray(product.variants) && product.variants.length ? product.variants : [{
        id: "var_" + String(product.id || index),
        name: "Default",
        price: Number(product.price || 0),
        stockMode: product.stock > 0 ? "manual" : "calculated",
        stockQuantity: Number(product.stock || 0),
        minimumQuantity: 1,
        maximumQuantity: -1,
        images: Array.isArray(product.images) ? product.images : []
      }];
      return {
        id: String(product.id || "product_" + index),
        slug: String(product.slug || product.id || ("product-" + index)).trim(),
        name: String(product.name || "Untitled product"),
        description: String(product.description || ""),
        metadata: String(product.metadata || ""),
        visibility: normalizePreviewVisibility(product.visibility),
        isBestSeller: Boolean(product.bestSeller),
        order: index,
        imageNames: firstProductImage(product) ? [firstProductImage(product)] : [],
        previewImageUrl: firstProductImage(product),
        variants: variants.map((variant, variantIndex) => ({
          id: String(variant.id || ("variant_" + index + "_" + variantIndex)),
          name: String(variant.name || "Default"),
          cost: Number(variant.price || variant.cost || 0),
          stockMode: normalizePreviewStockMode(variant.stockMode, variant.stockQuantity),
          stock: Number(variant.stockQuantity || 0),
          order: variantIndex
        }))
      };
    });

    const mappedCategories = categories.map((category, index) => ({
      id: String(category.id || "category_" + index),
      name: String(category.name || "Category"),
      slug: String(category.slug || category.id || ("category-" + index)),
      visibility: normalizePreviewVisibility(category.visibility),
      order: index,
      productCount: Array.isArray(category.productIds) ? category.productIds.length : 0,
      imageName: firstCategoryImage(category)
    }));

    return {
      id: targetStoreId,
      name: storeName,
      description: storeDescription,
      logoUrl: String(settings.logoDataUrl || ""),
      bannerUrl: String(settings.bannerDataUrl || ""),
      products: mappedProducts,
      categories: mappedCategories
    };
  }

  function serializePreviewCatalog(catalog) {
    try {
      return JSON.stringify(catalog || {});
    } catch (error) {
      return "";
    }
  }

  function getLiveStorefrontUrl(storeId, publishResult) {
    const targetStoreId = String(storeId || (state.store && state.store.id) || "").trim();
    const store = targetStoreId && typeof storeApi.getBuilderStores === "function"
      ? (storeApi.getBuilderStores().find(item => item && String(item.id || "") === targetStoreId) || state.store || null)
      : (state.store || null);
    const settings = typeof storeApi.getStoreSettings === "function"
      ? storeApi.getStoreSettings(targetStoreId || (store && store.id) || "")
      : {};
    const slug = String(
      publishResult && publishResult.store && publishResult.store.slug ||
      settings.storeUrl ||
      (store && store.slug) ||
      ""
    ).trim();
    const resolvedStoreId = String(
      publishResult && publishResult.store && publishResult.store.id ||
      targetStoreId ||
      settings.storeId ||
      (store && store.id) ||
      ""
    ).trim();
    const params = new URLSearchParams();
    if (slug) params.set("store", slug);
    if (resolvedStoreId) params.set("storeId", resolvedStoreId);
    return "storefront.php" + (params.toString() ? ("?" + params.toString()) : "");
  }

  function getPreviewStoreIdCandidates() {
    const candidates = [];
    const push = value => {
      const normalized = String(value || "").trim();
      if (!normalized || candidates.includes(normalized)) return;
      candidates.push(normalized);
    };

    const currentStore = state.store || null;
    const currentSettings = typeof storeApi.getStoreSettings === "function"
      ? storeApi.getStoreSettings(currentStore && currentStore.id || "")
      : (typeof storeApi.getSettings === "function" ? storeApi.getSettings() : {});
    const allStores = typeof storeApi.getBuilderStores === "function" ? storeApi.getBuilderStores() : [];
    const activeStoreId = typeof storeApi.getActiveStoreId === "function" ? storeApi.getActiveStoreId() : "";
    const activeSettings = typeof storeApi.getStoreSettings === "function"
      ? storeApi.getStoreSettings(activeStoreId || "")
      : {};

    push(currentStore && currentStore.id);
    push(activeStoreId);
    push(currentSettings && currentSettings.storeId);
    push(activeSettings && activeSettings.storeId);

    if (currentStore) {
      const currentSlug = String(currentStore.slug || currentSettings && currentSettings.storeUrl || "").trim().toLowerCase();
      const currentName = String(currentStore.name || currentSettings && currentSettings.storeName || "").trim().toLowerCase();
      allStores.forEach(store => {
        if (!store) return;
        const slug = String(store.slug || "").trim().toLowerCase();
        const name = String(store.name || "").trim().toLowerCase();
        if ((currentSlug && slug && slug === currentSlug) || (currentName && name && name === currentName)) {
          push(store.id);
        }
      });
    }

    return candidates;
  }

  function normalizePreviewScope(value) {
    return String(value || "").trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "_");
  }

  function getPreviewScopeCandidates() {
    const scopes = [];
    const push = value => {
      const normalized = normalizePreviewScope(value);
      if (!normalized || scopes.includes(normalized)) return;
      scopes.push(normalized);
    };

    const currentStore = state.store || null;
    const settings = typeof storeApi.getSettings === "function" ? storeApi.getSettings() : {};
    const activeStore = typeof storeApi.getActiveStore === "function" ? storeApi.getActiveStore() : null;
    let user = {};
    try {
      user = JSON.parse(sessionStorage.getItem("clypex_user") || localStorage.getItem("clypex_user") || "{}");
    } catch (error) {}

    getPreviewStoreIdCandidates().forEach(push);
    push(currentStore && currentStore.slug);
    push(currentStore && currentStore.name);
    push(activeStore && activeStore.id);
    push(activeStore && activeStore.slug);
    push(activeStore && activeStore.name);
    push(settings && settings.activeStoreId);
    push(settings && settings.storeId);
    push(settings && settings.storeUrl);
    push(settings && settings.storeName);
    push(user && user.id);
    push(user && user.store_id);
    push(user && user.email);
    push(user && user.store_url);

    return scopes;
  }

  function readLocalCatalogSnapshot(baseKey, metaKey) {
    const entries = [];
    const preferredScopes = getPreviewScopeCandidates();
    const collectEntry = key => {
      try {
        if (!(key === baseKey || key.indexOf(baseKey + "__") === 0)) return;
        const raw = localStorage.getItem(key);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        const items = Array.isArray(parsed) ? parsed : [];
        const scope = key === baseKey ? "" : key.slice((baseKey + "__").length);
        const metaStorageKey = scope ? (metaKey + "__" + scope) : metaKey;
        const meta = JSON.parse(localStorage.getItem(metaStorageKey) || "{}");
        const updatedAt = Number(meta && meta.updatedAt || 0) || items.reduce((latest, item) => {
          const itemUpdated = Number(item && (item.updatedAt || item.createdAt) || 0);
          return itemUpdated > latest ? itemUpdated : latest;
        }, 0);
        entries.push({
          key: key,
          scope: scope,
          normalizedScope: normalizePreviewScope(scope),
          items: items,
          count: items.length,
          updatedAt: updatedAt
        });
      } catch (error) {}
    };

    try {
      for (let index = 0; index < localStorage.length; index += 1) {
        collectEntry(localStorage.key(index) || "");
      }
    } catch (error) {}

    if (!entries.length) {
      return { key: "", scope: "", items: [], count: 0, updatedAt: 0 };
    }

    const scoreEntry = entry => {
      let score = 0;
      if (entry.count > 0) score += 1000000;
      const scopeIndex = preferredScopes.indexOf(entry.normalizedScope);
      if (scopeIndex >= 0) {
        score += 500000 - scopeIndex * 1000;
      }
      if (!entry.scope) score += 100;
      score += Math.min(entry.updatedAt || 0, 999999);
      return score;
    };

    entries.sort((left, right) => {
      const scoreDelta = scoreEntry(right) - scoreEntry(left);
      if (scoreDelta !== 0) return scoreDelta;
      return (right.updatedAt || 0) - (left.updatedAt || 0);
    });

    return entries[0];
  }

  async function fetchTemplateCatalogForStoreId(storeId) {
    const query = storeId ? ("?storeId=" + encodeURIComponent(storeId)) : "";
    const [productsPayload, categoriesPayload] = await Promise.all([
      fetchJson("api/products.php" + query),
      fetchJson("api/categories.php" + query)
    ]);
    return {
      storeId: String(storeId || "").trim(),
      products: Array.isArray(productsPayload && productsPayload.items) ? productsPayload.items : [],
      categories: Array.isArray(categoriesPayload && categoriesPayload.items) ? categoriesPayload.items : []
    };
  }

  function sendCatalogToPreviewFrame() {
    if (!state.store || !isTemplateStore(state.store)) return;
    if (!el.previewFrame || !el.previewFrame.contentWindow) return;
    const catalog = state.previewCatalogData || buildPreviewCatalog();
    try {
      el.previewFrame.contentWindow.postMessage({
        source: "clypex-builder-host",
        type: "catalog-sync",
        storeId: String(state.store.id || ""),
        catalog: catalog
      }, "*");
    } catch (error) {}
  }

  async function syncTemplatePreviewCatalog(force) {
    if (!state.store || !isTemplateStore(state.store) || state.previewSyncBusy) return;
    const storeIdCandidates = getPreviewStoreIdCandidates();
    if (!storeIdCandidates.length) return;
    state.previewSyncBusy = true;
    try {
      let resolvedCatalog = null;
      for (const candidateStoreId of [...storeIdCandidates, ""]) {
        const payload = await fetchTemplateCatalogForStoreId(candidateStoreId);
        if ((payload.products && payload.products.length) || (payload.categories && payload.categories.length)) {
          resolvedCatalog = payload;
          break;
        }
        if (!resolvedCatalog) {
          resolvedCatalog = payload;
        }
      }
      const localProductsSnapshot = readLocalCatalogSnapshot("clypex_products_v1", "clypex_products_v1_meta");
      const localCategoriesSnapshot = readLocalCatalogSnapshot("clypex_categories_v1", "clypex_categories_v1_meta");
      if (resolvedCatalog && !(resolvedCatalog.products || []).length && Array.isArray(localProductsSnapshot.items) && localProductsSnapshot.items.length) {
        resolvedCatalog.products = localProductsSnapshot.items;
      }
      if (resolvedCatalog && !(resolvedCatalog.categories || []).length && Array.isArray(localCategoriesSnapshot.items) && localCategoriesSnapshot.items.length) {
        resolvedCatalog.categories = localCategoriesSnapshot.items;
      }
      const targetStoreId = String(
        resolvedCatalog && resolvedCatalog.storeId ||
        storeIdCandidates[0] ||
        state.store.id ||
        ""
      ).trim();
      const nextProducts = Array.isArray(resolvedCatalog && resolvedCatalog.products) ? resolvedCatalog.products : [];
      const nextCategories = Array.isArray(resolvedCatalog && resolvedCatalog.categories) ? resolvedCatalog.categories : [];
      if (typeof storeApi.saveProducts === "function") storeApi.saveProducts(nextProducts);
      if (typeof storeApi.saveCategories === "function") storeApi.saveCategories(nextCategories);
      state.previewCatalogData = {
        ...buildPreviewCatalog(),
        storeId: targetStoreId,
        products: nextProducts,
        categories: nextCategories
      };
      pushRuntimeConsoleMessage("info", "Template catalog source resolved via store scope: " + (targetStoreId || "default"));
      if (localProductsSnapshot && localProductsSnapshot.count) {
        pushRuntimeConsoleMessage("info", "Local products snapshot detected via scope: " + (localProductsSnapshot.scope || "default") + " (" + localProductsSnapshot.count + ")");
      }
      if (localCategoriesSnapshot && localCategoriesSnapshot.count) {
        pushRuntimeConsoleMessage("info", "Local categories snapshot detected via scope: " + (localCategoriesSnapshot.scope || "default") + " (" + localCategoriesSnapshot.count + ")");
      }
      const nextSignature = serializePreviewCatalog({
        storeId: targetStoreId,
        products: nextProducts,
        categories: nextCategories
      });
      if (force || (nextSignature && nextSignature !== state.previewCatalogSignature)) {
        state.previewCatalogSignature = nextSignature;
        if (el.previewFrame && el.previewFrame.contentWindow && /builder-template-aurex-preview\.php/i.test(String(el.previewFrame.src || ""))) {
          sendCatalogToPreviewFrame();
        } else {
          await updatePreview();
        }
      }
    } catch (error) {
      pushRuntimeConsoleMessage("error", error && error.message ? error.message : "Template preview sync failed");
    } finally {
      state.previewSyncBusy = false;
    }
  }

  function startTemplatePreviewWatcher() {
    stopTemplatePreviewWatcher();
  }

  function stopTemplatePreviewWatcher() {
    if (state.previewSyncTimer) {
      clearInterval(state.previewSyncTimer);
      state.previewSyncTimer = 0;
    }
    state.previewSyncBusy = false;
  }

  function buildTemplatePreviewRuntimeScript() {
    const storeData = buildPreviewCatalog();
    const placeholder = getPreviewPlaceholder();
    return "<script>(function(){var store=" + JSON.stringify(storeData).replace(/<\//g, "<\\/") + ";var placeholder=" + JSON.stringify(placeholder) + ";var basket=[];function clone(v){return JSON.parse(JSON.stringify(v));}function findProduct(id){return store.products.find(function(item){return item.id===id||item.slug===id;})||null;}function findVariant(product,variantId){var variants=product&&Array.isArray(product.variants)?product.variants:[];return variants.find(function(item){return item.id===variantId;})||variants[0]||null;}function createFormatter(){var formatter;try{formatter=new Intl.NumberFormat('en-US',{style:'currency',currency:'EUR'});}catch(error){formatter={format:function(value){return '$'+Number(value||0).toFixed(2);}};}if(typeof formatter.formatPrice!=='function'){formatter.formatPrice=function(value,currency){try{return new Intl.NumberFormat('en-US',{style:'currency',currency:currency||'EUR'}).format(Number(value||0));}catch(error){return formatter.format(Number(value||0));}};}return formatter;}function basketSnapshot(){return basket.map(function(item){var product=findProduct(item.productId)||{};var variant=findVariant(product,item.variantId)||{};return {productId:item.productId,variantId:item.variantId,quantity:item.quantity,name:product.name||'Product',price:Number(variant.cost||0),image:(product.previewImageUrl||placeholder)};});}var api={init:function(){return Promise.resolve({success:true});},getStore:function(){return Promise.resolve({success:true,data:clone({products:store.products,categories:store.categories,name:store.name,description:store.description})});},getProduct:function(slug){var product=findProduct(slug);return Promise.resolve(product?{success:true,data:clone(product)}:{success:false,data:null});},getProductReviews:function(){return Promise.resolve({success:true,data:[]});},getStoreLogoUrl:function(){return Promise.resolve(store.logoUrl||placeholder);},getStoreBannerUrl:function(){return Promise.resolve(store.bannerUrl||'');},createFormatter:function(){return Promise.resolve(createFormatter());},getBasket:function(){return basketSnapshot();},addToBasket:function(productId,variantId,quantity){var existing=basket.find(function(item){return item.productId===productId&&item.variantId===variantId;});if(existing){existing.quantity+=Math.max(1,Number(quantity||1));}else{basket.push({productId:productId,variantId:variantId,quantity:Math.max(1,Number(quantity||1))});}},removeFromBasket:function(productId,variantId){basket=basket.filter(function(item){return !(item.productId===productId&&item.variantId===variantId);});},clearBasket:function(){basket=[];},checkout:function(){return Promise.resolve({success:false,message:'Checkout is disabled in Builder preview.'});}};window.clypex=api;window.komerza=api;window.__CLYPEX_PREVIEW_PLACEHOLDER__=placeholder;})();<\/script>";
  }

  async function getTemplatePreviewHtml() {
    if (state.templatePreviewHtmlPromise) return state.templatePreviewHtmlPromise;
    state.templatePreviewHtmlPromise = fetch(typeof window.clypexResolveHref === "function" ? window.clypexResolveHref(TEMPLATE_DIST_BASE + "index.html") : (TEMPLATE_DIST_BASE + "index.html"))
      .then(response => response.ok ? response.text() : TEMPLATE_DIST_INDEX_HTML)
      .catch(() => TEMPLATE_DIST_INDEX_HTML);
    return state.templatePreviewHtmlPromise;
  }

  async function buildTemplatePreviewDoc() {
    const distBase = new URL(TEMPLATE_DIST_BASE, window.location.href).href;
    const sourceHtml = await getTemplatePreviewHtml();
    const runtimeScript = buildTemplatePreviewRuntimeScript();
    const placeholder = getPreviewPlaceholder();
    const patchedHtml = sourceHtml;
    const withRuntime = sourceHtml.includes("window.clypex=api")
      ? patchedHtml
      : (patchedHtml.replace(/<\/head>/i, runtimeScript + "</head>") || (runtimeScript + patchedHtml));
    return withRuntime
      .replace(/<title>.*?<\/title>/i, "<title>" + escapeHtml((state.store && state.store.name) || getTemplateName()) + "</title>")
      .replace(/src="\/assets\//g, 'src="' + distBase + 'assets/')
      .replace(/href="\/assets\//g, 'href="' + distBase + 'assets/')
      .replace(/src="\/pm\//g, 'src="' + distBase + 'pm/')
      .replace(/href="\/pm\//g, 'href="' + distBase + 'pm/')
      .replace(/src="\/hero\.png"/g, 'src="' + distBase + 'hero.png"')
      .replace(/src="\/placeholder\.webp"/g, 'src="' + placeholder + '"');
  }

  function scheduleTemplatePreviewRefresh() {
    if (!state.store || !isTemplateStore(state.store)) return;
    clearTimeout(state.templateBuildTimer);
    state.templateBuildTimer = setTimeout(async () => {
      try {
        setPreviewLoading(true, {
          title: "Starting Preview...",
          text: "Refreshing the installed snapshot preview..."
        });
        await updatePreview();
        showNote("Preview updated", true);
      } catch (error) {
        pushRuntimeConsoleMessage("error", error && error.message ? error.message : "Preview reload failed");
        setPreviewLoading(false);
        showNote(error && error.message ? error.message : "Preview reload failed");
      }
    }, 1200);
  }

  function openExternal(url, existingWindow) {
    const target = String(url || "").trim();
    if (!target) return;
    const absoluteTarget = toAbsoluteUrl(target);
    if (existingWindow && !existingWindow.closed) {
      try {
        existingWindow.location.href = absoluteTarget;
        return existingWindow;
      } catch (error) {}
    }
    const popup = window.open(absoluteTarget, "_blank", "noopener");
    if (!popup) {
      window.location.href = absoluteTarget;
      return null;
    }
    return popup;
  }

  function toAbsoluteUrl(url) {
    const target = String(url || "").trim();
    if (!target) return "";
    const resolved = typeof window.clypexResolveHref === "function"
      ? window.clypexResolveHref(target)
      : target;
    try {
      return new URL(resolved, window.location.href).href;
    } catch (error) {
      return resolved;
    }
  }

  function openSettingsPage(tabName) {
    const target = tabName ? "settings?tab=" + encodeURIComponent(tabName) : "settings";
    window.location.href = typeof window.clypexResolveHref === "function" ? window.clypexResolveHref(target) : target;
  }

  function icon(name, size) {
    const s = size || 16;
    const map = {
      folder: '<path d="M2.5 5.1h12v8.4h-12V5.1ZM2.5 3.3h4.2l1 1.2h6.8" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
      file: '<path d="M4.1 2.5h4.8l2 2v8H4.1z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path d="M8.9 2.5v2.3h2" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>',
      html: '<path d="m4.8 5.2-2.1 2.3 2.1 2.3M10.2 5.2l2.1 2.3-2.1 2.3M8.1 4.8 6.9 10.2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>',
      image: '<rect x="2.8" y="3.4" width="11.4" height="10.2" rx="1.5" stroke="currentColor" stroke-width="1.2"/><path d="M4.9 11.1 7.6 8.1l2.1 2.1 1.7-1.7 1.7 2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.2" cy="6.2" r=".8" fill="currentColor"/>',
      code: '<path d="m5.4 4.1-3 3.4 3 3.4M9.6 4.1l3 3.4-3 3.4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>',
      search: '<circle cx="7" cy="7" r="4.8" stroke="currentColor" stroke-width="1.4"/><path d="m10.8 10.8 3.2 3.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
      sparkles: '<path d="M8.5 2.7 10 7l4.3 1.5L10 10l-1.5 4.3L7 10 2.7 8.5 7 7l1.5-4.3Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>',
      grid: '<path d="M4.2 4.1h3.4v3.4H4.2zM9.4 4.1h3.4v3.4H9.4zM4.2 9.3h3.4v3.4H4.2zM9.4 9.3h3.4v3.4H9.4z" stroke="currentColor" stroke-width="1.2"/>',
      gear: '<path d="M8.9 1.8 9.2 3a4.7 4.7 0 0 1 1.1.5l1.1-.6 1.2 1.2-.6 1.1c.2.3.4.7.5 1.1l1.2.3v1.7l-1.2.3a4.7 4.7 0 0 1-.5 1.1l.6 1.1-1.2 1.2-1.1-.6a4.7 4.7 0 0 1-1.1.5l-.3 1.2H7.2l-.3-1.2a4.7 4.7 0 0 1-1.1-.5l-1.1.6-1.2-1.2.6-1.1a4.7 4.7 0 0 1-.5-1.1l-1.2-.3V6.6l1.2-.3c.1-.4.3-.8.5-1.1l-.6-1.1L4.7 2.9l1.1.6c.3-.2.7-.4 1.1-.5l.3-1.2h1.7Z" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round"/><circle cx="8" cy="8" r="2.05" stroke="currentColor" stroke-width="1.1"/>',
      eye: '<path d="M1.6 7.5s2.3-3.9 5.9-3.9 5.9 3.9 5.9 3.9-2.3 3.9-5.9 3.9-5.9-3.9-5.9-3.9Z" stroke="currentColor" stroke-width="1.3"/><circle cx="7.5" cy="7.5" r="1.7" stroke="currentColor" stroke-width="1.3"/>',
      desktop: '<rect x="2.5" y="2.8" width="11.8" height="8.5" rx="1.5" stroke="currentColor" stroke-width="1.2"/><path d="M7.5 11.6v2.1M5.4 13.7h4.2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>',
      tablet: '<rect x="4.1" y="1.9" width="7.8" height="12.4" rx="1.5" stroke="currentColor" stroke-width="1.2"/><path d="M7.2 11.8h1.6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>',
      mobile: '<rect x="5" y="1.6" width="6" height="12.8" rx="1.5" stroke="currentColor" stroke-width="1.2"/><path d="M7.4 11.8h1.2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>',
      refresh: '<path d="M12.5 5.4V2.8l-2 2M3.6 10.6v2.6l2-2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.7 6A4.8 4.8 0 0 0 3.8 5M4.3 10A4.8 4.8 0 0 0 12.2 11" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>',
      plus: '<path d="M7.5 3.1v8.8M3.1 7.5h8.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
      upload: '<path d="M7.5 11.8V4.3M4.6 7.2 7.5 4.3l2.9 2.9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.2 12.5h8.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
      globe: '<circle cx="7.5" cy="7.5" r="5.3" stroke="currentColor" stroke-width="1.2"/><path d="M2.2 7.5h10.6M7.5 2.2c1.3 1.5 2 3.4 2 5.3s-.7 3.8-2 5.3c-1.3-1.5-2-3.4-2-5.3s.7-3.8 2-5.3Z" stroke="currentColor" stroke-width="1.2"/>',
      palette: '<path d="M8.2 2.7c-3.2 0-5.7 2.2-5.7 5 0 1.8 1.2 3.2 2.9 3.2h1c.5 0 .8.3.8.7 0 .7.6 1.2 1.5 1.2 3.2 0 5.8-2.2 5.8-5 0-2.8-2.6-5.1-6.3-5.1Z" stroke="currentColor" stroke-width="1.2"/><circle cx="5.4" cy="7.1" r=".7" fill="currentColor"/><circle cx="7.8" cy="5.5" r=".7" fill="currentColor"/><circle cx="10.4" cy="7.1" r=".7" fill="currentColor"/>',
      font: '<path d="M4 12.8 7.1 3.9h.8l3.1 8.9M5.2 9.3h4.6" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>',
      close: '<path d="m4.1 4.1 6.8 6.8M10.9 4.1l-6.8 6.8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
      moon: '<path d="M10.6 2.7a4.9 4.9 0 1 0 1.7 9.5A5.2 5.2 0 0 1 10.6 2.7Z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>',
      down: '<path d="m3.8 6.2 3.7 3.7 3.7-3.7" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>',
      right: '<path d="m6.2 3.8 3.7 3.7-3.7 3.7" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>',
      check: '<path d="m3.5 7.8 2.5 2.5 5-5.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'
      ,
      console: '<path d="M2.6 3.7h9.8a1 1 0 0 1 1 1v6.6a1 1 0 0 1-1 1H2.6a1 1 0 0 1-1-1V4.7a1 1 0 0 1 1-1Z" stroke="currentColor" stroke-width="1.1"/><path d="m4.4 6.1 1.8 1.8-1.8 1.8M7.7 9.9h2.9" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>',
      trash: '<path d="M3.7 4.6h7.6M5.4 4.6v-.9c0-.5.4-.9.9-.9h2.4c.5 0 .9.4.9.9v.9M5 6.3v4.2M8 6.3v4.2M11 4.6l-.4 6.3a1 1 0 0 1-1 .9H6.4a1 1 0 0 1-1-.9L5 4.6" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/>'
    };
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 15 15" fill="none" aria-hidden="true">' + (map[name] || map.file) + "</svg>";
  }

  function fileIcon(path) {
    const lower = String(path || "").toLowerCase();
    if (/\.(png|jpe?g|gif|webp|svg|ico)$/.test(lower)) return { type: "image", tint: "is-image" };
    if (/\.html?$/.test(lower)) return { type: "html", tint: "is-html" };
    if (/\.css$|\.scss$|\.sass$|\.less$|\.ts$|\.tsx$|\.js$|\.jsx$|\.json$|\.md$|\.php$|\.yml$|\.yaml$|\.xml$|\.txt$|config/.test(lower)) return { type: "code", tint: "is-code" };
    return { type: "file", tint: "is-file" };
  }

  function ensureStyle() {
    if (document.getElementById("builder-editor-enhanced-style")) return;
    const style = document.createElement("style");
    style.id = "builder-editor-enhanced-style";
    style.textContent = ".builder-editor-shell{grid-template-columns:350px minmax(0,1fr)}.builder-editor-sidebar{background:#151515}.builder-editor-main{display:grid;grid-template-columns:minmax(0,1fr) 388px;grid-template-rows:minmax(0,1fr);min-width:0;min-height:0;background:#090909}.builder-code-panel{min-width:0;border-right:1px solid rgba(255,255,255,.08);border-bottom:none}.builder-preview-panel{min-width:0;background:#0d0d0d}.builder-code-header{padding:0;justify-content:flex-start;overflow:auto;background:#111}.builder-code-tabs{display:flex;min-width:max-content}.builder-tab{display:inline-flex;align-items:center;gap:8px;height:42px;padding:0 16px;border-right:1px solid rgba(255,255,255,.08);cursor:pointer;color:#d1d5db;background:#151515;font-size:14px}.builder-tab.is-active{background:#1d1d1f;color:#fff}.builder-tab.preview-tab{font-weight:700}.builder-tab-close{width:18px;height:18px;border:none;background:transparent;color:rgba(255,255,255,.45);cursor:pointer;font-size:16px;line-height:1}.builder-tab-empty{height:42px;display:flex;align-items:center;padding:0 16px;color:rgba(255,255,255,.4)}.builder-code-empty{font-size:15px;background:#0d0d0d}.builder-code-editor{min-height:0;background:#111;overflow:auto}.builder-code-surface{display:grid;grid-template-columns:56px minmax(0,1fr);min-height:100%}.builder-code-gutter{padding:18px 10px 18px 0;background:#101010;border-right:1px solid rgba(255,255,255,.06);color:rgba(255,255,255,.28);font:13px/1.7 Consolas,'Courier New',monospace;text-align:right;user-select:none}.builder-code-gutter div{height:1.7em}.builder-code-layer{position:relative;min-height:100%}.builder-code-highlight,.builder-code-input{margin:0;min-height:100%;padding:18px 20px;font:13px/1.7 Consolas,'Courier New',monospace;tab-size:2;white-space:pre;overflow:hidden}.builder-code-highlight{pointer-events:none;color:#e5e7eb}.builder-code-input{position:absolute;inset:0;width:100%;height:100%;border:none;outline:none;resize:none;background:transparent;color:#e5e7eb;caret-color:#f8fafc}.builder-code-input::selection{background:rgba(59,130,246,.28)}.builder-code-token-tag{color:#7cc7ff}.builder-code-token-attr{color:#c084fc}.builder-code-token-string{color:#f59e0b}.builder-code-token-comment{color:#6aa84f;font-style:italic}.builder-code-token-keyword{color:#7aa2ff;font-weight:700}.builder-code-token-number{color:#f78c6c}.builder-code-token-function{color:#22d3ee}.builder-code-token-plain{color:#e5e7eb}.builder-code-token-operator{color:#f472b6}.builder-code-token-punctuation{color:#94a3b8}.builder-tool-spacer{flex:1}.builder-sidebar-content{position:relative}.builder-sidebar-pane{display:flex;flex-direction:column;min-height:0;flex:1}.builder-sidebar-pane.is-hidden{display:none}.builder-sidebar-link{width:100%;border:1px solid transparent;background:transparent;border-radius:10px;padding:8px 10px;display:flex;align-items:center;gap:10px;color:#fff;cursor:pointer}.builder-sidebar-link-icon{width:18px;height:18px;display:inline-flex;align-items:center;justify-content:center;color:#8b5cf6}.builder-sidebar-link[data-link='fonts'] .builder-sidebar-link-icon{color:#2dd4bf}.builder-sidebar-link[data-link='images'] .builder-sidebar-link-icon{color:#f472b6}.builder-sidebar-link[data-link='seo'] .builder-sidebar-link-icon{color:#60a5fa}.builder-tool-icon{cursor:pointer}.builder-tool-icon.active{background:rgba(37,99,235,.18);border-color:rgba(37,99,235,.35);color:#7db1ff}.builder-file-search{padding:16px 16px 14px;border-bottom:1px solid rgba(255,255,255,.06)}.builder-file-search input{height:36px}.builder-sidebar-section{padding:8px 16px 12px;border-bottom:1px solid rgba(255,255,255,.06)}.builder-file-tree{padding:12px;overflow:auto}.builder-tree-node{display:flex;flex-direction:column}.builder-tree-folder,.builder-tree-file{width:100%;display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;background:transparent;border:none;color:#d8d8d9;font-size:13px;text-align:left;cursor:pointer}.builder-tree-folder:hover,.builder-tree-file:hover{background:rgba(255,255,255,.05)}.builder-tree-file.is-active{background:#162349;color:#fff}.builder-tree-children{padding-left:14px}.builder-tree-arrow{width:12px;height:12px;display:inline-flex;align-items:center;justify-content:center;color:rgba(255,255,255,.55)}.builder-tree-icon{width:16px;height:16px;display:inline-flex;align-items:center;justify-content:center;color:#5ea2ff}.builder-tree-icon.is-folder{color:#60a5fa}.builder-tree-icon.is-html{color:#f59e0b}.builder-tree-icon.is-code{color:#c084fc}.builder-tree-icon.is-image{color:#f472b6}.builder-tree-icon.is-file{color:#d1d5db}.builder-tree-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.builder-search-panel{padding:16px 16px 10px}.builder-search-options{display:flex;gap:16px;font-size:12px;color:#fff}.builder-search-options label{display:flex;align-items:center;gap:8px;cursor:pointer}.builder-search-results{padding:10px 12px 14px;overflow:auto;flex:1}.builder-search-result{width:100%;text-align:left;padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.08);background:#171717;color:#fff;cursor:pointer;margin-bottom:10px}.builder-search-result-path{font-size:13px;font-weight:600;margin-bottom:6px}.builder-search-result-snippet{font-size:12px;line-height:1.5;color:rgba(255,255,255,.58)}.builder-search-empty,.builder-visual-empty,.builder-flow-empty{display:flex;flex:1;align-items:center;justify-content:center;flex-direction:column;text-align:center;padding:28px 18px;color:rgba(255,255,255,.62)}.builder-search-empty h4,.builder-visual-empty h4,.builder-flow-empty h4{font-size:15px;color:#fff;margin:10px 0 8px}.builder-search-empty p,.builder-visual-empty p,.builder-flow-empty p{font-size:13px;line-height:1.55;max-width:230px}.builder-sidebar-footer{padding:12px;border-top:1px solid rgba(255,255,255,.08)}.builder-footer-btn{height:76px}.builder-preview-tabbar{justify-content:space-between;padding:0 0 0 12px}.builder-preview-actions{gap:6px}.builder-preview-icon{position:relative;cursor:pointer}.builder-preview-icon-badge{position:absolute;top:-7px;right:-7px;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:#ef4444;color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center}.builder-editor-canvas{display:flex;align-items:flex-start;justify-content:center;overflow:auto;background:#071125;background-image:linear-gradient(rgba(59,130,246,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(59,130,246,.06) 1px,transparent 1px);background-size:40px 40px}.builder-preview-stage{width:100%;min-height:100%;display:flex;justify-content:center}.builder-preview-shell{width:100%;transition:max-width .18s ease}.builder-preview-shell.is-tablet{max-width:340px}.builder-preview-shell.is-mobile{max-width:230px}.builder-preview-frame{width:100%;min-height:calc(100vh - 140px);border:none;background:#fff}.builder-toast{position:absolute;left:50%;bottom:28px;transform:translateX(-50%);padding:15px 18px;border-radius:12px;background:#0b4120;border:1px solid rgba(16,185,129,.4);color:#d1fae5;display:flex;align-items:center;gap:10px;z-index:8;font-weight:600}.builder-toast.is-hidden,.builder-editor-status-note.is-hidden{display:none}@media (max-width:1280px){.builder-editor-main{grid-template-columns:minmax(0,1fr) 320px}}@media (max-width:980px){.builder-editor-shell{grid-template-columns:320px minmax(0,1fr)}.builder-editor-main{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(360px,1fr) 280px}.builder-code-panel{border-right:none;border-bottom:1px solid rgba(255,255,255,.08)}}";
    document.head.appendChild(style);
  }

  function ensureSidebarRefinement() {
    if (document.getElementById("builder-editor-sidebar-refinement")) return;
    const style = document.createElement("style");
    style.id = "builder-editor-sidebar-refinement";
    style.textContent = ".builder-editor-shell{grid-template-columns:348px minmax(0,1fr)}.builder-editor-sidebar{background:#161616;border-right:1px solid rgba(255,255,255,.07)}.builder-editor-toolbar{width:46px;padding:10px 0 8px;gap:10px;background:#151515;border-right:1px solid rgba(255,255,255,.06)}.builder-tool-icon{width:32px;height:32px;border-radius:9px;color:rgba(255,255,255,.58)}.builder-tool-icon.active{background:#1b2740;border-color:#284267;color:#8bb7ff;box-shadow:none}.builder-tool-spacer{min-height:0}.builder-sidebar-content{background:#171717}.builder-sidebar-panel{display:none}.builder-sidebar-section{padding:10px 0 8px;border-bottom:none;gap:0}.builder-sidebar-link{padding:10px 16px;border-radius:0;font-size:14px;font-weight:600;color:#f4f6fb;background:transparent;border:none;justify-content:flex-start;transition:background .16s ease,color .16s ease}.builder-sidebar-link:hover{background:rgba(255,255,255,.03);transform:none}.builder-sidebar-link-main{display:flex;align-items:center;gap:10px;min-width:0}.builder-sidebar-link-icon{width:18px;height:18px;display:inline-flex;align-items:center;justify-content:center;color:#8b5cf6}.builder-sidebar-link[data-link='fonts'] .builder-sidebar-link-icon{color:#2dd4bf}.builder-sidebar-link[data-link='images'] .builder-sidebar-link-icon{color:#f472b6}.builder-sidebar-link[data-link='seo'] .builder-sidebar-link-icon{color:#60a5fa}.builder-sidebar-link-label{display:flex;flex-direction:row;align-items:center;min-width:0}.builder-sidebar-link-label strong{font-size:14px;line-height:1.15;color:#fff;font-weight:600}.builder-sidebar-link-label span{display:none}.builder-sidebar-link-arrow{display:none}.builder-file-search{padding:8px 14px 4px}.builder-file-search input{height:38px;border-radius:9px;background:#222;border:1px solid rgba(255,255,255,.08);padding:0 14px;color:#eef2f7;box-shadow:none}.builder-file-search input::placeholder{color:rgba(255,255,255,.4)}.builder-sidebar-search-caption{padding:0 16px 8px;font-size:12px;line-height:1;color:rgba(255,255,255,.22);text-decoration:underline;text-decoration-color:rgba(255,255,255,.12);text-underline-offset:3px}.builder-sidebar-divider{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;margin:4px 14px 2px;padding:0 0 10px;border-bottom:1px solid rgba(255,255,255,.08)}.builder-sidebar-divider strong{align-self:flex-start;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.45)}.builder-sidebar-divider span{font-size:0;color:transparent;width:12px;height:12px;display:inline-flex;align-items:center;justify-content:center}.builder-sidebar-divider span::before{content:'';width:7px;height:7px;border-right:1.5px solid rgba(255,255,255,.34);border-bottom:1.5px solid rgba(255,255,255,.34);transform:rotate(45deg) translateY(-1px)}.builder-file-tree{padding:8px 10px 10px}.builder-tree-folder,.builder-tree-file{min-height:32px;padding-top:6px;padding-bottom:6px;border-radius:8px;font-size:13px;gap:8px}.builder-tree-folder{color:#e9edf4}.builder-tree-file{color:#eff2f8}.builder-tree-file:hover,.builder-tree-folder:hover{background:rgba(255,255,255,.04)}.builder-tree-file.is-active{background:#1b2740;color:#8db7ff}.builder-tree-children{padding-left:10px}.builder-tree-arrow{width:10px;height:10px;color:rgba(255,255,255,.52)}.builder-tree-icon{width:15px;height:15px}.builder-tree-icon.is-folder{color:#58a4ff}.builder-tree-icon.is-html{color:#f59e0b}.builder-tree-icon.is-code{color:#c084fc}.builder-tree-icon.is-image{color:#f472b6}.builder-tree-icon.is-file{color:#d1d5db}.builder-sidebar-footer{padding:12px 10px 12px;border-top:1px solid rgba(255,255,255,.08);display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;background:#171717}.builder-footer-btn{height:66px;border-radius:12px;background:#181818;border:1px solid rgba(255,255,255,.10);gap:6px;font-size:13px;font-weight:500}.builder-footer-btn:hover{background:#1d1d1d;border-color:rgba(255,255,255,.16)}.builder-footer-btn span:first-child{display:flex;align-items:center;justify-content:center;color:#fff}.builder-sidebar-pane[data-pane='files']{min-height:0}.builder-search-panel{padding:14px 14px 10px}.builder-search-results{padding:8px 10px 12px}.builder-search-result{border-radius:10px;background:#181818}.builder-search-empty,.builder-visual-empty,.builder-flow-empty{padding:28px 16px}.builder-tool-icon[data-settings-shortcut]{margin-bottom:4px}@media (max-width:980px){.builder-editor-shell{grid-template-columns:320px minmax(0,1fr)}}";
    document.head.appendChild(style);
  }

  function ensureTabPreviewLayout() {
    if (document.getElementById("builder-editor-tab-preview-layout")) return;
    const style = document.createElement("style");
    style.id = "builder-editor-tab-preview-layout";
    style.textContent = ".builder-editor-main{display:block!important}.builder-code-panel{height:100%;border-right:none!important;display:flex;flex-direction:column}.builder-preview-panel.builder-preview-docked{flex:1;min-height:0;border:none;background:#0b0d14}.builder-preview-panel.builder-preview-docked .builder-preview-tabbar{display:none}.builder-preview-panel.builder-preview-docked.builder-panel-hidden{display:none}.builder-code-empty.builder-panel-hidden,.builder-code-editor.builder-panel-hidden{display:none}.builder-code-panel .builder-preview-urlbar{padding:10px 12px;border-bottom:1px solid rgba(255,255,255,.08)}.builder-code-panel .builder-editor-canvas{flex:1;min-height:0;display:block;background:#071125}.builder-code-panel .builder-preview-stage{display:block;width:100%;min-height:100%}.builder-code-panel .builder-preview-shell{display:block;width:100%;max-width:none!important}.builder-code-panel .builder-preview-frame{display:block;width:100%;min-height:calc(100vh - 146px)}";
    document.head.appendChild(style);
  }

  function ensurePreviewConsoleStyle() {
    if (document.getElementById("builder-editor-preview-console-style")) return;
    const style = document.createElement("style");
    style.id = "builder-editor-preview-console-style";
    style.textContent = ".builder-code-panel.builder-console-open .builder-preview-panel{flex:1;min-height:0}.builder-console-panel{display:none;height:204px;border-top:1px solid rgba(255,255,255,.08);background:#111;flex:0 0 204px;min-height:204px}.builder-console-panel.is-open{display:flex;flex-direction:column}.builder-console-head{height:30px;min-height:30px;display:flex;align-items:center;justify-content:space-between;padding:0 10px 0 8px;border-bottom:1px solid rgba(255,255,255,.08);background:#141415}.builder-console-title{display:flex;align-items:center;gap:8px;color:#fff;font-size:12px;font-weight:600}.builder-console-title small{color:rgba(255,255,255,.28);font-size:11px;font-weight:500}.builder-console-tools{display:flex;align-items:center;gap:6px}.builder-console-btn{width:22px;height:22px;border:none;background:transparent;color:rgba(255,255,255,.38);display:inline-flex;align-items:center;justify-content:center;border-radius:6px;cursor:pointer}.builder-console-btn:hover{background:rgba(255,255,255,.05);color:#fff}.builder-console-list{flex:1;overflow:auto;background:#0f0f10}.builder-console-empty,.builder-console-row{padding:10px 12px;font:12px/1.5 Consolas,'Courier New',monospace}.builder-console-empty{color:rgba(255,255,255,.58)}.builder-console-row{border-bottom:1px solid rgba(255,255,255,.04);display:grid;grid-template-columns:14px minmax(0,1fr) auto;gap:10px;align-items:start;background:rgba(127,29,29,.14)}.builder-console-row.is-error{color:#ff7f7f}.builder-console-row.is-warning{color:#f5c76d;background:rgba(120,83,25,.14)}.builder-console-row.is-info{color:#8bc4ff;background:rgba(22,55,97,.18)}.builder-console-row:last-child{border-bottom:none}.builder-console-dot{width:9px;height:9px;border-radius:999px;margin-top:4px;background:currentColor;box-shadow:0 0 0 1px rgba(255,255,255,.08)}.builder-console-time{color:rgba(255,255,255,.24);font-size:10px;white-space:nowrap;align-self:center}.builder-preview-stage{padding:22px;box-sizing:border-box}.builder-preview-shell{width:100%;margin:0 auto;transition:max-width .18s ease,width .18s ease}.builder-preview-shell.is-desktop{max-width:100%;width:100%}.builder-preview-shell.is-tablet{max-width:820px;width:820px}.builder-preview-shell.is-mobile{max-width:390px;width:390px}.builder-preview-frame{display:block;width:100%;min-height:calc(100vh - 186px);border:none;background:#fff}.builder-preview-icon.is-console{font:700 14px/1 Consolas,'Courier New',monospace}.builder-preview-icon.is-console span{position:relative;top:-1px}.builder-preview-shell.is-mobile .builder-preview-frame{min-height:760px}.builder-preview-shell.is-tablet .builder-preview-frame{min-height:900px}@media (max-width:980px){.builder-preview-shell.is-tablet{width:min(820px,100%)}.builder-preview-shell.is-mobile{width:min(390px,100%)}}";
    document.head.appendChild(style);
  }

  function ensureBuilderChromeStyle() {
    if (document.getElementById("builder-editor-chrome-style")) return;
    const style = document.createElement("style");
    style.id = "builder-editor-chrome-style";
    style.textContent = ".builder-editor-sidebar{background:#151515}.builder-editor-toolbar{padding:8px 0 10px;gap:10px}.builder-tool-icon{width:32px;height:32px;border-radius:8px}.builder-sidebar-content{background:#171717}.builder-sidebar-section{padding:8px 0 8px;gap:0}.builder-sidebar-link{padding:11px 16px;border-radius:0;border:none;background:transparent;justify-content:flex-start;transition:background .16s ease,color .16s ease}.builder-sidebar-link:hover{background:rgba(255,255,255,.035);transform:none}.builder-sidebar-link-main{gap:10px}.builder-sidebar-link-label strong{font-size:14px;font-weight:600}.builder-file-search{padding:8px 14px 4px}.builder-file-search input{height:40px;border-radius:8px;background:#212121;border:1px solid rgba(255,255,255,.08)}.builder-sidebar-divider{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;margin:4px 14px 2px;padding:0 0 10px;border-bottom:1px solid rgba(255,255,255,.08)}.builder-sidebar-divider strong{align-self:flex-start;font-size:12px;letter-spacing:.04em;text-transform:none;color:rgba(255,255,255,.42)}.builder-sidebar-divider span{font-size:11px;color:rgba(255,255,255,.26)}.builder-file-tree{padding:8px 10px 10px}.builder-tree-folder,.builder-tree-file{min-height:31px;padding-top:6px;padding-bottom:6px;border-radius:6px}.builder-tree-file.is-active{background:#182544;color:#8db7ff}.builder-sidebar-footer{padding:12px 10px 12px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;background:#171717;border-top:1px solid rgba(255,255,255,.08)}.builder-footer-btn{height:66px;border-radius:8px;background:#181818;border:1px solid rgba(255,255,255,.10);gap:6px;font-size:13px;font-weight:500}.builder-footer-btn:hover{background:#1d1d1d;border-color:rgba(255,255,255,.16)}.builder-preview-loader{opacity:0;visibility:hidden;pointer-events:none;transition:opacity .28s ease,visibility .28s ease;background:radial-gradient(circle at 18% 16%,rgba(58,58,58,.16),transparent 30%),radial-gradient(circle at 84% 88%,rgba(95,95,95,.14),transparent 30%),linear-gradient(180deg,#111 0%,#0c0c0d 100%)}.builder-preview-loader.is-active{opacity:1;visibility:visible;pointer-events:auto}.builder-loader-mark{position:relative;overflow:hidden}.builder-loader-mark svg{animation:builderSpin 1.05s linear infinite}.builder-loader-mark::after{content:'';position:absolute;inset:-40%;background:linear-gradient(120deg,transparent 0%,rgba(255,255,255,.12) 40%,transparent 75%);animation:builderLoaderSweep 1.6s ease-in-out infinite}.builder-preview-loader h3{font-size:32px;letter-spacing:-.04em}.builder-preview-loader p{max-width:420px;text-align:center;line-height:1.7;color:rgba(255,255,255,.58)}.builder-console-panel{display:flex;flex-direction:column;overflow:hidden;max-height:0;min-height:0;height:auto;opacity:0;transform:translateY(14px);pointer-events:none;transition:max-height .28s ease,opacity .22s ease,transform .22s ease;border-top:1px solid rgba(255,255,255,.06);background:#0f0f10}.builder-console-panel.is-open{max-height:240px;min-height:240px;opacity:1;transform:translateY(0);pointer-events:auto}.builder-console-head{height:38px;min-height:38px;padding:0 12px 0 10px;background:#111214}.builder-console-title{gap:10px;font-size:13px}.builder-console-title small{font-size:11px}.builder-console-list{background:#0b0b0c}.builder-console-empty{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:rgba(255,255,255,.34);font:12px/1.6 Consolas,'Courier New',monospace}.builder-console-empty small{font-size:11px;color:rgba(255,255,255,.22)}.builder-console-row{grid-template-columns:12px minmax(0,1fr) auto;padding:12px 14px;background:#111}.builder-console-row.is-error{background:rgba(127,29,29,.24)}.builder-console-row.is-warning{background:rgba(120,83,25,.18)}.builder-console-row.is-info{background:rgba(22,55,97,.18)}.builder-console-copy{display:grid;gap:5px}.builder-console-copy small{color:rgba(255,255,255,.34);font-size:10px;text-transform:uppercase;letter-spacing:.08em}.builder-preview-icon{width:32px;height:32px;border-radius:8px;transition:background .18s ease,border-color .18s ease,transform .18s ease}.builder-preview-icon:hover{transform:translateY(-1px);border-color:rgba(255,255,255,.18)}.builder-preview-icon.is-console{font:700 13px/1 Consolas,'Courier New',monospace}.builder-preview-icon.is-console span{top:0}.builder-floating-card{position:absolute;top:14px;right:16px;width:min(360px,calc(100% - 32px));border-radius:6px;border:1px solid rgba(255,255,255,.1);background:rgba(20,20,22,.98);box-shadow:0 28px 60px rgba(0,0,0,.46);padding:14px;z-index:12;opacity:0;transform:translateY(-10px) scale(.98);pointer-events:none;transition:opacity .22s ease,transform .22s ease}.builder-floating-card.is-open{opacity:1;transform:translateY(0) scale(1);pointer-events:auto}.builder-floating-card-row{display:flex;align-items:flex-start;gap:14px}.builder-floating-card-row strong{display:block;color:#fff;font-size:28px;letter-spacing:-.04em}.builder-publish-menu .builder-floating-card-row strong,.builder-publish-progress .builder-floating-card-row strong,.builder-publish-success .builder-floating-card-row strong{font-size:24px}.builder-floating-card-row span{display:block;margin-top:4px;color:rgba(255,255,255,.58);font-size:14px;line-height:1.5}.builder-floating-card-icon{width:52px;height:52px;border-radius:6px;background:rgba(37,99,235,.18);border:1px solid rgba(76,124,231,.24);display:grid;place-items:center;color:#8fb7ff;flex:0 0 auto}.builder-floating-card-icon.is-spinning svg{animation:builderSpin 1s linear infinite}.builder-floating-card-icon.is-success{background:rgba(16,185,129,.16);border-color:rgba(16,185,129,.28);color:#6ee7b7}.builder-floating-card-actions{display:flex;gap:12px;margin-top:16px}.builder-floating-card-actions .builder-btn-secondary,.builder-floating-card-actions .builder-btn-primary{flex:1;justify-content:center;border-radius:6px}.builder-publish-steps{display:grid;gap:8px;margin-top:16px}.builder-publish-step{display:grid;grid-template-columns:16px minmax(0,1fr);gap:10px;align-items:center;color:rgba(255,255,255,.52);font-size:14px;font-weight:600}.builder-publish-step.is-active,.builder-publish-step.is-done{color:#fff}.builder-publish-step.is-done{color:#5ee7b1}.builder-publish-step-dot{width:10px;height:10px;border-radius:999px;border:2px solid currentColor}.builder-publish-step.is-active .builder-publish-step-dot{background:#60a5fa;border-color:#60a5fa;box-shadow:0 0 0 4px rgba(96,165,250,.15)}.builder-publish-log{margin-top:16px;border:1px solid rgba(255,255,255,.08);border-radius:6px;background:#0f1012;min-height:136px;max-height:196px;overflow:auto;padding:12px;font:12px/1.6 Consolas,'Courier New',monospace;color:#cfd6e4;white-space:pre-wrap}.builder-success-link{display:flex;align-items:center;justify-content:space-between;gap:12px;height:48px;margin-top:16px;padding:0 14px;border-radius:6px;border:1px solid rgba(255,255,255,.1);background:#17181b;color:#fff;text-decoration:none;font:600 14px 'Inter',sans-serif}.builder-success-link::after{content:'↗';font-size:16px;color:rgba(255,255,255,.72)}.builder-success-link:hover{border-color:rgba(255,255,255,.18);background:#1b1d21}.builder-toast{display:flex;align-items:center;gap:10px;min-width:320px;max-width:min(520px,calc(100% - 32px));padding:16px 18px;border-radius:6px;box-shadow:0 20px 46px rgba(0,0,0,.34);opacity:0;transform:translate(-50%,12px);pointer-events:none;transition:opacity .22s ease,transform .22s ease}.builder-toast.is-open{opacity:1;transform:translate(-50%,0);pointer-events:auto}.builder-toast-dark{background:#0f1012;border:1px solid rgba(255,255,255,.12);color:#fff}.builder-toast-dark svg{animation:builderSpin 1s linear infinite}.builder-toast svg{flex:0 0 auto}.builder-preview-stage{padding:0;box-sizing:border-box;display:flex;justify-content:center;align-items:flex-start;background:#0d0d0d;background-image:linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px);background-size:40px 40px}.builder-preview-stage.is-desktop{padding:0;background:#0b0b0b;background-image:none}.builder-preview-frame{background:#050505}.builder-preview-shell.is-mobile{max-width:398px;width:398px}.builder-preview-shell.is-tablet{max-width:860px;width:860px}@keyframes builderLoaderSweep{0%{transform:translateX(-120%) skewX(-18deg)}100%{transform:translateX(140%) skewX(-18deg)}}";
    document.head.appendChild(style);
  }

  function ensureSettingsModalStyle() {
    if (document.getElementById("builder-editor-settings-style")) return;
    const style = document.createElement("style");
    style.id = "builder-editor-settings-style";
    style.textContent = ".builder-settings-root{position:fixed;inset:0;z-index:520;background:rgba(2,6,12,.78);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:24px;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .22s ease,visibility .22s ease}.builder-settings-root.is-open{opacity:1;visibility:visible;pointer-events:auto}.builder-settings-window{width:min(100%,1260px);height:min(88vh,820px);background:#161616;border:1px solid #242424;border-radius:8px;overflow:hidden;box-shadow:0 28px 80px rgba(0,0,0,.45);display:grid;grid-template-columns:300px minmax(0,1fr)}.builder-settings-nav{background:#111;display:flex;flex-direction:column;border-right:1px solid #2a2a2a}.builder-settings-nav-head{padding:26px 24px 18px;color:#fff;font-size:16px;font-weight:700}.builder-settings-nav-list{padding:0 16px 16px;display:grid;gap:8px}.builder-settings-nav-btn{height:42px;border:none;border-radius:8px;background:transparent;color:#d7d9df;font:600 14px 'Inter',sans-serif;display:flex;align-items:center;gap:12px;padding:0 16px;text-align:left;cursor:pointer;transition:background .18s ease,color .18s ease}.builder-settings-nav-btn:hover{background:#1a1a1a;color:#fff}.builder-settings-nav-btn.is-active{background:#1d1d1d;color:#fff}.builder-settings-nav-foot{margin-top:auto;padding:18px 24px 26px;color:rgba(255,255,255,.5);font-size:13px}.builder-settings-body{display:flex;flex-direction:column;min-width:0}.builder-settings-head{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:22px 24px;border-bottom:1px solid #2a2a2a}.builder-settings-head-title{font-size:16px;font-weight:700;color:#fff}.builder-settings-close{width:34px;height:34px;border-radius:8px;border:none;background:transparent;color:#c3c3c3;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}.builder-settings-close:hover{background:rgba(255,255,255,.05);color:#fff}.builder-settings-scroll{flex:1;overflow:auto;padding:24px 22px 26px}.builder-settings-panel-enter{animation:builderSettingsPanelIn .22s cubic-bezier(.22,.8,.28,1)}@keyframes builderSettingsPanelIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}.builder-settings-page-title{font-size:18px;font-weight:700;color:#fff;margin-bottom:8px}.builder-settings-page-copy{color:#9da6b2;font-size:14px;line-height:1.55;margin-bottom:24px}.builder-settings-grid{display:grid;gap:16px}.builder-settings-card{background:#1a1a1a;border:1px solid #2b2b2b;border-radius:8px;padding:18px}.builder-settings-card.is-empty{min-height:240px;display:flex;align-items:center;justify-content:center;text-align:center}.builder-settings-empty-title{color:#fff;font-size:18px;font-weight:700;margin:10px 0 6px}.builder-settings-empty-copy{color:#9198a3;max-width:420px;line-height:1.6}.builder-settings-field{display:grid;gap:10px;margin-bottom:18px}.builder-settings-field:last-child{margin-bottom:0}.builder-settings-label{font-size:14px;font-weight:600;color:#fff}.builder-settings-hint{font-size:12px;color:#808793;line-height:1.5}.builder-settings-input,.builder-settings-textarea,.builder-settings-select{width:100%;border:1px solid #343434;background:#252525;color:#fff;border-radius:8px;outline:none;font:500 14px 'Inter',sans-serif}.builder-settings-input,.builder-settings-select{height:42px;padding:0 14px}.builder-settings-textarea{min-height:120px;padding:12px 14px;resize:vertical}.builder-settings-input:focus,.builder-settings-textarea:focus,.builder-settings-select:focus{border-color:#3c6cf0;box-shadow:0 0 0 3px rgba(60,108,240,.14)}.builder-settings-inline{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.builder-settings-btn{height:38px;padding:0 16px;border-radius:8px;border:1px solid #353535;background:#1f1f1f;color:#fff;font:600 13px 'Inter',sans-serif;cursor:pointer}.builder-settings-btn:hover{background:#252525}.builder-settings-btn.primary{background:#2563eb;border-color:#2563eb}.builder-settings-btn.primary:hover{background:#2d6df5}.builder-settings-tabs{display:flex;gap:28px;border-bottom:1px solid #2b2b2b;margin-bottom:24px}.builder-settings-tab{display:inline-flex;align-items:center;gap:8px;padding:0 0 13px;border:none;border-bottom:2px solid transparent;background:transparent;color:#c7cbd3;font:600 13px 'Inter',sans-serif;cursor:pointer}.builder-settings-tab.is-active{color:#5a92ff;border-bottom-color:#3c6cf0}.builder-settings-tab:hover{color:#fff}.builder-settings-preview-card{background:#171717;border:1px solid #2b2b2b;border-radius:8px;padding:18px}.builder-settings-search-preview-title{color:#cfcfcf;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin-bottom:16px}.builder-settings-search-preview-link{color:#4f83ff;font-size:28px;line-height:1.2;margin-bottom:10px}.builder-settings-search-preview-url{color:#6f7580;font-size:13px;margin-bottom:8px}.builder-settings-search-preview-copy{color:#b8bec7;font-size:14px;line-height:1.5}.builder-settings-two-col{display:grid;grid-template-columns:minmax(0,1.25fr) 290px;gap:24px}.builder-settings-theme-swatches{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:14px;margin-bottom:20px}.builder-settings-swatch{border:1px solid #2f2f2f;border-radius:8px;background:#1b1b1b;padding:14px 10px;display:grid;justify-items:center;gap:10px;cursor:pointer;transition:border-color .18s ease,transform .18s ease}.builder-settings-swatch:hover{transform:translateY(-1px);border-color:#4a4a4a}.builder-settings-swatch.is-active{border-color:#3c6cf0;box-shadow:inset 0 0 0 1px rgba(60,108,240,.45)}.builder-settings-swatch-dot{width:32px;height:32px;border-radius:999px;border:1px solid rgba(255,255,255,.08)}.builder-settings-swatch span{font-size:12px;color:#c6cbd4}.builder-settings-color-grid{display:grid;gap:12px}.builder-settings-color-row{display:grid;grid-template-columns:124px minmax(0,1fr);gap:14px;align-items:center;padding:14px 16px;background:#181818;border:1px solid #2b2b2b;border-radius:8px}.builder-settings-color-chip{height:42px;border-radius:8px;border:1px solid #383838;display:flex;align-items:center;justify-content:center;font:700 13px 'Inter',sans-serif;color:#fff}.builder-settings-color-meta strong{display:block;color:#fff;font-size:15px;margin-bottom:4px}.builder-settings-color-meta span{display:block;color:#8f96a1;font-size:12px}.builder-settings-appearance-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.builder-settings-choice{border:1px solid #313131;border-radius:8px;background:#171717;padding:18px;display:grid;justify-items:center;gap:14px;cursor:pointer}.builder-settings-choice.is-active{border-color:#3c6cf0;box-shadow:inset 0 0 0 1px rgba(60,108,240,.36);background:#1a2233}.builder-settings-choice-icon{width:46px;height:46px;border-radius:999px;background:rgba(59,130,246,.14);display:flex;align-items:center;justify-content:center;color:#8db7ff}.builder-settings-choice strong{color:#fff;font-size:15px}.builder-settings-env-row{display:grid;grid-template-columns:minmax(160px,.8fr) minmax(0,1fr) 40px;gap:10px;align-items:center;margin-bottom:10px}.builder-settings-icon-btn{width:40px;height:40px;border-radius:8px;border:1px solid #353535;background:#1f1f1f;color:#d5d5d5;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}.builder-settings-icon-btn:hover{background:#252525}.builder-settings-checks{display:grid;gap:12px}.builder-settings-check{display:flex;align-items:flex-start;gap:12px;color:#d6d9e0}.builder-settings-check input{margin-top:4px;accent-color:#2563eb}.builder-settings-check strong{display:block;color:#fff;font-size:14px;margin-bottom:3px}.builder-settings-check span{display:block;color:#8a909b;font-size:12px;line-height:1.5}.builder-settings-code-preview{margin-top:18px;border:1px solid #2b2b2b;border-radius:8px;background:#101010;padding:16px;color:#e5e7eb;font:13px/1.65 Consolas,'Courier New',monospace;white-space:pre}.builder-settings-callout{padding:18px;border-radius:8px;border:1px solid rgba(245,158,11,.3);background:rgba(90,58,15,.26);color:#f7cd77;line-height:1.6;margin-bottom:16px}.builder-settings-callout strong{display:block;color:#ffde9c;margin-bottom:6px}.builder-settings-placeholder-graphic{width:56px;height:56px;border-radius:14px;margin:0 auto;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06);display:flex;align-items:center;justify-content:center;color:#818895}@media (max-width:1024px){.builder-settings-window{grid-template-columns:260px minmax(0,1fr)}.builder-settings-two-col{grid-template-columns:1fr}.builder-settings-theme-swatches{grid-template-columns:repeat(4,minmax(0,1fr))}}@media (max-width:760px){.builder-settings-root{padding:10px}.builder-settings-window{height:min(92vh,920px);grid-template-columns:1fr}.builder-settings-nav{display:none}.builder-settings-scroll{padding:22px 18px 26px}.builder-settings-appearance-grid,.builder-settings-theme-swatches{grid-template-columns:repeat(2,minmax(0,1fr))}.builder-settings-color-row{grid-template-columns:1fr}.builder-settings-env-row{grid-template-columns:1fr}}";
    document.head.appendChild(style);
  }

  function ensureSettingsModal() {
    if (document.getElementById("builder-settings-root")) return;
    const root = document.createElement("div");
    root.id = "builder-settings-root";
    root.className = "builder-settings-root";
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = '<div class="builder-settings-window" role="dialog" aria-modal="true" aria-labelledby="builder-settings-window-title"><aside class="builder-settings-nav"><div class="builder-settings-nav-head">Settings</div><div id="builder-settings-nav-list" class="builder-settings-nav-list"></div><div class="builder-settings-nav-foot">Documentation</div></aside><section class="builder-settings-body"><div class="builder-settings-head"><div id="builder-settings-window-title" class="builder-settings-head-title">Settings</div><button id="builder-settings-close" class="builder-settings-close" type="button" aria-label="Close">' + icon("close", 18) + '</button></div><div id="builder-settings-scroll" class="builder-settings-scroll"></div></section></div>';
    document.body.appendChild(root);
    el.settingsRoot = root;
    el.settingsNavList = $("builder-settings-nav-list");
    el.settingsScroll = $("builder-settings-scroll");
    el.settingsClose = $("builder-settings-close");
    root.addEventListener("click", event => { if (event.target === root) closeSettingsModal(); });
    el.settingsClose.addEventListener("click", closeSettingsModal);
  }

  function closeSettingsModal() {
    if (!el.settingsRoot) return;
    el.settingsRoot.classList.remove("is-open");
    el.settingsRoot.setAttribute("aria-hidden", "true");
  }

  function getProjectSettingsState() {
    if (!state.project) return mergeProjectSettings();
    state.project.settings = mergeProjectSettings(state.project.settings);
    if (!state.project.settings.general.storeName) state.project.settings.general.storeName = state.store && state.store.name || "";
    return state.project.settings;
  }

  function settingsNavItems() {
    return [
      { key: "general", label: "General", icon: "gear" },
      { key: "seo", label: "SEO", icon: "globe" },
      { key: "theme", label: "Theme", icon: "palette" },
      { key: "appearance", label: "Appearance", icon: "desktop" },
      { key: "images", label: "Images", icon: "image" },
      { key: "environment", label: "Environment", icon: "code" },
      { key: "backups", label: "Backups", icon: "refresh" },
      { key: "editor", label: "Editor", icon: "file" },
      { key: "ai", label: "AI (Clypex)", icon: "sparkles" }
    ];
  }

  function renderEmptySettingsState(iconName, title, copy) {
    return '<div class="builder-settings-card is-empty"><div><div class="builder-settings-placeholder-graphic">' + icon(iconName, 26) + '</div><div class="builder-settings-empty-title">' + title + '</div><div class="builder-settings-empty-copy">' + copy + '</div></div></div>';
  }

  function renderSettingsSection(settings) {
    const section = state.settingsSection;
    if (section === "general") {
      return '<div class="builder-settings-page-title">General</div><div class="builder-settings-page-copy">Manage the main store details for this builder project.</div><div class="builder-settings-grid"><div class="builder-settings-card"><div class="builder-settings-field"><label class="builder-settings-label" for="builder-setting-store-name">Store Name</label><div class="builder-settings-inline"><input id="builder-setting-store-name" class="builder-settings-input" type="text" value="' + escapeHtml(settings.general.storeName || state.store.name || "") + '" placeholder="Store name"/><button id="builder-settings-save-general" class="builder-settings-btn primary" type="button">Save</button></div></div><div class="builder-settings-field"><label class="builder-settings-label">Store ID</label><input class="builder-settings-input" type="text" value="' + escapeHtml(state.store.id) + '" readonly/></div><div class="builder-settings-field"><label class="builder-settings-label">Last Updated</label><input class="builder-settings-input" type="text" value="' + escapeHtml(new Date(state.project.updatedAt || Date.now()).toLocaleString("en-US")) + '" readonly/></div></div></div>';
    }
    if (section === "seo") {
      const seoTab = state.settingsInnerTab.seo || "global";
      const title = settings.seo.title || state.store.name || "Page Title";
      const description = settings.seo.description || "This is how your page description will appear in search results.";
      if (seoTab === "favicon") {
        return '<div class="builder-settings-page-title">SEO</div><div class="builder-settings-page-copy">Manage SEO settings, search snippets, and page overrides for this project.</div><div class="builder-settings-tabs"><button class="builder-settings-tab" type="button" data-settings-tab="seo:global">' + icon("globe", 15) + '<span>Global</span></button><button class="builder-settings-tab is-active" type="button" data-settings-tab="seo:favicon">' + icon("image", 15) + '<span>Favicon</span></button><button class="builder-settings-tab" type="button" data-settings-tab="seo:pages">' + icon("file", 15) + '<span>Page Overrides</span></button></div>' + renderEmptySettingsState("image", "Favicon manager is empty", "This section is ready for wiring, but intentionally left empty for now.");
      }
      if (seoTab === "pages") {
        return '<div class="builder-settings-page-title">SEO</div><div class="builder-settings-page-copy">Manage SEO settings, search snippets, and page overrides for this project.</div><div class="builder-settings-tabs"><button class="builder-settings-tab" type="button" data-settings-tab="seo:global">' + icon("globe", 15) + '<span>Global</span></button><button class="builder-settings-tab" type="button" data-settings-tab="seo:favicon">' + icon("image", 15) + '<span>Favicon</span></button><button class="builder-settings-tab is-active" type="button" data-settings-tab="seo:pages">' + icon("file", 15) + '<span>Page Overrides</span></button></div><div class="builder-settings-card"><div class="builder-settings-inline" style="justify-content:space-between;margin-bottom:16px"><div class="builder-settings-hint" style="font-size:14px;color:#a0a6af">Customize SEO settings for specific pages.</div><button class="builder-settings-btn" type="button">Add Page</button></div><div class="builder-settings-card" style="padding:0;background:#171717"><div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 110px;padding:14px 18px;border-bottom:1px solid #2a2a2a;color:#7e8590;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase"><div>Path</div><div>Title</div><div>Actions</div></div><div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 110px;padding:16px 18px;border-bottom:1px solid #2a2a2a;color:#d8dbe0"><div>/product?id=</div><div>Product Details (Dynamic)</div><div>Locked</div></div><div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 110px;padding:16px 18px;color:#d8dbe0"><div>/category?id=</div><div>Category Details (Dynamic)</div><div>Locked</div></div></div></div>';
      }
      return '<div class="builder-settings-page-title">SEO</div><div class="builder-settings-page-copy">Manage SEO settings, search snippets, and page overrides for this project.</div><div class="builder-settings-tabs"><button class="builder-settings-tab is-active" type="button" data-settings-tab="seo:global">' + icon("globe", 15) + '<span>Global</span></button><button class="builder-settings-tab" type="button" data-settings-tab="seo:favicon">' + icon("image", 15) + '<span>Favicon</span></button><button class="builder-settings-tab" type="button" data-settings-tab="seo:pages">' + icon("file", 15) + '<span>Page Overrides</span></button></div><div class="builder-settings-two-col"><div class="builder-settings-grid"><div class="builder-settings-card"><div class="builder-settings-field"><label class="builder-settings-label" for="builder-seo-title">Default Title</label><input id="builder-seo-title" class="builder-settings-input" type="text" value="' + escapeHtml(settings.seo.title) + '" placeholder="Enter default page title"/></div><div class="builder-settings-field"><label class="builder-settings-label" for="builder-seo-description">Default Description</label><textarea id="builder-seo-description" class="builder-settings-textarea" placeholder="Enter default meta description">' + escapeHtml(settings.seo.description) + '</textarea></div><div class="builder-settings-field"><label class="builder-settings-label" for="builder-seo-og">Default OG Image URL</label><input id="builder-seo-og" class="builder-settings-input" type="text" value="' + escapeHtml(settings.seo.ogImage) + '" placeholder="Enter default Open Graph image URL"/></div><button id="builder-seo-save" class="builder-settings-btn primary" type="button">Save Changes</button></div></div><div class="builder-settings-grid"><div class="builder-settings-preview-card"><div class="builder-settings-search-preview-title">Search Engine Preview</div><div class="builder-settings-search-preview-url">https://mysite.myclypex.store</div><div class="builder-settings-search-preview-link">' + escapeHtml(title) + '</div><div class="builder-settings-search-preview-copy">' + escapeHtml(description) + '</div></div></div></div>';
    }
    if (section === "theme") {
      const themeTab = state.settingsInnerTab.theme || "colors";
      const swatches = [["Slate", "#64748b"], ["Gray", "#6b7280"], ["Zinc", "#71717a"], ["Neutral", "#737373"], ["Stone", "#78716c"], ["Red", "#ef4444"], ["Orange", "#f97316"], ["Amber", "#f59e0b"], ["Yellow", "#eab308"], ["Lime", "#84cc16"], ["Green", "#22c55e"], ["Emerald", "#10b981"], ["Teal", "#14b8a6"], ["Cyan", "#06b6d4"], ["Sky", "#0ea5e9"], ["Blue", "#3b82f6"], ["Indigo", "#6366f1"], ["Violet", "#8b5cf6"]];
      if (themeTab === "fonts") {
        return '<div class="builder-settings-page-title">Theme</div><div class="builder-settings-page-copy">Customize colors and fonts for your project.</div><div class="builder-settings-tabs"><button class="builder-settings-tab" type="button" data-settings-tab="theme:colors">' + icon("palette", 15) + '<span>Colors</span></button><button class="builder-settings-tab is-active" type="button" data-settings-tab="theme:fonts">' + icon("font", 15) + '<span>Fonts</span></button></div>' + renderEmptySettingsState("font", "Fonts is empty", "This tab is intentionally empty for now, as requested.");
      }
      return '<div class="builder-settings-page-title">Theme</div><div class="builder-settings-page-copy">Customize colors and fonts for your project.</div><div class="builder-settings-tabs"><button class="builder-settings-tab is-active" type="button" data-settings-tab="theme:colors">' + icon("palette", 15) + '<span>Colors</span></button><button class="builder-settings-tab" type="button" data-settings-tab="theme:fonts">' + icon("font", 15) + '<span>Fonts</span></button></div><div class="builder-settings-card"><div class="builder-settings-theme-swatches">' + swatches.map(item => '<button class="builder-settings-swatch' + (String(settings.theme.accent).toLowerCase() === item[1] ? ' is-active' : '') + '" type="button" data-theme-accent="' + item[1] + '"><span class="builder-settings-swatch-dot" style="background:' + item[1] + '"></span><span>' + item[0] + '</span></button>').join("") + '</div><div class="builder-settings-color-grid"><div class="builder-settings-color-row"><div class="builder-settings-color-chip" style="background:' + escapeHtml(settings.theme.background) + '">' + escapeHtml(settings.theme.background) + '</div><div class="builder-settings-color-meta"><strong>Background</strong><span>Main editor and panel backdrop.</span></div></div><div class="builder-settings-color-row"><div class="builder-settings-color-chip" style="background:' + escapeHtml(settings.theme.panel) + '">' + escapeHtml(settings.theme.panel) + '</div><div class="builder-settings-color-meta"><strong>Panel</strong><span>Surface color for cards and settings.</span></div></div><div class="builder-settings-color-row"><div class="builder-settings-color-chip" style="background:' + escapeHtml(settings.theme.accent) + '">' + escapeHtml(settings.theme.accent) + '</div><div class="builder-settings-color-meta"><strong>Primary Accent</strong><span>Used for active states and actions.</span></div></div><div class="builder-settings-color-row"><div class="builder-settings-color-chip" style="background:' + escapeHtml(settings.theme.text) + ';color:#111">' + escapeHtml(settings.theme.text) + '</div><div class="builder-settings-color-meta"><strong>Text</strong><span>Primary light text color.</span></div></div></div></div>';
    }
    if (section === "appearance") {
      const mode = settings.appearance.mode || "system";
      return '<div class="builder-settings-page-title">Appearance</div><div class="builder-settings-page-copy">Customize the appearance of the application.</div><div class="builder-settings-appearance-grid">' + [["light", "Light", "globe"], ["dark", "Dark", "moon"], ["system", "System", "desktop"]].map(item => '<button class="builder-settings-choice' + (mode === item[0] ? ' is-active' : '') + '" type="button" data-appearance-mode="' + item[0] + '"><span class="builder-settings-choice-icon">' + icon(item[2], 18) + '</span><strong>' + item[1] + '</strong></button>').join("") + '</div>';
    }
    if (section === "images") return '<div class="builder-settings-page-title">Images</div><div class="builder-settings-page-copy">Manage image assets for your project.</div>' + renderEmptySettingsState("image", "Images is empty", "This page is intentionally left empty for now.");
    if (section === "environment") {
      const vars = settings.environment.vars.length ? settings.environment.vars : [{ key: "", value: "" }];
      return '<div class="builder-settings-page-title">Environment Variables</div><div class="builder-settings-page-copy">Configure build-time environment variables for this project.</div><div class="builder-settings-callout"><strong>Important</strong>Environment variables are only available during build time. Do not store secrets here that should not be exposed in the build output.</div><div class="builder-settings-card"><div id="builder-settings-env-list">' + vars.map((item, index) => '<div class="builder-settings-env-row"><input class="builder-settings-input" data-env-key="' + index + '" type="text" value="' + escapeHtml(item.key) + '" placeholder="VARIABLE_NAME"/><input class="builder-settings-input" data-env-value="' + index + '" type="text" value="' + escapeHtml(item.value) + '" placeholder="Value"/><button class="builder-settings-icon-btn" data-env-remove="' + index + '" type="button">' + icon("close", 16) + '</button></div>').join("") + '</div><div class="builder-settings-inline" style="margin-top:8px"><button id="builder-settings-add-env" class="builder-settings-btn primary" type="button">Add Variable</button></div></div>';
    }
    if (section === "backups") return '<div class="builder-settings-page-title">Backups</div><div class="builder-settings-page-copy">Manage store backups and restore points.</div>' + renderEmptySettingsState("refresh", "Backups is empty", "This page is intentionally left empty for now.");
    if (section === "editor") {
      const editorSettings = settings.editor;
      return '<div class="builder-settings-page-title">Editor</div><div class="builder-settings-page-copy">Customize the code editor appearance and behavior.</div><div class="builder-settings-grid"><div class="builder-settings-card"><div class="builder-settings-field"><label class="builder-settings-label" for="builder-editor-font-size-setting">Font size</label><select id="builder-editor-font-size-setting" class="builder-settings-select">' + [12, 13, 14, 15, 16].map(size => '<option value="' + size + '"' + (Number(editorSettings.fontSize) === size ? ' selected' : '') + '>' + size + 'px</option>').join("") + '</select></div><div class="builder-settings-field"><label class="builder-settings-label" for="builder-editor-tab-size-setting">Tab size</label><select id="builder-editor-tab-size-setting" class="builder-settings-select">' + [2, 4, 6, 8].map(size => '<option value="' + size + '"' + (Number(editorSettings.tabSize) === size ? ' selected' : '') + '>' + size + ' spaces</option>').join("") + '</select></div><div class="builder-settings-checks"><label class="builder-settings-check"><input id="builder-editor-auto-save-setting" type="checkbox"' + (editorSettings.autoSave ? ' checked' : '') + '/><span><strong>Auto-save</strong><span>Automatically save files after you stop typing.</span></span></label><label class="builder-settings-check"><input id="builder-editor-word-wrap-setting" type="checkbox"' + (editorSettings.wordWrap ? ' checked' : '') + '/><span><strong>Word wrap</strong><span>Wrap long lines to fit editor width.</span></span></label><label class="builder-settings-check"><input id="builder-editor-line-numbers-setting" type="checkbox"' + (editorSettings.lineNumbers ? ' checked' : '') + '/><span><strong>Show line numbers</strong><span>Display line numbers in the editor gutter.</span></span></label><label class="builder-settings-check"><input id="builder-editor-breadcrumbs-setting" type="checkbox"' + (editorSettings.breadcrumbs ? ' checked' : '') + '/><span><strong>Show breadcrumbs</strong><span>Reserved for the future breadcrumb bar.</span></span></label></div><div class="builder-settings-code-preview">function hello(name) {\n  console.log(`Hello, ${name}!`);\n  return true;\n}</div></div></div>';
    }
    return '<div class="builder-settings-page-title">AI (Clypex)</div><div class="builder-settings-page-copy">Builder assistant settings are ready for the next iteration.</div><div class="builder-settings-card"><div class="builder-settings-hint" style="font-size:14px;color:#a8afb8">AI controls are reserved for the next pass. The modal and navigation are wired and working.</div></div>';
  }

  function renderSettingsModal() {
    const settings = getProjectSettingsState();
    el.settingsNavList.innerHTML = settingsNavItems().map(item => '<button class="builder-settings-nav-btn' + (item.key === state.settingsSection ? ' is-active' : '') + '" data-settings-nav="' + item.key + '" type="button">' + icon(item.icon, 16) + '<span>' + item.label + '</span></button>').join("");
    el.settingsNavList.querySelectorAll("[data-settings-nav]").forEach(button => button.addEventListener("click", () => {
      state.settingsSection = button.getAttribute("data-settings-nav") || "general";
      renderSettingsModal();
    }));
    el.settingsScroll.innerHTML = '<div class="builder-settings-panel-enter">' + renderSettingsSection(settings) + "</div>";
    bindSettingsSection();
  }

  function openSettingsModal(section, innerTab) {
    if (!state.project) return;
    ensureSettingsModal();
    state.settingsSection = SETTINGS_SECTIONS.includes(section) ? section : "general";
    if (innerTab) {
      if (state.settingsSection === "seo") state.settingsInnerTab.seo = innerTab;
      if (state.settingsSection === "theme") state.settingsInnerTab.theme = innerTab;
    }
    renderSettingsModal();
    el.settingsRoot.classList.add("is-open");
    el.settingsRoot.setAttribute("aria-hidden", "false");
    if (el.settingsRoot) {
      void el.settingsRoot.offsetWidth;
      requestAnimationFrame(() => {
        renderSettingsModal();
        if (el.settingsScroll) el.settingsScroll.scrollTop = 0;
      });
    }
  }

  function applyEditorPreferences() {
    const editorSettings = getProjectSettingsState().editor;
    const surface = el.codeEditor && el.codeEditor.querySelector(".builder-code-surface");
    if (el.codeTextarea) {
      el.codeTextarea.style.fontSize = Number(editorSettings.fontSize || 13) + "px";
      el.codeTextarea.style.tabSize = String(editorSettings.tabSize || 2);
      el.codeTextarea.style.whiteSpace = editorSettings.wordWrap ? "pre-wrap" : "pre";
      el.codeTextarea.style.wordBreak = editorSettings.wordWrap ? "break-word" : "normal";
    }
    if (el.codeHighlight) {
      el.codeHighlight.style.fontSize = Number(editorSettings.fontSize || 13) + "px";
      el.codeHighlight.style.tabSize = String(editorSettings.tabSize || 2);
      el.codeHighlight.style.whiteSpace = editorSettings.wordWrap ? "pre-wrap" : "pre";
      el.codeHighlight.style.wordBreak = editorSettings.wordWrap ? "break-word" : "normal";
    }
    if (el.codeGutter) el.codeGutter.style.display = editorSettings.lineNumbers ? "" : "none";
    if (surface) surface.style.gridTemplateColumns = editorSettings.lineNumbers ? "56px minmax(0,1fr)" : "minmax(0,1fr)";
  }

  function bindSettingsSection() {
    const settings = getProjectSettingsState();
    el.settingsScroll.querySelectorAll("[data-settings-tab]").forEach(button => button.addEventListener("click", () => {
      const [scope, tab] = String(button.getAttribute("data-settings-tab") || "").split(":");
      if (scope === "seo") state.settingsInnerTab.seo = tab || "global";
      if (scope === "theme") state.settingsInnerTab.theme = tab || "colors";
      renderSettingsModal();
    }));
    const saveGeneral = $("builder-settings-save-general");
    if (saveGeneral) saveGeneral.addEventListener("click", () => {
      const nameValue = $("builder-setting-store-name").value.trim() || state.store.name;
      settings.general.storeName = nameValue;
      updateStoreMeta(nameValue);
      updatePreview();
      persist(true);
      showNote("General settings saved", true);
      renderSettingsModal();
    });
    const seoSave = $("builder-seo-save");
    if (seoSave) seoSave.addEventListener("click", () => {
      settings.seo.title = $("builder-seo-title").value.trim();
      settings.seo.description = $("builder-seo-description").value.trim();
      settings.seo.ogImage = $("builder-seo-og").value.trim();
      persist(true);
      showNote("SEO settings saved", true);
      renderSettingsModal();
    });
    el.settingsScroll.querySelectorAll("[data-theme-accent]").forEach(button => button.addEventListener("click", () => {
      settings.theme.accent = button.getAttribute("data-theme-accent") || settings.theme.accent;
      persist(true);
      showNote("Theme updated", true);
      renderSettingsModal();
    }));
    el.settingsScroll.querySelectorAll("[data-appearance-mode]").forEach(button => button.addEventListener("click", () => {
      settings.appearance.mode = button.getAttribute("data-appearance-mode") || "system";
      persist(true);
      showNote("Appearance updated", true);
      renderSettingsModal();
    }));
    const addEnvButton = $("builder-settings-add-env");
    if (addEnvButton) addEnvButton.addEventListener("click", () => {
      settings.environment.vars.push({ key: "", value: "" });
      renderSettingsModal();
    });
    el.settingsScroll.querySelectorAll("[data-env-remove]").forEach(button => button.addEventListener("click", () => {
      settings.environment.vars.splice(Number(button.getAttribute("data-env-remove") || 0), 1);
      renderSettingsModal();
    }));
    el.settingsScroll.querySelectorAll("[data-env-key],[data-env-value]").forEach(input => input.addEventListener("input", () => {
      const index = Number(input.getAttribute(input.hasAttribute("data-env-key") ? "data-env-key" : "data-env-value") || 0);
      const field = input.hasAttribute("data-env-key") ? "key" : "value";
      settings.environment.vars[index][field] = input.value;
      persist(true);
    }));
    const fontSize = $("builder-editor-font-size-setting");
    const tabSize = $("builder-editor-tab-size-setting");
    const autoSave = $("builder-editor-auto-save-setting");
    const wordWrap = $("builder-editor-word-wrap-setting");
    const lineNumbers = $("builder-editor-line-numbers-setting");
    const breadcrumbs = $("builder-editor-breadcrumbs-setting");
    [fontSize, tabSize, autoSave, wordWrap, lineNumbers, breadcrumbs].filter(Boolean).forEach(control => control.addEventListener("change", () => {
      settings.editor.fontSize = Number(fontSize && fontSize.value || settings.editor.fontSize);
      settings.editor.tabSize = Number(tabSize && tabSize.value || settings.editor.tabSize);
      settings.editor.autoSave = !!(autoSave && autoSave.checked);
      settings.editor.wordWrap = !!(wordWrap && wordWrap.checked);
      settings.editor.lineNumbers = !!(lineNumbers && lineNumbers.checked);
      settings.editor.breadcrumbs = !!(breadcrumbs && breadcrumbs.checked);
      applyEditorPreferences();
      persist(true);
      showNote("Editor settings updated", true);
    }));
  }

  function setupCodeEditorSurface() {
    if (el.codeEditor.querySelector(".builder-code-surface")) return;
    el.codeEditor.innerHTML = '<div class="builder-code-surface"><div id="builder-code-gutter" class="builder-code-gutter"></div><div class="builder-code-layer"><pre id="builder-code-highlight" class="builder-code-highlight"></pre><textarea id="builder-code-input" class="builder-code-input" spellcheck="false"></textarea></div></div>';
    el.codeTextarea = $("builder-code-input");
    el.codeHighlight = $("builder-code-highlight");
    el.codeGutter = $("builder-code-gutter");
    el.codeTextarea.addEventListener("scroll", () => {
      el.codeHighlight.scrollTop = el.codeTextarea.scrollTop;
      el.codeHighlight.scrollLeft = el.codeTextarea.scrollLeft;
      el.codeGutter.scrollTop = el.codeTextarea.scrollTop;
    });
    applyEditorPreferences();
  }

  function dockPreviewIntoMainPane() {
    if (!el.previewPanel || !el.codePanel || el.previewPanel.classList.contains("builder-preview-docked")) return;
    el.previewPanel.classList.add("builder-preview-docked");
    el.codePanel.appendChild(el.previewPanel);
  }

  function applyEditorSidebarLayout() {
    const shell = document.querySelector(".builder-editor-shell");
    const sidebar = document.querySelector(".builder-editor-sidebar");
    const toolbar = document.querySelector(".builder-editor-toolbar");
    const content = document.querySelector(".builder-sidebar-content");
    if (shell) shell.style.gridTemplateColumns = "348px minmax(0,1fr)";
    if (sidebar) {
      sidebar.style.width = "348px";
      sidebar.style.minWidth = "348px";
    }
    if (toolbar) {
      toolbar.style.width = "46px";
      toolbar.style.minWidth = "46px";
    }
    if (content) {
      content.style.width = "302px";
      content.style.minWidth = "302px";
      content.style.flex = "0 0 302px";
    }
  }

  function ensureConsolePanel() {
    if (document.getElementById("builder-console-panel")) return;
    const panel = document.createElement("div");
    panel.id = "builder-console-panel";
    panel.className = "builder-console-panel";
    panel.innerHTML = '<div class="builder-console-head"><div class="builder-console-title"><span style="opacity:.72">&gt;</span><span>Console</span><small id="builder-console-count">0 messages</small></div><div class="builder-console-tools"><button id="builder-console-clear" class="builder-console-btn" type="button" aria-label="Clear">' + icon("trash", 14) + '</button><button id="builder-console-close" class="builder-console-btn" type="button" aria-label="Collapse">' + icon("close", 13) + '</button></div></div><div id="builder-console-list" class="builder-console-list"></div>';
    el.codePanel.appendChild(panel);
    el.consolePanel = panel;
    el.consoleList = $("builder-console-list");
    el.consoleCount = $("builder-console-count");
    $("builder-console-clear").addEventListener("click", () => {
      clearConsoleMessages();
    });
    $("builder-console-close").addEventListener("click", () => toggleConsole(false));
  }

  function setPreviewDevice(device) {
    state.previewDevice = device || "desktop";
    if (!el.previewShell) return;
    el.previewShell.classList.toggle("is-mobile", state.previewDevice === "mobile");
    el.previewShell.classList.toggle("is-tablet", state.previewDevice === "tablet");
    el.previewShell.classList.toggle("is-desktop", state.previewDevice === "desktop");
    if (el.previewStage) {
      el.previewStage.classList.toggle("is-mobile", state.previewDevice === "mobile");
      el.previewStage.classList.toggle("is-tablet", state.previewDevice === "tablet");
      el.previewStage.classList.toggle("is-desktop", state.previewDevice === "desktop");
    }
    el.previewActions.querySelectorAll("[data-device]").forEach(item => item.classList.toggle("active", item.getAttribute("data-device") === state.previewDevice));
  }

  function toggleConsole(force) {
    state.consoleOpen = typeof force === "boolean" ? force : !state.consoleOpen;
    if (!el.consolePanel) return;
    el.consolePanel.classList.toggle("is-open", state.consoleOpen);
    el.codePanel.classList.toggle("builder-console-open", state.consoleOpen);
    const toggle = el.previewActions && el.previewActions.querySelector("[data-preview-action='console']");
    if (toggle) toggle.classList.toggle("active", state.consoleOpen);
  }

  function createConsoleMessage(type, text, meta) {
    return {
      id: "msg_" + Date.now() + "_" + Math.random().toString(16).slice(2),
      type: type || "info",
      text: String(text || "").trim(),
      time: new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" }),
      source: meta && meta.source ? String(meta.source) : "project"
    };
  }

  function getVisibleConsoleMessages() {
    const hiddenIds = new Set(state.consoleDismissedIds || []);
    return (state.consoleMessages || []).concat(state.runtimeConsoleMessages || []).filter(item => item && !hiddenIds.has(item.id));
  }

  function clearConsoleMessages() {
    state.consoleDismissedIds = getVisibleConsoleMessages().map(item => item.id);
    renderConsoleMessages();
  }

  function pushRuntimeConsoleMessage(level, message) {
    const normalized = String(message || "").trim();
    if (!normalized) return;
    const type = level === "error" ? "error" : level === "warning" ? "warning" : "info";
    const alreadyExists = (state.runtimeConsoleMessages || []).some(item => item.type === type && item.text === normalized);
    if (alreadyExists) return;
    state.runtimeConsoleMessages = (state.runtimeConsoleMessages || []).concat([
      createConsoleMessage(type, normalized, { source: "runtime" })
    ]).slice(-50);
    renderConsoleMessages();
  }

  function resetConsoleState() {
    state.consoleMessages = [];
    state.runtimeConsoleMessages = [];
    state.consoleDismissedIds = [];
    renderConsoleMessages();
  }

  function setPreviewLoading(active, copy) {
    if (!el.previewLoader) return;
    state.previewLoading = Boolean(active);
    el.previewLoader.classList.toggle("is-hidden", !active);
    el.previewLoader.classList.toggle("is-active", active);
    const title = $("builder-preview-loader-title");
    const text = $("builder-preview-loader-copy");
    if (title && copy && copy.title) title.textContent = copy.title;
    if (text && copy && copy.text) text.textContent = copy.text;
  }

  function runProjectDiagnostics(reason) {
    if (!state.project) return [];
    const messages = [];
    const html = String(state.files["index.html"] || "");
    if (!html.trim()) {
      messages.push(createConsoleMessage("error", "index.html is empty."));
    } else {
      try {
        const doc = new DOMParser().parseFromString(html, "text/html");
        Array.from(doc.querySelectorAll("img[src], source[srcset], link[href], script[src]")).forEach(node => {
          const attr = node.hasAttribute("src") ? "src" : node.hasAttribute("href") ? "href" : "srcset";
          const rawValue = String(node.getAttribute(attr) || "").split(",")[0].trim().split(/\s+/)[0];
          if (!rawValue || /^(https?:|data:|blob:|#|mailto:|tel:)/i.test(rawValue)) return;
          if (/^\/[a-z0-9._\-\/]+\.(php|png|jpe?g|gif|svg|webp|css|js)$/i.test(rawValue)) return;
          const normalized = rawValue.replace(/^\.?\//, "");
          if (!state.files[normalized]) messages.push(createConsoleMessage("error", normalized + " is referenced in index.html but the file does not exist."));
        });
        if (!doc.querySelector("title")) messages.push(createConsoleMessage("warning", "No <title> tag found in index.html."));
      } catch (error) {
        messages.push(createConsoleMessage("error", "Unable to parse index.html for validation."));
      }
    }
    if (reason === "save" || reason === "publish") {
      messages.unshift(createConsoleMessage(messages.some(item => item.type === "error") ? "warning" : "info", reason === "publish" ? "Publish validation finished." : "Save validation finished."));
    }
    state.consoleMessages = messages;
    renderConsoleMessages();
    return messages;
  }

  function renderConsoleMessages() {
    if (!el.consoleList || !el.consoleCount) return;
    const entries = getVisibleConsoleMessages();
    const count = entries.length;
    el.consoleCount.textContent = count + (count === 1 ? " message" : " messages");
    if (!count) {
      el.consoleList.innerHTML = '<div class="builder-console-empty"><div>No console output</div><small>If preview or build finds real issues, they will appear here automatically.</small></div>';
    } else {
      el.consoleList.innerHTML = entries.map(item => '<div class="builder-console-row is-' + escapeHtml(item.type) + '"><span class="builder-console-dot"></span><div class="builder-console-copy"><div>' + escapeHtml(item.text) + '</div><small>' + escapeHtml(item.source === "runtime" ? "Preview runtime" : "Project diagnostics") + '</small></div><div class="builder-console-time">' + escapeHtml(item.time) + '</div></div>').join("");
    }
    const toggle = el.previewActions && el.previewActions.querySelector("[data-preview-action='console']");
    if (toggle) {
      const errors = entries.filter(item => item.type === "error").length;
      toggle.innerHTML = '<span>&gt;_</span>' + (errors ? '<span class="builder-preview-icon-badge">' + errors + '</span>' : "");
    }
  }

  function languageFromPath(path) {
    const lower = String(path || "").toLowerCase();
    if (/\.html?$/.test(lower)) return "html";
    if (/\.css$|\.scss$|\.sass$|\.less$/.test(lower)) return "css";
    if (/\.json$/.test(lower)) return "json";
    if (/\.md$/.test(lower)) return "md";
    if (/\.py$/.test(lower)) return "python";
    return "code";
  }

  function wrapPattern(source, pattern, className) {
    return source.replace(pattern, '<span class="' + className + '">$1</span>');
  }

  function highlightMarkup(code) {
    let html = escapeHtml(code);
    html = html.replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="builder-code-token-comment">$1</span>');
    html = html.replace(/(&lt;\/?)([a-zA-Z0-9:-]+)/g, '$1<span class="builder-code-token-tag">$2</span>');
    html = html.replace(/([a-zA-Z-:]+)(=)(&quot;.*?&quot;)/g, '<span class="builder-code-token-attr">$1</span><span class="builder-code-token-punctuation">$2</span><span class="builder-code-token-string">$3</span>');
    return html;
  }

  function highlightCodeLike(code, language) {
    let html = escapeHtml(code);
    html = html.replace(/(\/\*[\s\S]*?\*\/|\/\/[^\n]*|#[^\n]*)/g, '<span class="builder-code-token-comment">$1</span>');
    html = html.replace(/(&quot;[^&]*?&quot;|'[^']*?'|`[^`]*?`)/g, '<span class="builder-code-token-string">$1</span>');
    html = html.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="builder-code-token-number">$1</span>');
    if (language === "css") {
      html = html.replace(/([.#]?[a-zA-Z_-][a-zA-Z0-9_-]*)(\s*\{)/g, '<span class="builder-code-token-tag">$1</span>$2');
      html = html.replace(/([a-z-]+)(\s*:)/g, '<span class="builder-code-token-attr">$1</span>$2');
    } else if (language === "json") {
      html = html.replace(/(&quot;[^&]*?&quot;)(\s*:)/g, '<span class="builder-code-token-attr">$1</span>$2');
      html = html.replace(/\b(true|false|null)\b/g, '<span class="builder-code-token-keyword">$1</span>');
    } else if (language === "md") {
      html = html.replace(/^(#{1,6}\s.*)$/gm, '<span class="builder-code-token-keyword">$1</span>');
      html = html.replace(/(```[\s\S]*?```|`[^`]+`)/g, '<span class="builder-code-token-string">$1</span>');
    } else {
      html = html.replace(/\b(function|const|let|var|return|if|else|for|while|class|new|import|from|export|default|async|await|try|catch|typeof|undefined|null|true|false|def|lambda|pass|elif|in|not|and|or)\b/g, '<span class="builder-code-token-keyword">$1</span>');
      html = html.replace(/\b([A-Za-z_$][A-Za-z0-9_$]*)(?=\()/g, '<span class="builder-code-token-function">$1</span>');
    }
    html = html.replace(/([{}()[\];,.<>])/g, '<span class="builder-code-token-punctuation">$1</span>');
    html = html.replace(/([=:+\-*/!|&]+)/g, '<span class="builder-code-token-operator">$1</span>');
    return html;
  }

  function renderCodeDecorations() {
    if (!el.codeTextarea || !el.codeHighlight || !el.codeGutter) return;
    const code = String(el.codeTextarea.value || "");
    const language = languageFromPath(state.openFile);
    const highlighted = language === "html" ? highlightMarkup(code) : highlightCodeLike(code, language);
    const lines = Math.max(1, code.split("\n").length);
    el.codeHighlight.innerHTML = highlighted || '<span class="builder-code-token-plain"></span>';
    el.codeGutter.innerHTML = Array.from({ length: lines }, (_, index) => "<div>" + (index + 1) + "</div>").join("");
  }

  function renderMainPane() {
    const showPreview = state.activePane === "preview";
    const showCode = !showPreview;
    if (el.previewPanel) {
      el.previewPanel.classList.toggle("builder-panel-hidden", !showPreview);
      el.previewPanel.classList.toggle("builder-hidden", !showPreview);
    }
    if (el.codeEditor) {
      const hideCodeEditor = !showCode || !state.openFile;
      el.codeEditor.classList.toggle("builder-panel-hidden", hideCodeEditor);
      el.codeEditor.classList.toggle("builder-hidden", hideCodeEditor);
    }
    if (el.codeEmpty) {
      const hideCodeEmpty = !showCode || !!state.openFile;
      el.codeEmpty.classList.toggle("builder-panel-hidden", hideCodeEmpty);
      el.codeEmpty.classList.toggle("builder-hidden", hideCodeEmpty);
    }
  }

  function openPreview() {
    state.activePane = "preview";
    renderTabs();
    renderMainPane();
    setPreviewDevice(state.previewDevice);
    updatePreview();
  }

  function finalizePreviewLoad(token) {
    const elapsed = Date.now() - Number(state.previewLoadStartedAt || Date.now());
    const delay = Math.max(0, 4000 - elapsed);
    window.clearTimeout(state.previewLoaderTimer);
    state.previewLoaderTimer = window.setTimeout(() => {
      if (token !== state.previewLoadToken) return;
      state.previewReady = true;
      setPreviewLoading(false);
    }, delay);
  }

  function beginPreviewLoad(copy) {
    state.previewLoadToken += 1;
    state.previewReady = false;
    state.previewLoadStartedAt = Date.now();
    setPreviewLoading(true, copy || {
      title: "Starting Preview...",
      text: "Waiting for your store to report that it is ready..."
    });
    return state.previewLoadToken;
  }

  function normalizeProject(store, saved) {
    const files = saved && saved.files ? clone(saved.files) : clone(isTemplateStore(store) ? templateFiles : SCRATCH_FILES);
    const openFile = saved && saved.openFile ? saved.openFile : (files["index.html"] ? "index.html" : Object.keys(files)[0] || "");
    return {
      files,
      openFile,
      openTabs: saved && Array.isArray(saved.openTabs) && saved.openTabs.length ? clone(saved.openTabs) : [openFile].filter(Boolean),
      ui: Object.assign({ sidebarMode: "files" }, saved && saved.ui || {}),
      settings: mergeProjectSettings(saved && saved.settings),
      updatedAt: saved && saved.updatedAt || Date.now()
    };
  }

  function persist(silent) {
    if (!state.store || !state.project) return;
    state.project.files = clone(state.files);
    state.project.openFile = state.openFile;
    state.project.openTabs = (state.project.openTabs || []).slice();
    state.project.ui.sidebarMode = state.sidebarMode;
    state.project.settings = mergeProjectSettings(state.project.settings);
    state.project.updatedAt = Date.now();
    saveBuilderProject(state.store.id, state.project);
    saveBuilderStores(getBuilderStores().map(item => item.id === state.store.id ? Object.assign({}, item, { status: state.store.status, updatedAt: state.project.updatedAt }) : item));
    state.stores = getBuilderStores();
    runProjectDiagnostics(silent ? "autosave" : "save");
    if (isTemplateStore(state.store) && !state.previewSyncBusy) {
      syncTemplatePreviewCatalog(true);
    }
    if (!silent) showNote("Saved");
  }

  async function publishCurrentStore() {
    if (!state.store) return null;
    persist(true);
    if (typeof storeApi.publishStore === "function") {
      return storeApi.publishStore(state.store.id);
    }
    if (typeof storeApi.flushPendingSaves === "function") {
      await storeApi.flushPendingSaves();
    }
    return null;
  }

  async function ensureServerSession() {
    const user = (() => {
      try {
        return JSON.parse(sessionStorage.getItem("clypex_user") || localStorage.getItem("clypex_user") || "{}");
      } catch (error) {
        return {};
      }
    })();
    if (!user || (!user.id && !user.email)) {
      throw new Error("Missing local user session");
    }
    return fetchJson("api/session_bootstrap.php", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        user: {
          id: user.id || null,
          email: user.email || "",
          store_name: user.store_name || "",
          store_url: user.store_url || ""
        }
      })
    });
  }

  function updateStoreMeta(nextName) {
    const normalizedName = String(nextName || "").trim();
    if (!state.store || !normalizedName) return;
    state.store.name = normalizedName;
    if (state.project && state.project.settings && state.project.settings.general) state.project.settings.general.storeName = normalizedName;
    state.stores = getBuilderStores().map(item => item.id === state.store.id ? Object.assign({}, item, { name: normalizedName, updatedAt: Date.now() }) : item);
    saveBuilderStores(state.stores);
    el.editorStoreName.textContent = normalizedName;
    renderStores();
  }

  function showNote(message, toast) {
    const target = toast ? el.successToast : el.editorNote;
    if (!target) return;
    if (toast) el.successToastText.textContent = message; else el.editorNote.textContent = message;
    target.classList.remove("is-hidden");
    target.classList.add("is-open");
    clearTimeout(state.noteTimer);
    state.noteTimer = setTimeout(() => {
      target.classList.remove("is-open");
      target.classList.add("is-hidden");
    }, 1800);
  }

  function togglePublishCard(targetName, open) {
    ["publishMenu", "publishProgress", "publishSuccess"].forEach(key => {
      if (!el[key]) return;
      const isActive = key === targetName && open;
      el[key].classList.toggle("is-hidden", !isActive);
      el[key].classList.toggle("is-open", isActive);
    });
  }

  function showSavingToast(message) {
    if (!el.savingToast || !el.savingToastText) return;
    el.savingToastText.textContent = message || "Saving project...";
    el.savingToast.classList.remove("is-hidden");
    el.savingToast.classList.add("is-open");
  }

  function hideSavingToast() {
    if (!el.savingToast) return;
    el.savingToast.classList.remove("is-open");
    window.clearTimeout(state.publishToastTimer);
    state.publishToastTimer = window.setTimeout(() => el.savingToast.classList.add("is-hidden"), 220);
  }

  function renderPublishProgress() {
    if (!el.publishSteps || !el.publishLog) return;
    const steps = [
      { key: "preparing", label: "Preparing Environment" },
      { key: "installing", label: "Installing" },
      { key: "building", label: "Building" },
      { key: "publishing", label: "Publishing" }
    ];
    const stepIndex = steps.findIndex(step => step.key === state.publishStep);
    el.publishSteps.innerHTML = steps.map((step, index) => {
      const done = stepIndex > index;
      const active = stepIndex === index;
      return '<div class="builder-publish-step' + (done ? ' is-done' : active ? ' is-active' : '') + '"><span class="builder-publish-step-dot"></span><span>' + escapeHtml(step.label) + '</span></div>';
    }).join("");
    el.publishLog.textContent = (state.publishLogs || []).join("\n").trim() || "Waiting for build output...";
  }

  function updatePublishProgress(step, title, copy, logs) {
    state.publishStep = step || state.publishStep;
    if (Array.isArray(logs)) state.publishLogs = logs.filter(Boolean);
    if (el.publishProgressTitle && title) el.publishProgressTitle.textContent = title;
    if (el.publishProgressCopy && copy) el.publishProgressCopy.textContent = copy;
    renderPublishProgress();
  }

  async function getPublishedVisitUrl(publishResult) {
    const directStorefront = publishResult && publishResult.storefrontUrl ? String(publishResult.storefrontUrl) : "";
    const subdomain = publishResult && publishResult.subdomainStorefrontUrl ? String(publishResult.subdomainStorefrontUrl) : "";
    try {
      const payload = await fetchJson("api/domains.php");
      const domains = Array.isArray(payload && payload.domains) ? payload.domains : [];
      const active = domains.find(item => item && String(item.status || "").toLowerCase() === "active");
      if (active && active.visitUrl) return String(active.visitUrl);
      if (active && active.domainName) return "https://" + String(active.domainName);
    } catch (error) {}
    return String(directStorefront || subdomain || "");
  }

  async function handlePublishFlow() {
    if (!state.store) return;
    state.store.status = "published";
    runProjectDiagnostics("publish");
    togglePublishCard("publishMenu", false);
    togglePublishCard("publishProgress", true);
    showSavingToast("Saving project...");
    state.publishLogs = [];
    updatePublishProgress("preparing", "Preparing publish...", "Publishing through the installed snapshot runtime", ["- Syncing current editor state"]);
    persist(true);
    await wait(350);
    try {
      if (isTemplateStore(state.store)) {
        updatePublishProgress("installing", "Preparing publish...", "Preparing published storefront snapshot", [
          "- Syncing current editor state",
          "- Reusing installed storefront runtime",
          "- No server-side Node.js build required"
        ]);
        await wait(250);
        updatePublishProgress("building", "Packaging snapshot...", "Packaging template data for publish", [
          "- Syncing current editor state",
          "- Reusing installed storefront runtime",
          "- Packaging current store settings, products, categories, coupons, and reviews"
        ]);
        await wait(450);
      } else {
        updatePublishProgress("building", "Packaging snapshot...", "Preparing project assets", ["- Static preview updated"]);
        await wait(500);
      }

      updatePublishProgress("publishing", "Publishing...", "Applying latest settings and catalog to the live snapshot");
      let publishResult = await publishCurrentStore();
      if (publishResult && publishResult.success === false && /unauthorized/i.test(String(publishResult.message || ""))) {
        updatePublishProgress("publishing", "Publishing...", "Refreshing secure session before final publish", (state.publishLogs || []).concat(["- Session expired, restoring server session"]));
        await ensureServerSession();
        publishResult = await publishCurrentStore();
      }
      if (!publishResult || publishResult.success !== true) {
        throw new Error((publishResult && publishResult.message) || "Publish failed");
      }

      const visitUrl = await getPublishedVisitUrl(publishResult);
      updatePublishProgress("publishing", "Publishing...", "Storefront snapshot published successfully", (state.publishLogs || []).concat([
        "- Published store: " + String((publishResult.store && publishResult.store.name) || (state.store && state.store.name) || "Store"),
        "- Slug: " + String((publishResult.store && publishResult.store.slug) || ""),
        visitUrl ? "- Visit URL: " + visitUrl : ""
      ].filter(Boolean)));
      hideSavingToast();
      togglePublishCard("publishProgress", false);
      togglePublishCard("publishSuccess", true);
      if (el.publishSuccessLink) {
        el.publishSuccessLink.href = visitUrl || "#";
        el.publishSuccessLink.textContent = visitUrl ? visitUrl.replace(/^https?:\/\//i, "") : (publishResult.store && publishResult.store.slug ? publishResult.store.slug + ".myclypex.com" : "Open storefront");
      }
      showNote("Project saved successfully", true);
      if (state.store && isTemplateStore(state.store)) {
        await syncTemplatePreviewCatalog(true);
      } else if (state.store) {
        updatePreview();
      }
      return publishResult;
    } catch (error) {
      hideSavingToast();
      togglePublishCard("publishProgress", true);
      pushRuntimeConsoleMessage("error", error && error.message ? error.message : "Publish failed");
      const errorLogs = [error && error.stdout, error && error.stderr, error && error.message].filter(Boolean).join("\n").split(/\r?\n/).filter(Boolean).slice(-18);
      updatePublishProgress("publishing", "Publish failed", error && error.message ? error.message : "Build or publish failed", errorLogs.length ? errorLogs : (state.publishLogs || []).concat([String(error && error.message || "Publish failed")]));
      throw error;
    }
  }

  function ensureDeleteStoreModal() {
    if (document.getElementById("builder-delete-store-root")) return;
    const style = document.createElement("style");
    style.id = "builder-delete-store-style";
    style.textContent = ".builder-store-actions{display:flex;align-items:center;gap:10px}.builder-store-delete{width:34px;height:34px;border-radius:8px;border:1px solid rgba(255,255,255,.08);background:#171717;color:#c9ced6;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:.18s ease}.builder-store-delete:hover{background:#231414;border-color:rgba(239,68,68,.28);color:#ff7e7e}.builder-confirm-root{position:fixed;inset:0;z-index:560;background:rgba(2,6,12,.78);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:24px;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .22s ease,visibility .22s ease}.builder-confirm-root.is-open{opacity:1;visibility:visible;pointer-events:auto}.builder-confirm-window{width:min(100%,460px);border:1px solid #2b2b2b;border-radius:8px;background:#161616;box-shadow:0 28px 80px rgba(0,0,0,.46);overflow:hidden;animation:builderSettingsPanelIn .22s cubic-bezier(.22,.8,.28,1)}.builder-confirm-head,.builder-confirm-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px 22px;border-bottom:1px solid #2b2b2b}.builder-confirm-foot{border-bottom:0;border-top:1px solid #2b2b2b;justify-content:flex-end}.builder-confirm-title{font-size:18px;font-weight:700;color:#fff}.builder-confirm-close{width:36px;height:36px;border:none;border-radius:8px;background:transparent;color:#9da6b2;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}.builder-confirm-close:hover{background:rgba(255,255,255,.05);color:#fff}.builder-confirm-body{padding:22px}.builder-confirm-icon{width:56px;height:56px;border-radius:14px;background:rgba(239,68,68,.12);color:#ff7f7f;display:grid;place-items:center;margin-bottom:16px}.builder-confirm-copy{color:#9aa3af;font-size:14px;line-height:1.65;margin-bottom:18px}.builder-confirm-copy strong{color:#fff}.builder-confirm-label{display:block;color:#fff;font-size:13px;font-weight:600;margin-bottom:8px}.builder-confirm-input{width:100%;height:44px;padding:0 14px;border:1px solid #343434;border-radius:8px;background:#252525;color:#fff;font:500 14px 'Inter',sans-serif;outline:none}.builder-confirm-input:focus{border-color:#3c6cf0;box-shadow:0 0 0 3px rgba(60,108,240,.14)}.builder-confirm-hint{margin-top:10px;color:#7d8692;font-size:12px;line-height:1.5}.builder-btn-danger{height:38px;padding:0 16px;border-radius:8px;border:1px solid #ef4444;background:#ef4444;color:#fff;font:600 13px 'Inter',sans-serif;cursor:pointer}.builder-btn-danger:disabled{opacity:.45;cursor:not-allowed}.builder-btn-danger:hover:not(:disabled){background:#f25555}.builder-confirm-error{margin-top:10px;color:#ff8b8b;font-size:12px;display:none}.builder-confirm-error.is-visible{display:block}";
    document.head.appendChild(style);

    const root = document.createElement("div");
    root.id = "builder-delete-store-root";
    root.className = "builder-confirm-root";
    root.innerHTML = '<div class="builder-confirm-window" role="dialog" aria-modal="true" aria-labelledby="builder-delete-store-title"><div class="builder-confirm-head"><div id="builder-delete-store-title" class="builder-confirm-title">Delete Store</div><button id="builder-delete-store-close" class="builder-confirm-close" type="button" aria-label="Close">' + icon("close", 16) + '</button></div><div class="builder-confirm-body"><div class="builder-confirm-icon">' + icon("trash", 22) + '</div><div class="builder-confirm-copy">Type the store name to confirm permanent deletion. This removes the builder project, store settings, and its local preview data.</div><label class="builder-confirm-label" for="builder-delete-store-input">Store name</label><input id="builder-delete-store-input" class="builder-confirm-input" type="text" autocomplete="off"/><div class="builder-confirm-hint">Enter the exact current store name to continue.</div><div id="builder-delete-store-error" class="builder-confirm-error">Store name does not match.</div></div><div class="builder-confirm-foot"><button id="builder-delete-store-cancel" class="builder-btn-secondary" type="button">Cancel</button><button id="builder-delete-store-submit" class="builder-btn-danger" type="button" disabled>Delete Store</button></div></div>';
    document.body.appendChild(root);

    const close = () => {
      root.classList.remove("is-open");
      state.deleteTargetStoreId = "";
      $("builder-delete-store-input").value = "";
      $("builder-delete-store-submit").disabled = true;
      $("builder-delete-store-error").classList.remove("is-visible");
    };
    const update = () => {
      const target = state.stores.find(item => item.id === state.deleteTargetStoreId);
      const input = $("builder-delete-store-input");
      const submit = $("builder-delete-store-submit");
      const error = $("builder-delete-store-error");
      const match = target && input && input.value.trim() === String(target.name || "").trim();
      if (submit) submit.disabled = !match;
      if (error) error.classList.toggle("is-visible", Boolean(input && input.value.trim() && !match));
    };

    $("builder-delete-store-close").addEventListener("click", close);
    $("builder-delete-store-cancel").addEventListener("click", close);
    $("builder-delete-store-input").addEventListener("input", update);
    $("builder-delete-store-submit").addEventListener("click", () => {
      const target = state.stores.find(item => item.id === state.deleteTargetStoreId);
      if (!target) return;
      deleteBuilderStore(target.id);
      state.stores = getBuilderStores();
      if (state.store && state.store.id === target.id) {
        state.store = null;
        state.project = null;
        state.files = {};
        el.editorScreen.classList.add("is-hidden");
        el.builderWorkspace.classList.remove("is-hidden");
      }
      renderStores();
      close();
      showNote("Store deleted", true);
    });
    root.addEventListener("click", event => {
      if (event.target === root) close();
    });
  }

  function openDeleteStoreModal(storeId) {
    ensureDeleteStoreModal();
    state.deleteTargetStoreId = String(storeId || "");
    const root = $("builder-delete-store-root");
    const input = $("builder-delete-store-input");
    const target = state.stores.find(item => item.id === state.deleteTargetStoreId);
    if (!root || !input || !target) return;
    $("builder-delete-store-title").textContent = "Delete " + target.name;
    root.querySelector(".builder-confirm-copy").innerHTML = "Type <strong>" + escapeHtml(target.name) + "</strong> to permanently delete this store. This action cannot be undone.";
    root.classList.add("is-open");
    input.value = "";
    $("builder-delete-store-submit").disabled = true;
    $("builder-delete-store-error").classList.remove("is-visible");
    window.setTimeout(() => input.focus(), 20);
  }

  function setModalState(root, open) { root.classList.toggle("is-open", open); root.setAttribute("aria-hidden", open ? "false" : "true"); }

  function updateCreateTemplateLabel() {
    const label = document.querySelector(".builder-form-template");
    if (label) {
      label.textContent = state.createTemplate === TEMPLATE_ID ? "Apex" : "Blank";
    }
  }

  function openCreateStoreForm(templateId, source) {
    state.createTemplate = String(templateId || "blank");
    state.createSource = String(source || (state.createTemplate === "blank" ? "scratch" : "template"));
    updateCreateTemplateLabel();
    setModalState(el.choiceModalRoot, false);
    setModalState(el.formModalRoot, true);
    if (el.storeNameInput) {
      el.storeNameInput.focus();
    }
  }

  function renderStores() {
    const q = state.query.trim().toLowerCase();
    const filtered = state.stores.filter(store => !q || String(store.name || "").toLowerCase().includes(q) || String(store.slug || "").toLowerCase().includes(q));
    if (!filtered.length) { el.storesGrid.innerHTML = ""; el.storesGrid.classList.add("builder-hidden"); el.storesEmpty.classList.remove("builder-hidden"); return; }
    el.storesEmpty.classList.add("builder-hidden");
    el.storesGrid.classList.remove("builder-hidden");
    el.storesGrid.innerHTML = filtered.map(store => '<article class="builder-store-card" data-open-store="' + escapeHtml(store.id) + '"><div class="builder-store-head"><div><div class="builder-store-name">' + escapeHtml(store.name) + '</div><div class="builder-store-meta">' + icon("refresh", 14) + '<span>' + escapeHtml(editedAgo(store.updatedAt)) + '</span></div></div><div class="builder-store-actions"><span class="builder-store-badge">' + (store.status === "published" ? "Published" : "Draft") + '</span><button class="builder-store-delete" type="button" data-delete-store="' + escapeHtml(store.id) + '" aria-label="Delete store">' + icon("trash", 14) + '</button></div></div><div class="builder-store-preview">' + icon("sparkles", 34) + '</div></article>').join("");
    el.storesGrid.querySelectorAll("[data-open-store]").forEach(node => node.addEventListener("click", () => {
      const found = state.stores.find(item => item.id === node.getAttribute("data-open-store"));
      if (found) openEditor(found);
    }));
    el.storesGrid.querySelectorAll("[data-delete-store]").forEach(node => node.addEventListener("click", event => {
      event.stopPropagation();
      openDeleteStoreModal(node.getAttribute("data-delete-store") || "");
    }));
  }

  function mountSidebar() {
    applyEditorSidebarLayout();
    if (el.sidebarSection && el.sidebarContent && el.sidebarContent.firstElementChild !== el.sidebarSection) {
      el.sidebarContent.insertBefore(el.sidebarSection, el.sidebarContent.firstElementChild);
    }
    el.sidebarSection.innerHTML = '<button class="builder-sidebar-link" data-link="theme-colors" type="button"><span class="builder-sidebar-link-main"><span class="builder-sidebar-link-icon">' + icon("palette", 16) + '</span><span class="builder-sidebar-link-label"><strong>Theme Colors</strong><span>Palette and accents</span></span></span><span class="builder-sidebar-link-arrow">' + icon("right", 14) + '</span></button><button class="builder-sidebar-link" data-link="fonts" type="button"><span class="builder-sidebar-link-main"><span class="builder-sidebar-link-icon">' + icon("font", 16) + '</span><span class="builder-sidebar-link-label"><strong>Fonts</strong><span>Headings and body type</span></span></span><span class="builder-sidebar-link-arrow">' + icon("right", 14) + '</span></button><button class="builder-sidebar-link" data-link="images" type="button"><span class="builder-sidebar-link-main"><span class="builder-sidebar-link-icon">' + icon("image", 16) + '</span><span class="builder-sidebar-link-label"><strong>Images</strong><span>Logos and media assets</span></span></span><span class="builder-sidebar-link-arrow">' + icon("right", 14) + '</span></button><button class="builder-sidebar-link" data-link="seo" type="button"><span class="builder-sidebar-link-main"><span class="builder-sidebar-link-icon">' + icon("globe", 16) + '</span><span class="builder-sidebar-link-label"><strong>SEO</strong><span>Meta title and indexing</span></span></span><span class="builder-sidebar-link-arrow">' + icon("right", 14) + '</span></button>';

    const divider = document.createElement("div");
    divider.className = "builder-sidebar-divider";
    divider.innerHTML = "<strong>Project files</strong><span>Explorer</span>";
    el.sidebarSection.insertAdjacentElement("afterend", divider);

    const searchWrap = el.editorSearch && el.editorSearch.closest(".builder-file-search");
    if (searchWrap && !searchWrap.querySelector(".builder-sidebar-search-caption")) {
      const searchCaption = document.createElement("div");
      searchCaption.className = "builder-sidebar-search-caption";
      searchCaption.textContent = "Search";
      searchWrap.appendChild(searchCaption);
    }

    const filesPane = document.createElement("div");
    filesPane.className = "builder-sidebar-pane";
    filesPane.dataset.pane = "files";
    el.fileTree.parentNode.insertBefore(filesPane, el.fileTree);
    filesPane.appendChild(el.fileTree);

    ["search", "flow"].forEach(mode => {
      const pane = document.createElement("div");
      pane.className = "builder-sidebar-pane is-hidden";
      pane.dataset.pane = mode;
      pane.innerHTML = mode === "search"
        ? '<div class="builder-search-panel"><div class="builder-search-options"><label><input type="checkbox" disabled/> Match Case</label><label><input type="checkbox" disabled/> Regex</label></div></div><div id="builder-search-results" class="builder-search-results"></div><div id="builder-search-empty" class="builder-search-empty">' + icon("search", 42) + "<h4>Search across all files</h4><p>Use the search box above to find content across your project.</p></div>"
        : '<div class="builder-flow-empty">' + icon("sparkles", 42) + "<h4>Flows & automations</h4><p>This area is reserved for future publishing and automation controls.</p></div>";
      el.sidebarFooter.parentNode.insertBefore(pane, el.sidebarFooter);
    });

    el.sidebarFooter.innerHTML = '<button id="builder-footer-new" class="builder-footer-btn" type="button"><span>' + icon("plus", 18) + '</span><span>New</span></button><button id="builder-footer-upload" class="builder-footer-btn" type="button"><span>' + icon("upload", 18) + '</span><span>Upload</span></button><button id="builder-footer-preview" class="builder-footer-btn" type="button"><span>' + icon("eye", 18) + '</span><span>Preview</span></button>';
    el.codeHeader.innerHTML = '<div id="builder-code-tabs" class="builder-code-tabs"></div>';
    el.previewTabbar.innerHTML = '<div class="builder-preview-tab">' + icon("eye", 15) + '<span>Preview</span></div><div style="display:flex;align-items:center;padding-right:12px;color:rgba(255,255,255,.42);font-size:12px">Live canvas</div>';
    el.previewActions.innerHTML = '<button class="builder-preview-icon" data-device="mobile" type="button">' + icon("mobile", 15) + '</button><button class="builder-preview-icon" data-device="tablet" type="button">' + icon("tablet", 15) + '</button><button class="builder-preview-icon active" data-device="desktop" type="button">' + icon("desktop", 15) + '</button><button class="builder-preview-icon" data-preview-action="refresh" type="button">' + icon("refresh", 15) + '</button><button class="builder-preview-icon is-console" data-preview-action="console" type="button" title="Toggle Console"><span>&gt;_</span></button>';
    el.previewLoader.innerHTML = '<div class="builder-loader-mark">' + icon("refresh", 28) + '</div><h3 id="builder-preview-loader-title">Starting Preview...</h3><p id="builder-preview-loader-copy">Waiting for your store to report that it is ready...</p>';

    const stage = document.createElement("div");
    stage.id = "builder-preview-stage";
    stage.className = "builder-preview-stage";
    stage.innerHTML = '<div id="builder-preview-shell" class="builder-preview-shell"><iframe id="builder-preview-frame-real" class="builder-preview-frame" title="Store preview"></iframe></div>';
    el.previewLoader.insertAdjacentElement("afterend", stage);

    const ui = document.createElement("div");
    ui.innerHTML = '<div id="builder-publish-menu" class="builder-floating-card builder-publish-menu is-hidden"><div class="builder-floating-card-row"><div class="builder-floating-card-icon">' + icon("globe", 18) + '</div><div><strong>Publish to the world</strong><span>Publish the current snapshot runtime</span></div></div><div class="builder-floating-card-actions"><button id="builder-publish-cancel" class="builder-btn-secondary" type="button">Cancel</button><button id="builder-publish-confirm" class="builder-btn-primary" type="button">Publish</button></div></div><div id="builder-publish-progress" class="builder-floating-card builder-publish-progress is-hidden"><div class="builder-floating-card-row"><div class="builder-floating-card-icon is-spinning">' + icon("refresh", 18) + '</div><div><strong id="builder-publish-progress-title">Building...</strong><span id="builder-publish-progress-copy">Preparing snapshot publish</span></div></div><div id="builder-publish-steps" class="builder-publish-steps"></div><div id="builder-publish-log" class="builder-publish-log"></div></div><div id="builder-publish-success" class="builder-floating-card builder-publish-success is-hidden"><div class="builder-floating-card-row"><div class="builder-floating-card-icon is-success">' + icon("check", 18) + '</div><div><strong>Published!</strong><span>Snapshot storefront is now live</span></div></div><a id="builder-publish-success-link" class="builder-success-link" href="#" target="_blank" rel="noopener noreferrer"></a><div class="builder-floating-card-actions"><button id="builder-publish-done" class="builder-btn-secondary" type="button">Done</button></div></div><div id="builder-saving-toast" class="builder-toast builder-toast-dark is-hidden">' + icon("refresh", 16) + '<span id="builder-saving-toast-text">Saving project...</span></div><div id="builder-success-toast" class="builder-toast is-hidden">' + icon("check", 16) + '<span id="builder-success-toast-text">Saved</span></div>';
    el.editorCanvas.appendChild(ui);

    el.codeTabs = $("builder-code-tabs");
    el.searchResults = $("builder-search-results");
    el.searchEmpty = $("builder-search-empty");
    el.previewStage = $("builder-preview-stage");
    el.previewShell = $("builder-preview-shell");
    el.previewFrame = $("builder-preview-frame-real");
    el.publishMenu = $("builder-publish-menu");
    el.publishProgress = $("builder-publish-progress");
    el.publishSuccess = $("builder-publish-success");
    el.publishSteps = $("builder-publish-steps");
    el.publishLog = $("builder-publish-log");
    el.publishProgressTitle = $("builder-publish-progress-title");
    el.publishProgressCopy = $("builder-publish-progress-copy");
    el.publishSuccessLink = $("builder-publish-success-link");
    el.savingToast = $("builder-saving-toast");
    el.savingToastText = $("builder-saving-toast-text");
    el.successToast = $("builder-success-toast");
    el.successToastText = $("builder-success-toast-text");
    el.footerNew = $("builder-footer-new");
    el.footerUpload = $("builder-footer-upload");
    el.footerPreview = $("builder-footer-preview");
    el.sidebarPanes = Array.from(el.sidebarContent.querySelectorAll("[data-pane]"));
    setupCodeEditorSurface();
    dockPreviewIntoMainPane();
    ensureConsolePanel();
    applyEditorSidebarLayout();
  }

  function setSidebarMode(mode) {
    state.sidebarMode = mode;
    applyEditorSidebarLayout();
    el.sidebarPanes.forEach(pane => pane.classList.toggle("is-hidden", pane.dataset.pane !== mode));
    el.toolbar.querySelectorAll("[data-mode]").forEach(button => button.classList.toggle("active", button.dataset.mode === mode));
  }

  function buildTree(paths) {
    const root = { folders: {}, files: [] };
    paths.forEach(path => {
      const parts = path.split("/");
      let cursor = root;
      parts.forEach((part, index) => {
        if (index === parts.length - 1) cursor.files.push({ name: part, path });
        else {
          const key = parts.slice(0, index + 1).join("/");
          cursor.folders[part] = cursor.folders[part] || { path: key, folders: {}, files: [] };
          cursor = cursor.folders[part];
        }
      });
    });
    return root;
  }

  function renderBranch(branch, depth) {
    const folders = Object.keys(branch.folders).sort((a, b) => a.localeCompare(b)).map(name => {
      const folder = branch.folders[name];
      const expanded = state.expanded[folder.path] !== false;
      return '<div class="builder-tree-node"><button class="builder-tree-folder" type="button" data-toggle-folder="' + escapeHtml(folder.path) + '" style="padding-left:' + (10 + depth * 14) + 'px"><span class="builder-tree-arrow">' + icon(expanded ? "down" : "right", 12) + '</span><span class="builder-tree-icon is-folder">' + icon("folder", 15) + '</span><span class="builder-tree-label">' + escapeHtml(name) + '</span></button><div class="builder-tree-children' + (expanded ? "" : " builder-hidden") + '">' + renderBranch(folder, depth + 1) + "</div></div>";
    }).join("");
    const files = branch.files.sort((a, b) => a.name.localeCompare(b.name)).map(file => {
      const meta = fileIcon(file.path);
      return '<button class="builder-tree-file' + (file.path === state.openFile ? ' is-active' : '') + '" type="button" data-open-file="' + escapeHtml(file.path) + '" style="padding-left:' + (34 + depth * 14) + 'px"><span class="builder-tree-icon ' + meta.tint + '">' + icon(meta.type, 15) + '</span><span class="builder-tree-label">' + escapeHtml(file.name) + "</span></button>";
    }).join("");
    return folders + files;
  }

  function renderFileTree() {
    const term = String(el.editorSearch.value || "").trim().toLowerCase();
    const keys = Object.keys(state.files).filter(path => !term || path.toLowerCase().includes(term)).sort((a, b) => a.localeCompare(b));
    el.fileTree.innerHTML = renderBranch(buildTree(keys), 0) || '<div class="builder-search-empty">' + icon("search", 36) + "<h4>No files found</h4><p>Try another file name.</p></div>";
    el.fileTree.querySelectorAll("[data-open-file]").forEach(node => node.addEventListener("click", () => { openFile(node.getAttribute("data-open-file") || ""); renderFileTree(); }));
    el.fileTree.querySelectorAll("[data-toggle-folder]").forEach(node => node.addEventListener("click", () => { const path = node.getAttribute("data-toggle-folder") || ""; state.expanded[path] = state.expanded[path] === false; renderFileTree(); }));
  }

  function renderSearchResults() {
    const query = String(el.editorSearch.value || "").trim().toLowerCase();
    if (!query) {
      el.searchResults.innerHTML = "";
      el.searchEmpty.classList.remove("builder-hidden");
      return;
    }
    const matches = Object.keys(state.files).map(path => {
      const content = String(state.files[path] || "").toLowerCase();
      const index = content.indexOf(query);
      return index === -1 ? null : { path, snippet: String(state.files[path] || "").slice(Math.max(0, index - 40), index + query.length + 80).replace(/\s+/g, " ").trim() };
    }).filter(Boolean).slice(0, 40);
    el.searchEmpty.classList.toggle("builder-hidden", matches.length > 0);
    el.searchResults.innerHTML = matches.map(match => '<button class="builder-search-result" type="button" data-open-search-file="' + escapeHtml(match.path) + '"><div class="builder-search-result-path">' + escapeHtml(match.path) + '</div><div class="builder-search-result-snippet">' + escapeHtml(match.snippet || "Match found") + "</div></button>").join("");
    el.searchResults.querySelectorAll("[data-open-search-file]").forEach(node => node.addEventListener("click", () => { setSidebarMode("files"); openFile(node.getAttribute("data-open-search-file") || ""); renderFileTree(); }));
  }

  function renderTabs() {
    const tabs = state.project && state.project.openTabs || [];
    const previewTab = '<div class="builder-tab preview-tab' + (state.activePane === "preview" ? ' is-active' : '') + '" data-preview-tab>' + icon("eye", 14) + '<span>Preview</span></div>';
    if (!tabs.length) { el.codeTabs.innerHTML = previewTab + '<div class="builder-tab-empty">No files open</div>'; const onlyPreviewTab = el.codeTabs.querySelector("[data-preview-tab]"); if (onlyPreviewTab) onlyPreviewTab.addEventListener("click", () => openPreview()); return; }
    el.codeTabs.innerHTML = previewTab + tabs.map(path => '<div class="builder-tab' + (state.activePane === "code" && path === state.openFile ? ' is-active' : '') + '" data-tab="' + escapeHtml(path) + '"><span>' + escapeHtml(fileName(path)) + '</span><button class="builder-tab-close" type="button" data-close-tab="' + escapeHtml(path) + '">&times;</button></div>').join("");
    el.codeTabs.querySelectorAll("[data-tab]").forEach(node => node.addEventListener("click", event => { if (event.target.closest("[data-close-tab]")) return; openFile(node.getAttribute("data-tab") || ""); renderFileTree(); }));
    el.codeTabs.querySelectorAll("[data-close-tab]").forEach(node => node.addEventListener("click", event => {
      event.stopPropagation();
      const path = node.getAttribute("data-close-tab") || "";
      state.project.openTabs = state.project.openTabs.filter(item => item !== path);
      if (state.openFile === path) state.openFile = state.project.openTabs[state.project.openTabs.length - 1] || "";
      openFile(state.openFile);
      renderFileTree();
    }));
    const previewTabButton = el.codeTabs.querySelector("[data-preview-tab]");
    if (previewTabButton) previewTabButton.addEventListener("click", () => openPreview());
  }

  function openFile(path) {
    state.openFile = path || "";
    state.activePane = "code";
    if (state.project && path && !state.project.openTabs.includes(path)) state.project.openTabs.push(path);
    renderTabs();
    if (!state.openFile) {
      el.codeTextarea.value = "";
      if (el.codeHighlight) el.codeHighlight.innerHTML = "";
      if (el.codeGutter) el.codeGutter.innerHTML = "";
      renderMainPane();
      return;
    }
    el.codeTextarea.value = state.files[state.openFile] || "";
    renderCodeDecorations();
    applyEditorPreferences();
    renderMainPane();
  }

  async function updatePreview() {
    if (!state.store) return;
    const loadToken = beginPreviewLoad({
      title: "Starting Preview...",
      text: isTemplateStore(state.store)
        ? "Building the template preview and checking runtime errors..."
        : "Loading the latest editor files into preview..."
    });
    if (state.objectUrl) { URL.revokeObjectURL(state.objectUrl); state.objectUrl = ""; }
    revokeTemplatePreviewAssets();
    state.runtimeConsoleMessages = [];
    state.consoleDismissedIds = [];
    renderConsoleMessages();
    if (isTemplateStore(state.store)) {
      state.previewCatalogData = buildPreviewCatalog();
      state.previewCatalogSignature = serializePreviewCatalog(buildPreviewCatalog());
      const previewUrl = (typeof window.clypexResolveHref === "function" ? window.clypexResolveHref("builder-template-aurex-preview.php") : "builder-template-aurex-preview.php")
        + "?storeId=" + encodeURIComponent(String(state.store.id || ""))
        + "&t=" + Date.now();
      el.previewFrame.removeAttribute("srcdoc");
      el.previewFrame.src = previewUrl;
      return;
    }
    const html = state.files["index.html"] || "<!doctype html><html><body></body></html>";
    const css = state.files["style.css"] || "";
    state.objectUrl = URL.createObjectURL(new Blob([html.includes("</head>") ? html.replace("</head>", "<style>" + css + "</style></head>") : "<style>" + css + "</style>" + html], { type: "text/html" }));
    el.previewFrame.removeAttribute("srcdoc");
    el.previewFrame.src = state.objectUrl;
  }

  function openEditor(store) {
    state.store = store;
    stopTemplatePreviewWatcher();
    togglePublishCard("publishMenu", false);
    togglePublishCard("publishProgress", false);
    togglePublishCard("publishSuccess", false);
    hideSavingToast();
    if (typeof storeApi.setActiveStore === "function") storeApi.setActiveStore(store.id);
    state.project = normalizeProject(store, getBuilderProject(store.id));
    state.files = clone(state.project.files);
    state.openFile = state.project.openFile || "";
    state.sidebarMode = state.project.ui.sidebarMode || "files";
    state.activePane = "preview";
    state.previewDevice = "desktop";
    resetConsoleState();
    Object.keys(state.files).forEach(path => path.split("/").slice(0, -1).forEach((_, index, parts) => { state.expanded[parts.slice(0, index + 1).join("/")] = true; }));
    el.builderWorkspace.classList.add("is-hidden");
    el.editorScreen.classList.remove("is-hidden");
    el.editorStoreName.textContent = store.name;
    setPreviewLoading(true, {
      title: "Starting Preview...",
      text: "Waiting for your store to report that it is ready..."
    });
    clearTimeout(state.editorBootTimer);
    state.editorBootTimer = setTimeout(() => {
      applyEditorSidebarLayout();
      setSidebarMode(state.sidebarMode);
      renderFileTree();
      renderSearchResults();
      renderTabs();
      renderMainPane();
      applyEditorPreferences();
      setPreviewDevice(state.previewDevice);
      runProjectDiagnostics("open");
      startTemplatePreviewWatcher();
      if (isTemplateStore(state.store)) {
        syncTemplatePreviewCatalog(true);
      } else {
        updatePreview();
      }
    }, 250);
  }

    function bindEvents() {
      el.builderAvatar.textContent = initials();
      updateCreateTemplateLabel();
      renderStores();
    el.createStoreSubmit.disabled = !el.storeNameInput.value.trim();
    el.openBuilderBtn.addEventListener("click", () => { el.builderApp.classList.add("is-open"); el.builderLoading.classList.remove("is-hidden"); el.builderWorkspace.classList.add("is-hidden"); clearTimeout(state.bootTimer); state.bootTimer = setTimeout(() => { el.builderLoading.classList.add("is-hidden"); el.builderWorkspace.classList.remove("is-hidden"); }, 900); });
    el.previewStoreBtn.addEventListener("click", async () => {
      const previewWindow = window.open("", "_blank");
      const publishResult = await publishCurrentStore();
      if (!publishResult || publishResult.success !== true) {
        if (previewWindow && !previewWindow.closed) previewWindow.close();
        showNote((publishResult && publishResult.message) || "Publish failed");
        return;
      }
      const target = getLiveStorefrontUrl(state.store && state.store.id, publishResult);
      openExternal(target, previewWindow);
      });
    if (el.goSettingsBtn) el.goSettingsBtn.addEventListener("click", () => openSettingsPage());
    if (el.configureDomainBtn) el.configureDomainBtn.addEventListener("click", () => openSettingsPage("domain"));
    if (el.contactTelegramBtn) el.contactTelegramBtn.addEventListener("click", () => openExternal(TELEGRAM_SHARE_URL));
    el.builderBackBtn.addEventListener("click", () => { stopTemplatePreviewWatcher(); el.builderApp.classList.remove("is-open"); el.editorScreen.classList.add("is-hidden"); });
      el.builderCreateBtn.addEventListener("click", () => setModalState(el.choiceModalRoot, true));
      el.builderBrowseBtn.addEventListener("click", () => {
        const templatesSection = document.getElementById("builder-template-aurex");
        if (templatesSection && typeof templatesSection.scrollIntoView === "function") {
          templatesSection.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
      el.builderTemplateAurex.addEventListener("click", () => openCreateStoreForm(TEMPLATE_ID, "template"));
      el.startScratchBtn.addEventListener("click", () => openCreateStoreForm("blank", "scratch"));
      el.changeTemplateBtn.addEventListener("click", () => { setModalState(el.formModalRoot, false); setModalState(el.choiceModalRoot, true); });
      el.formBackBtn.addEventListener("click", () => { setModalState(el.formModalRoot, false); setModalState(el.choiceModalRoot, true); });
      el.storeNameInput.addEventListener("input", () => { el.createStoreSubmit.disabled = !el.storeNameInput.value.trim(); });
      el.createStoreSubmit.addEventListener("click", () => { const name = el.storeNameInput.value.trim(); if (!name) return; const created = createBuilderStore({ name, template: state.createTemplate || "blank", source: state.createSource || "scratch", status: "draft" }); state.stores = getBuilderStores(); el.storeNameInput.value = ""; setModalState(el.formModalRoot, false); renderStores(); openEditor(created); });
    el.storeSearchInput.addEventListener("input", event => { state.query = event.target.value || ""; renderStores(); });
    el.editorBack.addEventListener("click", () => { persist(true); stopTemplatePreviewWatcher(); el.editorScreen.classList.add("is-hidden"); el.builderWorkspace.classList.remove("is-hidden"); });
    el.editorSave.addEventListener("click", () => { persist(false); if (isTemplateStore(state.store)) scheduleTemplatePreviewRefresh(); });
    el.editorPublish.addEventListener("click", () => {
      if (!state.store) return;
      togglePublishCard("publishSuccess", false);
      togglePublishCard("publishProgress", false);
      togglePublishCard("publishMenu", true);
    });
    el.editorSettings.innerHTML = icon("gear", 15) + "Settings";
    el.editorSettings.addEventListener("click", () => openSettingsModal("general"));
    el.toolbar.innerHTML = '<button class="builder-tool-icon active" type="button" data-mode="files">' + icon("folder", 17) + '</button><button class="builder-tool-icon" type="button" data-mode="search">' + icon("search", 17) + '</button><button class="builder-tool-icon" type="button" data-mode="flow">' + icon("grid", 17) + '</button><div class="builder-tool-spacer"></div><button class="builder-tool-icon" type="button" data-settings-shortcut>' + icon("gear", 17) + '</button>';
    el.toolbar.querySelectorAll("[data-mode]").forEach(button => button.addEventListener("click", () => {
      const mode = button.getAttribute("data-mode") || "files";
      setSidebarMode(mode);
      if (mode === "search") renderSearchResults();
    }));
    el.toolbar.querySelector("[data-settings-shortcut]").addEventListener("click", () => el.editorSettings.click());
    el.sidebarSection.querySelectorAll("[data-link]").forEach(button => button.addEventListener("click", () => {
      const key = button.getAttribute("data-link") || "";
      if (key === "theme-colors") openSettingsModal("theme", "colors");
      else if (key === "fonts") openSettingsModal("theme", "fonts");
      else if (key === "images") openSettingsModal("images");
      else if (key === "seo") openSettingsModal("seo", "global");
    }));
    el.editorSearch.addEventListener("input", () => { if (state.sidebarMode === "search") renderSearchResults(); else renderFileTree(); });
    el.codeTextarea.addEventListener("input", () => { if (!state.openFile) return; state.files[state.openFile] = el.codeTextarea.value; renderCodeDecorations(); if (isTemplateStore(state.store)) scheduleTemplatePreviewRefresh(); else updatePreview(); if (state.sidebarMode === "search") renderSearchResults(); clearTimeout(state.noteTimer); if (getProjectSettingsState().editor.autoSave !== false) state.noteTimer = setTimeout(() => persist(true), 800); });
    el.previewActions.querySelectorAll("[data-device]").forEach(button => button.addEventListener("click", () => setPreviewDevice(button.getAttribute("data-device") || "desktop")));
    el.previewActions.querySelectorAll("[data-preview-action]").forEach(button => button.addEventListener("click", async () => {
      const action = button.getAttribute("data-preview-action") || "";
      if (action === "refresh") {
        runProjectDiagnostics("refresh");
        try {
          if (isTemplateStore(state.store)) {
            clearTimeout(state.templateBuildTimer);
            await syncTemplatePreviewCatalog(true);
          } else {
            await updatePreview();
          }
          showNote("Preview refreshed", true);
        } catch (error) {
          pushRuntimeConsoleMessage("error", error && error.message ? error.message : "Preview reload failed");
          showNote(error && error.message ? error.message : "Preview reload failed");
        }
        return;
      }
      if (action === "console") toggleConsole();
    }));
    $("builder-publish-cancel").addEventListener("click", () => togglePublishCard("publishMenu", false));
    $("builder-publish-done").addEventListener("click", () => togglePublishCard("publishSuccess", false));
    $("builder-publish-confirm").addEventListener("click", async () => {
      try {
        await handlePublishFlow();
      } catch (error) {
        showNote(error && error.message ? error.message : "Publish failed");
      }
    });
    el.previewFrame.addEventListener("load", () => {
      if (!state.previewReady) finalizePreviewLoad(state.previewLoadToken);
    });
    window.addEventListener("message", event => {
      const payload = event && event.data;
      if (!payload || payload.source !== "clypex-builder-preview") return;
      if (state.store && payload.storeId && String(payload.storeId) !== String(state.store.id || "")) return;
      if (payload.type === "ready") {
        sendCatalogToPreviewFrame();
        finalizePreviewLoad(state.previewLoadToken);
        return;
      }
      if (payload.type === "console") {
        pushRuntimeConsoleMessage(payload.level, payload.message);
      }
    });
      el.footerNew.addEventListener("click", () => setModalState(el.choiceModalRoot, true));
      el.footerUpload.addEventListener("click", () => setModalState(el.choiceModalRoot, true));
    el.footerPreview.addEventListener("click", () => openPreview());
    ["clypex:settings-updated", "clypex:products-updated", "clypex:categories-updated", "clypex:builder-stores-updated"].forEach(eventName => {
      window.addEventListener(eventName, () => {
        if (state.previewSyncBusy) return;
        state.stores = getBuilderStores();
        renderStores();
        if (state.store && isTemplateStore(state.store)) {
          syncTemplatePreviewCatalog(true);
        } else if (state.store) {
          updatePreview();
        }
      });
    });
    window.addEventListener("storage", event => {
      if (state.previewSyncBusy) return;
      const key = String(event && event.key || "");
      if (!/^clypex_(store_settings|active_store|builder_stores|builder_projects|products|categories)_v1(?:__.*)?$/i.test(key)) {
        return;
      }
      state.stores = getBuilderStores();
      if (state.store && isTemplateStore(state.store)) {
        syncTemplatePreviewCatalog(true);
      } else if (state.store) {
        updatePreview();
      }
    });
  }

  ensureStyle();
  ensureSidebarRefinement();
  ensureTabPreviewLayout();
  ensurePreviewConsoleStyle();
  ensureBuilderChromeStyle();
  ensureSettingsModalStyle();
  ensureSettingsModal();
  ensureDeleteStoreModal();
  mountSidebar();
  bindEvents();
})();

