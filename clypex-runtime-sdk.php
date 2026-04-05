<?php
require_once __DIR__ . '/config.php';

header('Content-Type: application/javascript; charset=utf-8');
?>
(function () {
  var globalRef = typeof globalThis !== "undefined" ? globalThis : window;

  function getRuntimeData() {
    return globalRef.__CLYPEX_STOREFRONT__ && typeof globalRef.__CLYPEX_STOREFRONT__ === "object"
      ? globalRef.__CLYPEX_STOREFRONT__
      : {};
  }

  function getState() {
    var runtimeData = getRuntimeData();
    var storeInfo = runtimeData.store && typeof runtimeData.store === "object" ? runtimeData.store : {};
    var settings = runtimeData.settings && typeof runtimeData.settings === "object" ? runtimeData.settings : {};
    var rawProducts = Array.isArray(runtimeData.products) ? runtimeData.products : [];
    var rawCategories = Array.isArray(runtimeData.categories) ? runtimeData.categories : [];
    var rawCoupons = Array.isArray(runtimeData.coupons) ? runtimeData.coupons : [];
    var rawReviews = Array.isArray(runtimeData.reviews) ? runtimeData.reviews : [];
    var rawDialogs = Array.isArray(runtimeData.dialogs) ? runtimeData.dialogs : [];
    var affiliateProgram = runtimeData.affiliateProgram && typeof runtimeData.affiliateProgram === "object"
      ? runtimeData.affiliateProgram
      : {};
    var stripeIntegration = runtimeData.stripeIntegration && typeof runtimeData.stripeIntegration === "object"
      ? runtimeData.stripeIntegration
      : null;

    var storeProducts = rawProducts.map(normalizeProduct);
    var storeCategories = rawCategories.map(normalizeCategory);

    return {
      runtimeData: runtimeData,
      storeInfo: storeInfo,
      settings: settings,
      rawProducts: rawProducts,
      rawCategories: rawCategories,
      rawCoupons: rawCoupons,
      rawReviews: rawReviews,
      rawDialogs: rawDialogs,
      affiliateProgram: affiliateProgram,
      stripeIntegration: stripeIntegration,
      storeProducts: storeProducts,
      storeCategories: storeCategories
    };
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function normalizedStoreId() {
    var state = getState();
    return String(state.storeInfo.id || state.settings.storeId || "default-store").trim() || "default-store";
  }

  function basketStorageKey() {
    return "clypex_storefront_basket_" + normalizedStoreId();
  }

  function readBasket() {
    try {
      var raw = globalRef.localStorage ? globalRef.localStorage.getItem(basketStorageKey()) : "[]";
      var parsed = JSON.parse(raw || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function writeBasket(items) {
    try {
      if (globalRef.localStorage) {
        globalRef.localStorage.setItem(basketStorageKey(), JSON.stringify(Array.isArray(items) ? items : []));
      }
    } catch (error) {}
  }

  function normalizeVariant(variant, variantIndex) {
    var raw = variant && typeof variant === "object" ? variant : {};
    return {
      id: String(raw.id || ("variant_" + variantIndex)),
      name: String(raw.name || "Default"),
      cost: Number(raw.cost != null ? raw.cost : raw.price || 0),
      price: Number(raw.cost != null ? raw.cost : raw.price || 0),
      description: String(raw.description || ""),
      stockMode: Number(raw.stockMode != null ? raw.stockMode : 1),
      stock: Number(raw.stock || raw.stockQuantity || 0),
      stockQuantity: Number(raw.stock || raw.stockQuantity || 0),
      order: Number(raw.order || variantIndex)
    };
  }

  function normalizeVisibility(value) {
    if (typeof value === "number" && isFinite(value)) {
      return value;
    }

    var normalized = String(value || "").trim().toLowerCase();
    if (normalized === "unlisted") return 1;
    if (normalized === "private") return 2;
    return 0;
  }

  function normalizeImageNames(raw) {
    if (Array.isArray(raw.imageNames) && raw.imageNames.length) {
      return raw.imageNames.map(String).filter(Boolean);
    }

    if (Array.isArray(raw.images) && raw.images.length) {
      return raw.images.map(function (image) {
        if (!image || typeof image !== "object") return "";
        return String(image.data || image.url || image.src || "").trim();
      }).filter(Boolean);
    }

    if (typeof raw.image === "string" && raw.image.trim()) {
      return [raw.image.trim()];
    }

    return [];
  }

  function normalizeProduct(product, index) {
    var raw = product && typeof product === "object" ? product : {};
    var variants = Array.isArray(raw.variants) && raw.variants.length
      ? raw.variants.map(normalizeVariant)
      : [normalizeVariant({
          id: String(raw.id || ("product_" + index)) + "_default",
          name: "Default",
          cost: Number(raw.price || 0),
          stockMode: Number(raw.stockMode != null ? raw.stockMode : 1),
          stock: Number(raw.stock || 0)
        }, 0)];

    return {
      id: String(raw.id || ("product_" + index)),
      slug: String(raw.slug || raw.id || ("product-" + index)),
      name: String(raw.name || "Untitled Product"),
      description: String(raw.description || ""),
      imageNames: normalizeImageNames(raw),
      metadata: typeof raw.metadata === "string" ? raw.metadata : (raw.metadata ? JSON.stringify(raw.metadata) : ""),
      visibility: normalizeVisibility(raw.visibility),
      isBestSeller: Boolean(raw.isBestSeller || raw.bestSeller || raw.popular),
      order: Number(raw.order || index),
      variants: variants
    };
  }

  function normalizeCategory(category, index) {
    var raw = category && typeof category === "object" ? category : {};
    var productIds = Array.isArray(raw.products)
      ? raw.products.map(String)
      : (Array.isArray(raw.productIds) ? raw.productIds.map(String) : []);

    return {
      id: String(raw.id || ("category_" + index)),
      name: String(raw.name || "Category"),
      slug: String(raw.slug || raw.id || ("category-" + index)),
      visibility: normalizeVisibility(raw.visibility),
      order: Number(raw.order || index),
      productCount: Number(raw.productCount != null ? raw.productCount : productIds.length),
      imageName: String(raw.imageName || ""),
      products: productIds
    };
  }

  function findProduct(idOrSlug) {
    var state = getState();
    var target = String(idOrSlug || "").trim();
    return state.storeProducts.find(function (item) {
      return item.id === target || item.slug === target;
    }) || null;
  }

  function findVariant(product, variantId) {
    var target = String(variantId || "").trim();
    var variants = product && Array.isArray(product.variants) ? product.variants : [];
    return variants.find(function (item) { return item.id === target; }) || variants[0] || null;
  }

  function basketSnapshot() {
    return readBasket().map(function (item) {
      var product = findProduct(item.productId) || {};
      var variant = findVariant(product, item.variantId) || {};
      return {
        productId: item.productId,
        variantId: item.variantId,
        quantity: Math.max(1, Number(item.quantity || 1)),
        name: product.name || "Product",
        price: Number(variant.cost || 0),
        image: Array.isArray(product.imageNames) && product.imageNames[0] ? product.imageNames[0] : ""
      };
    });
  }

  function createFormatter() {
    var state = getState();
    var settings = state.settings || {};
    var currency = String(settings.currency || settings.storeCurrency || "EUR").toUpperCase();
    var locale = String(settings.locale || "en-US");
    var formatter;
    try {
      formatter = new Intl.NumberFormat(locale, { style: "currency", currency: currency });
    } catch (error) {
      formatter = new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR" });
    }

    if (typeof formatter.formatPrice !== "function") {
      formatter.formatPrice = function (value, explicitCurrency) {
        try {
          return new Intl.NumberFormat(locale, {
            style: "currency",
            currency: String(explicitCurrency || currency || "EUR").toUpperCase()
          }).format(Number(value || 0));
        } catch (error) {
          return formatter.format(Number(value || 0));
        }
      };
    }

    return formatter;
  }

  function visibleProductReviews(productId) {
    var state = getState();
    var target = String(productId || "").trim();
    return state.rawReviews
      .filter(function (review) {
        if (!review || typeof review !== "object") return false;
        if (target && String(review.productId || "") !== target) return false;
        return !review.flagged;
      })
      .map(function (review, index) {
        return {
          id: String(review.id || ("review_" + index)),
          rating: Math.max(1, Math.min(5, Number(review.rating || 5))),
          reason: String(review.body || review.reason || review.title || ""),
          title: String(review.title || ""),
          productId: String(review.productId || ""),
          reply: String(review.replyText || review.reply || ""),
          dateCreated: review.createdAt ? new Date(Number(review.createdAt)).toISOString() : new Date().toISOString(),
          author: String(review.customerName || review.author || "Anonymous")
        };
      });
  }

  function buildStorePayload() {
    var state = getState();
    return {
      id: normalizedStoreId(),
      name: String(state.storeInfo.name || state.settings.storeName || "Store"),
      slug: String(state.storeInfo.slug || state.settings.storeUrl || ""),
      description: String(state.storeInfo.description || state.settings.description || ""),
      products: clone(state.storeProducts),
      categories: clone(state.storeCategories),
      coupons: clone(state.rawCoupons),
      dialogs: clone(state.rawDialogs),
      affiliateProgram: clone(state.affiliateProgram),
      paymentMethods: state.stripeIntegration ? [clone(state.stripeIntegration)] : []
    };
  }

  function resolveLogoUrl() {
    var state = getState();
    return String(
      state.settings.logoDataUrl ||
      state.settings.logoUrl ||
      state.settings.storeLogo ||
      "/assets/brand/clypex-icon.png"
    );
  }

  function resolveBannerUrl() {
    var state = getState();
    return String(
      state.settings.bannerDataUrl ||
      state.settings.bannerUrl ||
      state.settings.storeBanner ||
      ""
    );
  }

  var api = {
    init: function (storeId) {
      if (storeId) {
        var state = getState();
        var nextRuntimeData = state.runtimeData && typeof state.runtimeData === "object"
          ? clone(state.runtimeData)
          : {};
        var nextStore = nextRuntimeData.store && typeof nextRuntimeData.store === "object"
          ? clone(nextRuntimeData.store)
          : {};
        var nextSettings = nextRuntimeData.settings && typeof nextRuntimeData.settings === "object"
          ? clone(nextRuntimeData.settings)
          : {};
        nextStore.id = String(storeId);
        if (!nextSettings.storeId) nextSettings.storeId = String(storeId);
        nextRuntimeData.store = nextStore;
        nextRuntimeData.settings = nextSettings;
        globalRef.__CLYPEX_STOREFRONT__ = nextRuntimeData;
      }
      return Promise.resolve({ success: true });
    },
    getStore: function () {
      return Promise.resolve({ success: true, data: buildStorePayload() });
    },
    getProduct: function (idOrSlug) {
      var product = findProduct(idOrSlug);
      return Promise.resolve(product ? { success: true, data: clone(product) } : { success: false, message: "Product not found", data: null });
    },
    getProductReviews: function (productId) {
      return Promise.resolve({ success: true, data: visibleProductReviews(productId), pages: 1 });
    },
    getStoreLogoUrl: function () {
      return Promise.resolve(resolveLogoUrl());
    },
    getStoreBannerUrl: function () {
      return Promise.resolve(resolveBannerUrl());
    },
    createFormatter: function () {
      return Promise.resolve(createFormatter());
    },
    getBasket: function () {
      return basketSnapshot();
    },
    addToBasket: function (productId, variantId, quantity) {
      var items = readBasket();
      var targetProductId = String(productId || "").trim();
      var targetVariantId = String(variantId || "").trim();
      var nextQuantity = Math.max(1, Number(quantity || 1));
      var existing = items.find(function (item) {
        return item.productId === targetProductId && item.variantId === targetVariantId;
      });
      if (existing) {
        existing.quantity += nextQuantity;
      } else {
        items.push({
          productId: targetProductId,
          variantId: targetVariantId,
          quantity: nextQuantity
        });
      }
      writeBasket(items);
    },
    removeFromBasket: function (productId, variantId) {
      var targetProductId = String(productId || "").trim();
      var targetVariantId = String(variantId || "").trim();
      writeBasket(readBasket().filter(function (item) {
        return !(item.productId === targetProductId && item.variantId === targetVariantId);
      }));
    },
    clearBasket: function () {
      writeBasket([]);
    },
    checkout: function (email, couponCode) {
      var state = getState();
      var items = basketSnapshot();
      if (!items.length) {
        return Promise.resolve({ success: false, message: "Your cart is empty." });
      }
      if (!String(email || "").trim()) {
        return Promise.resolve({ success: false, message: "Email is required." });
      }

      var code = String(couponCode || "").trim().toLowerCase();
      if (code) {
        var coupon = state.rawCoupons.find(function (item) {
          return item && String(item.code || "").trim().toLowerCase() === code;
        });
        if (!coupon) {
          return Promise.resolve({ success: false, message: "Coupon code is invalid." });
        }
      }

      if (!state.stripeIntegration || state.stripeIntegration.provider !== "stripe") {
        return Promise.resolve({
          success: false,
          message: "Payment method is not configured yet. Connect Stripe in the panel first."
        });
      }

      return Promise.resolve({
        success: false,
        message: "Stripe is connected, but live checkout flow has not been wired into the storefront yet."
      });
    }
  };

  globalRef.clypex = api;
  globalRef.komerza = api;
})();
