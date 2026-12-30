/* ==========================================================================
   SZ Perfumes & Presentes — Lógica da Vitrine (Loja)
   ========================================================================== */

(function () {
  "use strict";

  var config = window.SZ_CONFIG || {};
  var BRAND_META = window.SZ_BRAND_META || {};
  var CATEGORIES = window.SZ_CATEGORIES || [];
  var PRODUCTS_CACHE_KEY = "sz_products_cache_v1";
  var CART_STORAGE_KEY = "sz_cart";
  var THEME_STORAGE_KEY = "sz_theme";
  var toastTimer = null;
  var pendingDeepLinkProduct = null;

  var ICON_HEART =
    '<svg class="ico ico-sm" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>' +
    "</svg>";

  var ICON_BAG_PLUS =
    '<svg class="ico ico-sm" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/>' +
    '<path d="M3 6h18"/><path d="M12 10v6"/><path d="M9 13h6"/>' +
    "</svg>";

  var ICON_CHECK =
    '<svg class="ico ico-sm" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M20 6 9 17l-5-5"/>' +
    "</svg>";

  var cachedProducts = loadCachedProducts();
  var hasRemoteSupabase = Boolean(config.SUPABASE_URL && config.SUPABASE_PUBLISHABLE_KEY);

  var state = {
    products: cachedProducts
      ? cachedProducts.map(attachSlugKey)
      : (hasRemoteSupabase ? [] : (window.SZ_FALLBACK_PRODUCTS || []).map(attachSlugKey)),
    isLoadingCatalog: Boolean(!cachedProducts && hasRemoteSupabase),
    deliveryZones: [],
    selectedZoneValue: "",
    appliedCoupon: null,
    cart: loadSavedCart(),
    favs: loadSavedFavs(),
    category: "Todos",
    brand: "Todas",
    gender: "Todos",
    onlyAvailableSplash: false,
    activeModalKey: null,
    deliveryMode: "Entrega",
    paymentMode: "Pix"
  };

  /* ------------------------------------------------------------------------
     1. Utilitários & Persistência Local (Tema, Cache de Catálogo, Sacola)
     ------------------------------------------------------------------------ */
  function $(id) {
    return document.getElementById(id);
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatMoney(value) {
    return "R$ " + Number(value || 0).toFixed(2).replace(".", ",");
  }

  function formatPhoneDigits(raw) {
    var d = String(raw || "").replace(/\D/g, "").slice(0, 11);
    if (!d) return "";
    if (d.length <= 2) return "(" + d;
    if (d.length <= 6) return "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length <= 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
    return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
  }

  function normalizeText(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f.]/g, "");
  }

  function attachSlugKey(item, index) {
    var key = normalizeText(item.category + "-" + item.brand + "-" + item.name)
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    var stockQty = item.stockQty != null
      ? Math.max(0, Math.trunc(Number(item.stockQty)))
      : (item.inStock !== false ? 99 : 0);

    return Object.assign({}, item, {
      key: key || String(index),
      legacyIndex: String(index),
      stockQty: stockQty
    });
  }

  function loadCachedProducts() {
    try {
      var raw = localStorage.getItem(PRODUCTS_CACHE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  function saveCachedProducts(productList) {
    try {
      localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(productList));
    } catch (e) { /* ignora quota/modo privado */ }
  }

  function loadSavedCart() {
    try {
      var parsed = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "{}");
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
      var clean = {};
      Object.keys(parsed).forEach(function (k) {
        var q = Math.trunc(Number(parsed[k]));
        if (q > 0 && q <= 99) clean[k] = q;
      });
      return clean;
    } catch (e) {
      return {};
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
    } catch (e) { /* ignora modo privado restrito */ }
  }

  function reconcileCartWithStock() {
    if (state.isLoadingCatalog || !state.products.length) return;
    var changed = false;
    Object.keys(state.cart).forEach(function (key) {
      var item = findProduct(key);
      if (!item || !item.inStock || item.stockQty <= 0) {
        delete state.cart[key];
        changed = true;
      } else if (item.stockQty > 0 && state.cart[key] > item.stockQty) {
        state.cart[key] = item.stockQty;
        changed = true;
      }
    });
    if (changed) saveCart();
  }

  function applySavedTheme() {
    try {
      var saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "light" || saved === "dark") {
        document.documentElement.setAttribute("data-theme", saved);
      }
    } catch (e) { /* ignora modo privado restrito */ }
  }

  function findProduct(key) {
    for (var i = 0; i < state.products.length; i++) {
      if (state.products[i].key === key) return state.products[i];
    }
    return null;
  }

  function findProductByDeepLink(param) {
    if (!param) return null;
    var raw = String(param).trim();
    if (!raw) return null;

    var exact = findProduct(raw);
    if (exact) return exact;

    var norm = normalizeText(raw).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    for (var i = 0; i < state.products.length; i++) {
      var p = state.products[i];
      if (p.key === norm || (p.id != null && String(p.id) === raw)) {
        return p;
      }
    }
    for (var j = 0; j < state.products.length; j++) {
      if (state.products[j].key.indexOf(norm) > -1) {
        return state.products[j];
      }
    }
    return null;
  }

  function syncUrlProductParam(productKey) {
    if (!window.history || !window.history.replaceState) return;
    try {
      var u = new URL(window.location.href);
      if (productKey) {
        u.searchParams.set("produto", productKey);
      } else {
        u.searchParams.delete("produto");
        u.searchParams.delete("p");
      }
      window.history.replaceState(null, "", u.pathname + u.search + u.hash);
    } catch (e) { /* ignora ambientes sem URL completa */ }
  }

  function buildProductShareUrl(item) {
    var u = new URL(window.location.href);
    u.search = "";
    u.hash = "";
    u.searchParams.set("produto", item.key);
    return u.toString();
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopyText(text);
      });
    }
    return Promise.resolve(fallbackCopyText(text));
  }

  function fallbackCopyText(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }

  function readInitialUrlFilters() {
    try {
      var params = new URLSearchParams(window.location.search || "");
      var catParam = params.get("categoria") || params.get("cat");
      if (catParam) {
        var normCat = normalizeText(catParam).trim();
        for (var i = 0; i < CATEGORIES.length; i++) {
          if (normalizeText(CATEGORIES[i].id) === normCat) {
            state.category = CATEGORIES[i].id;
            break;
          }
        }
      }

      var brandParam = params.get("marca");
      if (brandParam) {
        var normBrand = normalizeText(brandParam).trim();
        Object.keys(BRAND_META).forEach(function (b) {
          if (normalizeText(b) === normBrand) state.brand = b;
        });
      }

      var qParam = params.get("busca") || params.get("q");
      if (qParam && $("q")) {
        $("q").value = qParam;
      }

      var prodParam = params.get("produto") || params.get("p");
      if (prodParam) {
        pendingDeepLinkProduct = prodParam;
      }
    } catch (e) { /* ignora query inválida */ }
  }

  function resolvePendingDeepLink() {
    if (!pendingDeepLinkProduct || state.isLoadingCatalog || !state.products.length) return;
    var target = findProductByDeepLink(pendingDeepLinkProduct);
    pendingDeepLinkProduct = null;
    if (target) {
      openProductModal(target.key);
    }
  }

  function getSelectedZone() {
    if (!state.selectedZoneValue || state.selectedZoneValue === "outro") return null;
    var targetId = Number(state.selectedZoneValue);
    if (!targetId) return null;
    for (var i = 0; i < state.deliveryZones.length; i++) {
      if (Number(state.deliveryZones[i].id) === targetId) {
        return state.deliveryZones[i];
      }
    }
    return null;
  }

  function openWhatsApp(message) {
    var phone = config.WHATSAPP_PHONE || "5586921401507";
    var url = "https://wa.me/" + phone + "?text=" + encodeURIComponent(message);
    window.open(url, "_blank");
  }

  function showToast(text, withBagAction) {
    var el = $("szToast");
    if (!el) return;

    clearTimeout(toastTimer);
    el.innerHTML =
      ICON_CHECK +
      "<span>" + esc(text) + "</span>" +
      (withBagAction ? '<button type="button" class="sz-toast-cta" id="toastBagBtn">Ver sacola</button>' : "");
    el.className = "sz-toast show";

    var bagBtn = $("toastBagBtn");
    if (bagBtn) {
      bagBtn.onclick = function () {
        el.className = "sz-toast";
        openCartDrawer();
      };
    }

    toastTimer = setTimeout(function () {
      el.className = "sz-toast";
    }, 2400);
  }

  /* ------------------------------------------------------------------------
     2. Favoritos & Cálculos da Sacola / Combo / Cupom / Taxa de Entrega
     ------------------------------------------------------------------------ */
  function loadSavedFavs() {
    try {
      var parsed = JSON.parse(localStorage.getItem("sz_favs") || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveFavs() {
    try {
      localStorage.setItem("sz_favs", JSON.stringify(state.favs));
    } catch (e) { /* ignora modo privado restrito */ }
  }

  function isFavorite(item) {
    return Boolean(state.favs[item.key] || state.favs[item.legacyIndex]);
  }

  function toggleFavorite(item) {
    if (isFavorite(item)) {
      delete state.favs[item.key];
      delete state.favs[item.legacyIndex];
    } else {
      state.favs[item.key] = 1;
    }
    saveFavs();
  }

  function setCartQty(key, qty) {
    if (qty > 0) {
      var item = findProduct(key);
      if (item && item.stockQty != null && item.stockQty > 0 && qty > item.stockQty) {
        showToast(
          item.stockQty === 1
            ? "Última unidade disponível em estoque"
            : "Máximo de " + item.stockQty + " unidades em estoque",
          false
        );
        qty = item.stockQty;
      }
      state.cart[key] = qty;
    } else {
      delete state.cart[key];
    }
    saveCart();
    updateCartUI();
    renderCatalog();
  }

  function isComboSplash(item) {
    var comboCfg = config.COMBO_SPLASH || {};
    var cat = comboCfg.CATEGORY || "Body Splash";
    var br = comboCfg.BRAND || "Brand & Arabic";
    var maxPr = comboCfg.MAX_UNIT_PRICE != null ? Number(comboCfg.MAX_UNIT_PRICE) : 40;
    return item.category === cat && item.brand === br && item.price <= maxPr;
  }

  function isOfferItem(item) {
    return Boolean(item.isPromo && !isComboSplash(item));
  }

  function calcCartTotals() {
    var comboCfg = config.COMBO_SPLASH || { SIZE: 3, DISCOUNT_PER_COMBO: 5 };
    var count = 0;
    var subtotal = 0;
    var splashQty = 0;

    Object.keys(state.cart).forEach(function (key) {
      var qty = state.cart[key];
      var item = findProduct(key);
      if (!item || qty <= 0) return;

      count += qty;
      subtotal += qty * item.price;
      if (isComboSplash(item)) splashQty += qty;
    });

    subtotal = Math.round(subtotal * 100) / 100;
    var combos = Math.floor(splashQty / comboCfg.SIZE);
    var comboDiscount = Math.round(combos * comboCfg.DISCOUNT_PER_COMBO * 100) / 100;
    var baseAfterCombo = Math.max(0, Math.round((subtotal - comboDiscount) * 100) / 100);

    var couponDiscount = 0;
    if (state.appliedCoupon && baseAfterCombo > 0 && baseAfterCombo >= state.appliedCoupon.minOrderTotal) {
      var rawCouponDisc = state.appliedCoupon.discountType === "percent"
        ? (baseAfterCombo * state.appliedCoupon.discountValue) / 100
        : (state.appliedCoupon.discountValue || state.appliedCoupon.fixedFallback || 0);
      couponDiscount = Math.min(baseAfterCombo, Math.round(rawCouponDisc * 100) / 100);
    }

    var selectedZone = state.deliveryMode === "Entrega" ? getSelectedZone() : null;
    var deliveryFee = selectedZone
      ? Math.max(0, Math.round(Number(selectedZone.fee || 0) * 100) / 100)
      : 0;

    var discount = Math.round((comboDiscount + couponDiscount) * 100) / 100;
    var total = Math.round((Math.max(0, subtotal - discount) + deliveryFee) * 100) / 100;

    return {
      count: count,
      subtotal: subtotal,
      splashQty: splashQty,
      combos: combos,
      comboDiscount: comboDiscount,
      couponDiscount: couponDiscount,
      discount: discount,
      selectedZone: selectedZone,
      deliveryFee: deliveryFee,
      total: total
    };
  }

  /* ------------------------------------------------------------------------
     3. Integração com Supabase (Produtos c/ Cache, Bairros, Cupons & Pedidos)
     ------------------------------------------------------------------------ */
  function loadProductsFromSupabase() {
    if (!config.SUPABASE_URL || !config.SUPABASE_PUBLISHABLE_KEY) return;

    var endpoint = config.SUPABASE_URL + "/rest/v1/products?is_active=eq.true&order=sort_order.asc,id.asc";
    fetch(endpoint, {
      headers: { apikey: config.SUPABASE_PUBLISHABLE_KEY }
    })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (rows) {
        if (!Array.isArray(rows) || !rows.length) {
          throw new Error("Empty catalog");
        }

        var normalizedList = rows.map(function (p, index) {
          var hasQty = p.stock_qty != null && !Number.isNaN(Number(p.stock_qty));
          var stockQty = hasQty
            ? Math.max(0, Math.trunc(Number(p.stock_qty)))
            : (p.in_stock !== false ? 99 : 0);
          var inStock = p.in_stock !== false && (!hasQty || stockQty > 0);

          return {
            id: p.id,
            name: p.name,
            price: Number(p.price),
            oldPrice: p.old_price ? Number(p.old_price) : null,
            brand: p.brand,
            isPromo: Boolean(p.is_promo),
            imageUrl: p.image_url,
            category: p.category,
            gender: p.gender || "Compartilhável",
            volume: p.volume || "",
            family: p.family || "",
            notes: p.notes || "",
            stockQty: stockQty,
            inStock: inStock
          };
        });

        saveCachedProducts(normalizedList);
        state.products = normalizedList.map(attachSlugKey);
        state.isLoadingCatalog = false;

        reconcileCartWithStock();
        syncFilterMenus();
        updateCartUI();
        renderCatalog();
        resolvePendingDeepLink();
      })
      .catch(function () {
        /* Em caso de falha/offline, usa cache existente ou o fallback local atualizado de 86 itens */
        if (state.isLoadingCatalog || !state.products.length) {
          state.products = (window.SZ_FALLBACK_PRODUCTS || []).map(attachSlugKey);
        }
        state.isLoadingCatalog = false;
        reconcileCartWithStock();
        syncFilterMenus();
        updateCartUI();
        renderCatalog();
        resolvePendingDeepLink();
      });
  }

  function renderZoneOptions() {
    var wrap = $("zoneWrap");
    var sel = $("cliZone");
    if (!wrap || !sel) return;

    if (!state.deliveryZones.length) {
      wrap.className = "zone-wrap hidden";
      sel.innerHTML = "";
      return;
    }

    wrap.className = "zone-wrap";
    var html = '<option value="">Bairro de entrega (selecione p/ calcular taxa)…</option>';
    state.deliveryZones.forEach(function (z) {
      var fee = Number(z.fee || 0);
      var feeText = fee > 0 ? formatMoney(fee) : "Entrega Grátis";
      var timeText = z.estimated_time ? " (" + z.estimated_time + ")" : "";
      var selected = String(z.id) === String(state.selectedZoneValue) ? " selected" : "";
      html += '<option value="' + esc(z.id) + '"' + selected + ">" +
        esc(z.neighborhood + " — " + feeText + timeText) +
        "</option>";
    });
    html += '<option value="outro"' + (state.selectedZoneValue === "outro" ? " selected" : "") + ">Outro bairro (taxa a combinar no WhatsApp)</option>";
    sel.innerHTML = html;
  }

  function tryMatchZoneByNeighborhood(rawNeighborhood) {
    if (!rawNeighborhood || !state.deliveryZones.length) return false;
    var normTarget = normalizeText(rawNeighborhood).trim();
    if (!normTarget) return false;

    for (var i = 0; i < state.deliveryZones.length; i++) {
      var z = state.deliveryZones[i];
      if (normalizeText(z.neighborhood).trim() === normTarget) {
        state.selectedZoneValue = String(z.id);
        if ($("cliZone")) $("cliZone").value = String(z.id);
        updateCartUI();
        return true;
      }
    }
    return false;
  }

  function loadDeliveryZonesFromSupabase() {
    if (!config.SUPABASE_URL || !config.SUPABASE_PUBLISHABLE_KEY) return;

    var endpoint = config.SUPABASE_URL + "/rest/v1/delivery_zones?is_active=eq.true&order=sort_order.asc,neighborhood.asc";
    fetch(endpoint, {
      headers: { apikey: config.SUPABASE_PUBLISHABLE_KEY }
    })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (rows) {
        if (!Array.isArray(rows)) return;
        state.deliveryZones = rows;
        renderZoneOptions();
        if (lastResolvedNeighborhood) {
          tryMatchZoneByNeighborhood(lastResolvedNeighborhood);
        }
      })
      .catch(function () {
        /* Mantém entrega a combinar caso offline */
      });
  }

  function setCouponStatus(text, tone) {
    var el = $("couponStatus");
    if (!el) return;
    el.textContent = text || "";
    el.className = "coupon-status" + (text ? " show" : "") + (tone ? " " + tone : "");
  }

  function syncCouponButton() {
    var btn = $("applyCouponBtn");
    var inp = $("cliCoupon");
    if (!btn || !inp) return;

    var typed = inp.value.trim().toUpperCase();
    var isCurrentApplied = Boolean(
      state.appliedCoupon && (!typed || typed === state.appliedCoupon.code)
    );

    if (isCurrentApplied) {
      btn.textContent = "Remover";
      btn.className = "coupon-btn remove";
      btn.setAttribute("data-mode", "remove");
    } else {
      btn.textContent = "Aplicar";
      btn.className = "coupon-btn";
      btn.setAttribute("data-mode", "apply");
    }
  }

  function handleCouponAction() {
    var btn = $("applyCouponBtn");
    var inp = $("cliCoupon");
    if (!btn || !inp) return;

    if (btn.getAttribute("data-mode") === "remove" && state.appliedCoupon) {
      state.appliedCoupon = null;
      inp.value = "";
      setCouponStatus("", "");
      syncCouponButton();
      updateCartUI();
      return;
    }

    var code = inp.value.trim().toUpperCase();
    if (!code) {
      setCouponStatus("Digite um código promocional.", "err");
      return;
    }

    var snapshot = calcCartTotals();
    if (snapshot.count === 0) {
      setCouponStatus("Adicione pelo menos 1 item na sacola para validar o cupom.", "err");
      return;
    }

    var baseAfterCombo = Math.max(0, Math.round((snapshot.subtotal - snapshot.comboDiscount) * 100) / 100);
    btn.disabled = true;
    btn.textContent = "Validando…";

    fetch(config.SUPABASE_URL + "/rest/v1/rpc/validate_coupon", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": config.SUPABASE_PUBLISHABLE_KEY
      },
      body: JSON.stringify({
        p_code: code,
        p_subtotal: baseAfterCombo
      })
    })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (result) {
        if (result && result.valid) {
          state.appliedCoupon = {
            code: result.code,
            discountType: result.discount_type || "fixed",
            discountValue: Number(result.discount_value || 0),
            minOrderTotal: Number(result.min_order_total || 0),
            fixedFallback: Number(result.discount_amount || 0)
          };
          inp.value = result.code;
          setCouponStatus("✓ " + (result.message || "Cupom aplicado com sucesso!"), "ok");
        } else {
          state.appliedCoupon = null;
          setCouponStatus((result && result.message) || "Cupom inválido ou indisponível.", "err");
        }
        updateCartUI();
      })
      .catch(function () {
        setCouponStatus("Não foi possível validar o cupom agora.", "err");
      })
      .finally(function () {
        btn.disabled = false;
        syncCouponButton();
      });
  }

  function recordOrderInSupabase(orderPayload) {
    if (!config.SUPABASE_URL || !config.SUPABASE_PUBLISHABLE_KEY) return;

    try {
      fetch(config.SUPABASE_URL + "/rest/v1/orders", {
        method: "POST",
        keepalive: true,
        headers: {
          "Content-Type": "application/json",
          "apikey": config.SUPABASE_PUBLISHABLE_KEY,
          "Prefer": "return=minimal"
        },
        body: JSON.stringify(orderPayload)
      }).catch(function () { });
    } catch (e) { /* envio não bloqueia abertura do WhatsApp */ }
  }

  /* ------------------------------------------------------------------------
     4. Filtros, Busca & Atalho Interativo do Combo
     ------------------------------------------------------------------------ */
  function matchesCategory(item, categoryId) {
    if (categoryId === "Todos") return true;
    if (categoryId === "Ofertas") return isOfferItem(item);
    if (categoryId === "Favoritos") return isFavorite(item);
    return item.category === categoryId;
  }

  function countByCategory(categoryId) {
    if (categoryId === "Favoritos" && !state.products.length) {
      return Object.keys(state.favs).length;
    }
    return state.products.filter(function (item) {
      return matchesCategory(item, categoryId);
    }).length;
  }

  function syncFilterMenus() {
    $("favCnt").textContent = countByCategory("Favoritos");

    var availOffers = state.products.filter(function (item) {
      return isOfferItem(item) && item.inStock;
    }).length;
    var promoBtn = $("heroPromoBtn");
    if (promoBtn) {
      promoBtn.textContent = availOffers > 0
        ? "🔥 Ofertas (" + availOffers + ") →"
        : "🔥 Ver Ofertas →";
    }

    var catSelect = $("fCat");
    catSelect.innerHTML = "";
    CATEGORIES.forEach(function (cat) {
      var count = countByCategory(cat.id);
      if (!cat.always && count === 0 && cat.id !== state.category) return;

      var opt = document.createElement("option");
      opt.value = cat.id;
      opt.textContent = (cat.id === "Todos" ? "Todas as categorias" : cat.label) + " (" + count + ")";
      opt.selected = state.category === cat.id;
      catSelect.appendChild(opt);
    });

    var brandCounts = {};
    state.products.forEach(function (item) {
      if (matchesCategory(item, state.category)) {
        brandCounts[item.brand] = (brandCounts[item.brand] || 0) + 1;
      }
    });

    var sortedBrands = Object.keys(brandCounts).sort(function (a, b) {
      var orderA = BRAND_META[a] ? BRAND_META[a].order : 99;
      var orderB = BRAND_META[b] ? BRAND_META[b].order : 99;
      return orderA - orderB;
    });

    if (!state.isLoadingCatalog && state.brand !== "Todas" && !brandCounts[state.brand]) {
      state.brand = "Todas";
    }

    var brandSelect = $("fBrand");
    brandSelect.innerHTML = '<option value="Todas">Todas as marcas</option>';
    sortedBrands.forEach(function (brand) {
      var opt = document.createElement("option");
      opt.value = brand;
      opt.textContent = brand + " (" + brandCounts[brand] + ")";
      opt.selected = state.brand === brand;
      brandSelect.appendChild(opt);
    });

    var activeFilters =
      (state.category !== "Todos" ? 1 : 0) +
      (state.brand !== "Todas" ? 1 : 0) +
      ($("gSel").value !== "Todos" ? 1 : 0) +
      ($("s").value !== "d" ? 1 : 0);

    var badge = $("fBadge");
    badge.textContent = activeFilters;
    badge.className = "f-badge" + (activeFilters > 0 ? " show" : "");
    $("fBtn").className = "f-btn" + (activeFilters > 0 ? " active" : "");
  }

  function resetFilters() {
    state.category = "Todos";
    state.brand = "Todas";
    state.onlyAvailableSplash = false;
    $("gSel").value = "Todos";
    $("s").value = "d";
    $("q").value = "";
    syncFilterMenus();
    renderCatalog();
  }

  function scrollToFirstSection() {
    var showcase = $("showcase");
    if (!showcase) return;
    showcase.scrollIntoView({ behavior: "smooth", block: "start" });

    var firstSection = showcase.querySelector(".brand-sec");
    if (firstSection) {
      firstSection.classList.add("sec-highlight");
      setTimeout(function () {
        firstSection.classList.remove("sec-highlight");
      }, 1000);
    }
  }

  function goToAvailableOffers() {
    closeCartDrawer();
    state.category = "Ofertas";
    state.brand = "Todas";
    state.onlyAvailableSplash = false;
    $("gSel").value = "Todos";
    $("q").value = "";
    syncFilterMenus();
    renderCatalog();
    scrollToFirstSection();
  }

  function goToAvailableBodySplashes() {
    closeCartDrawer();
    state.category = "Body Splash";
    state.brand = "Brand & Arabic";
    state.onlyAvailableSplash = true;
    $("gSel").value = "Todos";
    $("q").value = "";
    syncFilterMenus();
    renderCatalog();
    scrollToFirstSection();
  }

  /* ------------------------------------------------------------------------
     5. Renderização da Vitrine, Skeleton Shimmer, Banner do Combo & Cards
     ------------------------------------------------------------------------ */
  function updateComboBanner() {
    var totals = calcCartTotals();
    var visible =
      state.category === "Todos" ||
      state.category === "Body Splash" ||
      state.category === "Ofertas" ||
      totals.splashQty > 0;

    $("comboBanner").className = visible ? "combo-banner show" : "combo-banner";

    var rem = totals.splashQty % 3;
    var hasClosedCombo = totals.combos > 0 && rem === 0;
    var dotsHtml =
      '<span class="combo-dots">' +
      '<i class="' + (rem >= 1 || hasClosedCombo ? "on" : "") + '"></i>' +
      '<i class="' + (rem >= 2 || hasClosedCombo ? "on" : "") + '"></i>' +
      '<i class="' + (hasClosedCombo ? "on" : "") + '"></i>' +
      "</span>";

    var btn = $("comboProg");
    btn.className = "combo-prog" + (rem === 2 ? " almost" : "");

    if (hasClosedCombo) {
      btn.innerHTML = "🎉 " + totals.combos + "x Combo ativo (-" + formatMoney(totals.comboDiscount) + ") · Ver mais →";
    } else if (rem === 2) {
      btn.innerHTML = dotsHtml + " 2/3 · Falta só +1! Escolher →";
    } else if (rem === 1) {
      btn.innerHTML = dotsHtml + " 1/3 · Escolher +2 →";
    } else {
      btn.innerHTML = dotsHtml + " 0/3 para fechar combo · Ver opções →";
    }
  }

  function renderLoadingSkeleton(showcase) {
    $("resCount").textContent = "Atualizando estoque…";
    var grid = document.createElement("div");
    grid.className = "skel-grid";
    for (var i = 0; i < 8; i++) {
      var sk = document.createElement("div");
      sk.className = "skel-card";
      sk.innerHTML =
        '<div class="skel-box" style="aspect-ratio:1/1;width:100%;margin-bottom:10px"></div>' +
        '<div class="skel-box" style="height:12px;width:45%;margin-bottom:8px"></div>' +
        '<div class="skel-box" style="height:16px;width:82%;margin-bottom:14px"></div>' +
        '<div class="skel-box" style="height:36px;width:100%"></div>';
      grid.appendChild(sk);
    }
    showcase.appendChild(grid);
  }

  function createProductCard(item) {
    var qty = state.cart[item.key] || 0;
    var fav = isFavorite(item);
    var outOfStock = !item.inStock;
    var isOffer = isOfferItem(item);
    var hasDiscountPrice = Boolean(item.oldPrice && item.oldPrice > item.price);

    var card = document.createElement("article");
    card.className =
      "card" +
      (item.category === "Árabes" ? " arab-card" : "") +
      (isOffer && !outOfStock ? " promo-card" : "");

    var badgeHtml = outOfStock
      ? '<span class="tag-badge tag-out">Esgotado</span>'
      : isComboSplash(item)
        ? '<span class="tag-badge tag-combo">3 por R$ 100</span>'
        : isOffer
          ? '<span class="tag-badge tag-promo">Oferta</span>'
          : item.category === "Árabes"
            ? '<span class="tag-badge tag-arab">Árabe Original</span>'
            : "";

    var comboNote = isComboSplash(item)
      ? '<div class="sub-combo">Combo: leve 3 por R$ 100,00</div>'
      : "";

    var oldPriceHtml = hasDiscountPrice
      ? '<span class="old-pr">' + formatMoney(item.oldPrice) + "</span>"
      : "";

    var priceClass = "pr" + (hasDiscountPrice || isOffer ? " pr-sale" : "");

    var actionHtml = outOfStock
      ? '<button class="btn-add" disabled>Indisponível</button>'
      : qty > 0
        ? '<div class="qty"><button data-qty="-" aria-label="Diminuir">−</button><b>' + qty + '</b><button data-qty="+" aria-label="Aumentar">+</button></div>'
        : '<button class="btn-add" data-add="1">' + ICON_BAG_PLUS + "<span>Adicionar</span></button>";

    card.innerHTML =
      '<div class="pic" data-open="1">' +
      '<button class="fav-btn' + (fav ? " on" : "") + '" data-fav="1" aria-label="Favoritar">' + ICON_HEART + "</button>" +
      badgeHtml +
      '<img src="' + esc(item.imageUrl) + '" alt="' + esc(item.name) + '" loading="lazy" decoding="async"' + (outOfStock ? ' class="is-out"' : "") + ">" +
      (item.volume ? '<span class="vol-pill">' + esc(item.volume) + "</span>" : "") +
      "</div>" +
      '<div class="info">' +
      '<div class="meta-top"><span class="br">' + esc(item.brand) + '</span><span class="gen">' + esc(item.gender) + "</span></div>" +
      '<div class="nm" data-open="1">' + esc(item.name) + "</div>" +
      '<div class="fam">' + esc(item.family) + "</div>" +
      '<div class="price-row"><span>' + oldPriceHtml + '<span class="' + priceClass + '">' + formatMoney(item.price) + '</span></span><span class="det-link" data-open="1">Notas →</span></div>' +
      comboNote +
      actionHtml +
      "</div>";

    card.onclick = function (e) {
      if (e.target.closest("[data-fav]")) {
        var willFav = !isFavorite(item);
        toggleFavorite(item);
        syncFilterMenus();
        renderCatalog();
        if (willFav) showToast("Salvo nos favoritos", false);
        return;
      }
      if (e.target.closest("[data-open]")) {
        openProductModal(item.key);
        return;
      }
      if (e.target.closest("[data-add]")) {
        setCartQty(item.key, 1);
        showToast(item.name + " na sacola", true);
        return;
      }
      var delta = e.target.getAttribute("data-qty");
      if (delta === "+") setCartQty(item.key, qty + 1);
      else if (delta === "-") setCartQty(item.key, qty - 1);
    };

    return card;
  }

  function sortProducts(list, sortMode) {
    var copy = list.slice();
    if (sortMode === "l" || sortMode === "lg") {
      copy.sort(function (a, b) { return a.price - b.price; });
    } else if (sortMode === "h") {
      copy.sort(function (a, b) { return b.price - a.price; });
    } else if (sortMode === "a") {
      copy.sort(function (a, b) { return a.name.localeCompare(b.name, "pt-BR"); });
    }
    return copy;
  }

  function getSectionGroupKey(item) {
    if (item.category === "Miniaturas") return "Miniaturas";
    return item.brand;
  }

  function createPromoSection(kicker, title, countText, items) {
    var section = document.createElement("section");
    section.className = "brand-sec promo-sec";

    var header = document.createElement("div");
    header.className = "sec-head";
    header.innerHTML =
      '<div class="sec-title-wrap">' +
      '<span class="sec-kicker">' + esc(kicker) + "</span>" +
      '<h2 class="sec-title">' + esc(title) + "</h2>" +
      "</div>" +
      '<span class="sec-cnt">' + esc(countText) + "</span>";

    var grid = document.createElement("div");
    grid.className = "sec-grid";
    items.forEach(function (item) {
      grid.appendChild(createProductCard(item));
    });

    section.appendChild(header);
    section.appendChild(grid);
    return section;
  }

  function renderCatalog() {
    updateComboBanner();

    var rawQuery = $("q").value.trim();
    $("clearQ").style.display = rawQuery ? "block" : "none";

    var showcase = $("showcase");
    showcase.innerHTML = "";

    if (state.isLoadingCatalog) {
      renderLoadingSkeleton(showcase);
      return;
    }

    var query = normalizeText(rawQuery);
    var sortMode = $("s").value;
    state.gender = $("gSel").value;

    var filtered = state.products.filter(function (item) {
      var okCat = matchesCategory(item, state.category);
      var okBrand = state.brand === "Todas" || item.brand === state.brand;
      var okGender = state.gender === "Todos" || item.gender === state.gender;
      var okStock = !state.onlyAvailableSplash || item.inStock;
      var searchable = normalizeText(
        item.name + " " + item.brand + " " + item.category + " " + item.gender + " " + item.family + " " + item.notes
      );
      var okQuery = !query || searchable.indexOf(query) > -1;
      return okCat && okBrand && okGender && okStock && okQuery;
    });

    var filterLabels = [];
    if (state.category !== "Todos") {
      filterLabels.push(state.category + (state.onlyAvailableSplash ? " (Disponíveis)" : ""));
    }
    if (state.brand !== "Todas") filterLabels.push(state.brand);
    if (state.gender !== "Todos") filterLabels.push(state.gender);

    var countLabel = filtered.length + (filtered.length === 1 ? " item exibido" : " itens exibidos");
    $("resCount").innerHTML = countLabel + (
      filterLabels.length
        ? " · <b>" + esc(filterLabels.join(" · ")) + '</b> <button type="button" class="reset-inline" id="inlineReset">Limpar ✕</button>'
        : ""
    );
    var inlineReset = $("inlineReset");
    if (inlineReset) inlineReset.onclick = resetFilters;

    if (!filtered.length) {
      showcase.innerHTML =
        '<div class="empty">Nenhum item encontrado com esses filtros.<br><br>' +
        '<button class="icon-btn" id="resetAllBtn">Limpar todos os filtros</button></div>';
      $("resetAllBtn").onclick = resetFilters;
      return;
    }

    if (state.category === "Ofertas") {
      var sortedOffers = sortProducts(filtered, sortMode);
      var offersCountLabel = sortedOffers.length + (sortedOffers.length === 1 ? " oferta" : " ofertas");
      showcase.appendChild(
        createPromoSection("🔥 Oportunidades Especiais", "Ofertas em Destaque", offersCountLabel, sortedOffers)
      );
      return;
    }

    if (sortMode === "lg") {
      var flatSection = document.createElement("section");
      flatSection.className = "brand-sec";
      var flatGrid = document.createElement("div");
      flatGrid.className = "sec-grid";
      sortProducts(filtered, "lg").forEach(function (item) {
        flatGrid.appendChild(createProductCard(item));
      });
      flatSection.appendChild(flatGrid);
      showcase.appendChild(flatSection);
      return;
    }

    var isInitialFullView =
      state.category === "Todos" &&
      state.brand === "Todas" &&
      state.gender === "Todos" &&
      !query &&
      sortMode !== "lg";

    if (isInitialFullView) {
      var featuredOffers = sortProducts(
        filtered.filter(function (item) {
          return isOfferItem(item) && item.inStock;
        }),
        sortMode
      );
      if (featuredOffers.length > 0) {
        var featuredCountLabel = featuredOffers.length + (featuredOffers.length === 1 ? " oferta" : " ofertas");
        showcase.appendChild(
          createPromoSection("🔥 Oportunidades em Destaque", "Ofertas Especiais", featuredCountLabel, featuredOffers)
        );
      }
    }

    var groups = {};
    filtered.forEach(function (item) {
      var groupKey = getSectionGroupKey(item);
      if (!groups[groupKey]) groups[groupKey] = [];
      groups[groupKey].push(item);
    });

    var orderedKeys = Object.keys(groups).sort(function (a, b) {
      var orderA = BRAND_META[a] ? BRAND_META[a].order : 99;
      var orderB = BRAND_META[b] ? BRAND_META[b].order : 99;
      return orderA - orderB;
    });

    orderedKeys.forEach(function (groupKey) {
      var meta = BRAND_META[groupKey] || { color: "#a88242", kicker: "Perfumaria", title: groupKey };
      var items = sortProducts(groups[groupKey], sortMode);

      var section = document.createElement("section");
      section.className = "brand-sec";

      var header = document.createElement("div");
      header.className = "sec-head";
      header.style.borderLeftColor = meta.color;
      header.innerHTML =
        '<div class="sec-title-wrap">' +
        '<span class="sec-kicker">' + esc(meta.kicker) + "</span>" +
        '<h2 class="sec-title">' + esc(meta.title) + "</h2>" +
        "</div>" +
        '<span class="sec-cnt">' + items.length + (items.length === 1 ? " item" : " itens") + "</span>";

      var grid = document.createElement("div");
      grid.className = "sec-grid";
      items.forEach(function (item) {
        grid.appendChild(createProductCard(item));
      });

      section.appendChild(header);
      section.appendChild(grid);
      showcase.appendChild(section);
    });
  }

  /* ------------------------------------------------------------------------
     6. Modal de Detalhes (Ficha Olfativa) & Compartilhamento de Link Direto
     ------------------------------------------------------------------------ */
  function openProductModal(key) {
    var item = findProduct(key);
    if (!item) return;

    state.activeModalKey = item.key;
    $("mImg").src = item.imageUrl;
    $("mImg").alt = item.name;
    $("mName").textContent = item.name;
    $("mPrice").innerHTML = formatMoney(item.price) + (
      isComboSplash(item) ? " <small>· 3 por R$ 100,00</small>" : ""
    );
    $("mFam").textContent = item.family || "Consulte detalhes";
    $("mNotes").textContent = item.notes || "Consulte disponibilidade e pirâmide olfativa pelo WhatsApp.";

    var badges =
      '<span class="m-pill gold">' + esc(item.brand) + "</span>" +
      (item.volume ? '<span class="m-pill">' + esc(item.volume) + "</span>" : "") +
      '<span class="m-pill">' + esc(item.gender) + "</span>";

    if (item.category === "Árabes") badges += '<span class="m-pill gold">🕌 Importado 100% Original</span>';
    if (isComboSplash(item)) badges += '<span class="m-pill gold">🔥 Promoção 3 por R$ 100</span>';
    else if (isOfferItem(item)) badges += '<span class="m-pill promo">🔥 Em Oferta</span>';

    $("mBadges").innerHTML = badges;
    renderModalAction();
    $("detailModal").className = "overlay show";
    syncUrlProductParam(item.key);
  }

  function closeProductModal() {
    if ($("detailModal").className.indexOf("show") > -1) {
      $("detailModal").className = "overlay";
      syncUrlProductParam(null);
    }
  }

  function handleShareProduct() {
    var item = findProduct(state.activeModalKey);
    if (!item) return;

    var shareUrl = buildProductShareUrl(item);
    window.__lastSharedProductUrl = shareUrl;

    var isMobileDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");
    if (isMobileDevice && navigator.share) {
      navigator.share({
        title: item.name + " — SZ Perfumes & Presentes",
        text: item.name + " (" + item.brand + " · " + formatMoney(item.price) + ")",
        url: shareUrl
      }).catch(function () {});
      return;
    }

    copyTextToClipboard(shareUrl).then(function () {
      showToast("Link do perfume copiado!", false);
    });
  }

  function renderModalAction() {
    var item = findProduct(state.activeModalKey);
    if (!item) return;

    var slot = $("mActionSlot");
    if (!item.inStock) {
      slot.innerHTML = '<button class="btn-add lg" disabled>Indisponível no momento</button>';
      return;
    }

    var qty = state.cart[item.key] || 0;
    if (!qty) {
      slot.innerHTML = '<button class="btn-add lg" id="mAddBtn">' + ICON_BAG_PLUS + "<span>Adicionar à Sacola</span></button>";
      $("mAddBtn").onclick = function () {
        setCartQty(item.key, 1);
        renderModalAction();
        showToast(item.name + " na sacola", true);
      };
    } else {
      slot.innerHTML = '<div class="qty"><button id="mMinus">−</button><b>' + qty + ' na sacola</b><button id="mPlus">+</button></div>';
      $("mMinus").onclick = function () {
        setCartQty(item.key, qty - 1);
        renderModalAction();
      };
      $("mPlus").onclick = function () {
        setCartQty(item.key, qty + 1);
        renderModalAction();
      };
    }
  }

  /* ------------------------------------------------------------------------
     7. Gaveta da Sacola & Envio do Pedido para o WhatsApp
     ------------------------------------------------------------------------ */
  function openCartDrawer() {
    renderCartList();
    $("drawerBg").className = "drawer-bg show";
  }

  function closeCartDrawer() {
    $("drawerBg").className = "drawer-bg";
  }

  function updateCartUI() {
    var totals = calcCartTotals();

    $("bagCnt").textContent = totals.count;
    $("bar-cart").className = totals.count ? "show" : "";
    $("barItems").textContent =
      totals.count +
      (totals.count === 1 ? " item na sacola" : " itens na sacola") +
      (totals.comboDiscount > 0 ? " · Combo aplicado!" : "") +
      (totals.couponDiscount > 0 ? " · Cupom ativo!" : "");
    $("barTotal").textContent = formatMoney(totals.total);
    $("drawerTotal").textContent = formatMoney(totals.total);

    $("discLine").className = totals.comboDiscount > 0 ? "disc-line show" : "disc-line";
    $("discVal").textContent = "− " + formatMoney(totals.comboDiscount);

    var couponLine = $("couponLine");
    if (couponLine) {
      if (totals.couponDiscount > 0 && state.appliedCoupon) {
        couponLine.className = "disc-line show";
        $("couponCodeTag").textContent = "(" + state.appliedCoupon.code + ")";
        $("couponVal").textContent = "− " + formatMoney(totals.couponDiscount);
      } else {
        couponLine.className = "disc-line";
      }
    }

    var feeLine = $("feeLine");
    if (feeLine) {
      if (totals.selectedZone) {
        feeLine.className = "fee-line show" + (totals.deliveryFee === 0 ? " free" : "");
        $("feeLabel").textContent = "Entrega (" + totals.selectedZone.neighborhood + ")";
        $("feeVal").textContent = totals.deliveryFee > 0 ? "+ " + formatMoney(totals.deliveryFee) : "Grátis";
      } else {
        feeLine.className = "fee-line";
      }
    }

    var rem = totals.splashQty % 3;
    var tip = $("upsellTip");
    if (rem === 2) {
      tip.innerHTML = "💡 <b>Falta só +1 Body Splash</b> para fechar o combo de <b>3 por R$ 100,00</b> (sai por +R$ 30)! <u>Escolher agora →</u>";
      tip.className = "upsell-tip show";
    } else if (rem === 1) {
      tip.innerHTML = "💡 Adicione mais <b>2 Body Splashes</b> para ativar a promoção <b>3 por R$ 100,00</b>! <u>Ver disponíveis →</u>";
      tip.className = "upsell-tip show";
    } else {
      tip.className = "upsell-tip";
    }

    syncCouponButton();
    updateComboBanner();
    renderCartList();
  }

  function renderCartList() {
    var listEl = $("bagList");
    listEl.innerHTML = "";

    var activeKeys = Object.keys(state.cart).filter(function (key) {
      return state.cart[key] > 0 && findProduct(key);
    });

    if (!activeKeys.length) {
      listEl.innerHTML = '<div class="empty compact">Sua sacola está vazia.<br>Adicione seus itens favoritos para fazer o pedido!</div>';
      return;
    }

    activeKeys.forEach(function (key) {
      var item = findProduct(key);
      var qty = state.cart[key];

      var row = document.createElement("div");
      row.className = "bag-item";
      row.innerHTML =
        '<img src="' + esc(item.imageUrl) + '" alt="' + esc(item.name) + '">' +
        '<div class="bag-item-info"><b>' + esc(item.name) + "</b><span>" + esc(item.brand) + " · " + formatMoney(item.price * qty) + "</span></div>" +
        '<div class="bag-mini-qty"><button data-act="-">−</button><em>' + qty + '</em><button data-act="+">+</button></div>';

      row.onclick = function (e) {
        var action = e.target.getAttribute("data-act");
        if (action === "+") setCartQty(key, qty + 1);
        else if (action === "-") setCartQty(key, qty - 1);
      };

      listEl.appendChild(row);
    });
  }

  /* ------------------------------------------------------------------------
     7b. Consulta Automática de CEP (BrasilAPI v2 + fallback v1) & Endereço
     ------------------------------------------------------------------------ */
  var cepCache = {};
  var lastCepReqId = 0;
  var lastLookedUpCep = "";
  var lastResolvedNeighborhood = "";

  function formatCepDigits(raw) {
    var digits = String(raw || "").replace(/\D/g, "").slice(0, 8);
    return digits.length > 5 ? digits.slice(0, 5) + "-" + digits.slice(5) : digits;
  }

  function setCepStatus(text, tone) {
    var el = $("cepStatus");
    if (!el) return;
    el.textContent = text || "";
    el.className = "cep-status" + (tone ? " " + tone : "");
  }

  function formatCepAddress(data) {
    var street = String((data && data.street) || "").trim();
    var neighborhood = String((data && data.neighborhood) || "").trim();
    var city = String((data && data.city) || "").trim();
    var stateUf = String((data && data.state) || "").trim();

    var localPart = [street, neighborhood].filter(Boolean).join(", ");
    var cityPart = city ? city + (stateUf ? "/" + stateUf : "") : stateUf;
    return localPart + (cityPart ? (localPart ? " — " : "") + cityPart : "");
  }

  function applyCepData(data) {
    var street = String((data && data.street) || "").trim();
    var neighborhood = String((data && data.neighborhood) || "").trim();
    var city = String((data && data.city) || "").trim();
    var stateUf = String((data && data.state) || "").trim();
    var cityPart = city ? city + (stateUf ? "/" + stateUf : "") : stateUf;
    var formattedAddr = formatCepAddress(data);

    lastResolvedNeighborhood = neighborhood;
    if (neighborhood) {
      tryMatchZoneByNeighborhood(neighborhood);
    }

    if (formattedAddr) {
      $("cliAddr").value = formattedAddr;
    }

    var locLabel = cityPart || "CEP localizado";
    if (street) {
      setCepStatus("✓ " + locLabel, "ok");
      $("cliAddrNum").focus();
    } else {
      setCepStatus("✓ " + locLabel + " · complete rua/bairro", "ok");
      $("cliAddr").focus();
    }
  }

  function requestCepEndpoint(version, digits) {
    return fetch("https://brasilapi.com.br/api/cep/" + version + "/" + digits).then(function (res) {
      if (!res.ok) {
        var err = new Error("CEP HTTP " + res.status);
        err.status = res.status;
        throw err;
      }
      return res.json();
    });
  }

  function fetchCepWithFallback(digits) {
    return requestCepEndpoint("v2", digits).catch(function (err) {
      if (!err || !err.status || err.status >= 500) {
        return requestCepEndpoint("v1", digits);
      }
      throw err;
    });
  }

  function handleCepInput() {
    var cepEl = $("cliCep");
    var digits = cepEl.value.replace(/\D/g, "").slice(0, 8);
    var formatted = formatCepDigits(digits);
    if (cepEl.value !== formatted) {
      cepEl.value = formatted;
    }

    if (digits.length < 8) {
      lastLookedUpCep = "";
      lastResolvedNeighborhood = "";
      lastCepReqId += 1;
      setCepStatus("", "");
      return;
    }

    if (digits === lastLookedUpCep) return;
    lastLookedUpCep = digits;

    if (cepCache[digits]) {
      applyCepData(cepCache[digits]);
      return;
    }

    var reqId = ++lastCepReqId;
    setCepStatus("Buscando CEP…", "");

    fetchCepWithFallback(digits)
      .then(function (data) {
        if (reqId !== lastCepReqId) return;
        if (!data || typeof data !== "object") throw new Error("Invalid CEP payload");
        cepCache[digits] = data;
        applyCepData(data);
      })
      .catch(function () {
        if (reqId !== lastCepReqId) return;
        setCepStatus("CEP não encontrado — digite abaixo", "err");
      });
  }

  function buildDeliveryAddress() {
    var addr = $("cliAddr").value.trim();
    var addrNum = $("cliAddrNum").value.trim();
    var cepDigits = $("cliCep").value.replace(/\D/g, "").slice(0, 8);
    var cepFormatted = cepDigits.length === 8 ? formatCepDigits(cepDigits) : "";

    var mainParts = [addr, addrNum ? "Nº/Comp: " + addrNum : ""].filter(Boolean).join(", ");
    if (cepFormatted) {
      return mainParts ? mainParts + " (CEP " + cepFormatted + ")" : "CEP " + cepFormatted;
    }
    return mainParts;
  }

  function submitWhatsAppOrder() {
    var activeKeys = Object.keys(state.cart).filter(function (key) {
      return state.cart[key] > 0 && findProduct(key);
    });

    if (!activeKeys.length) {
      alert("Adicione pelo menos 1 item na sacola antes de enviar.");
      return;
    }

    var totals = calcCartTotals();
    var lines = ["Olá, *SZ Perfumes & Presentes*! Gostaria de fazer este pedido pelo catálogo:\n"];

    var orderItems = activeKeys.map(function (key) {
      var item = findProduct(key);
      var qty = state.cart[key];
      var sub = Number((item.price * qty).toFixed(2));
      lines.push("• " + qty + "x *" + item.name + "* (" + item.brand + ") — " + formatMoney(sub));
      return {
        id: item.id != null ? item.id : null,
        name: item.name,
        brand: item.brand,
        qty: qty,
        unit_price: item.price,
        subtotal: sub
      };
    });

    if (totals.comboDiscount > 0) {
      lines.push("\n🎉 *Promoção Combo Body Splash (3 por R$ 100):* -" + formatMoney(totals.comboDiscount));
    }
    if (totals.couponDiscount > 0 && state.appliedCoupon) {
      lines.push("🏷️ *Cupom (" + state.appliedCoupon.code + "):* -" + formatMoney(totals.couponDiscount));
    }
    if (totals.selectedZone) {
      var feeLabel = totals.deliveryFee > 0 ? "+" + formatMoney(totals.deliveryFee) : "Grátis";
      lines.push("🛵 *Entrega (" + totals.selectedZone.neighborhood + "):* " + feeLabel);
    }
    lines.push("\n*Total:* " + formatMoney(totals.total));

    var customerName = $("cliName").value.trim();
    var customerPhone = $("cliPhone") ? $("cliPhone").value.trim() : "";
    var address = state.deliveryMode === "Entrega" ? buildDeliveryAddress() : "";
    var notes = $("cliObs").value.trim();
    var isGift = $("chkGift").checked;
    var activeCouponCode = totals.couponDiscount > 0 && state.appliedCoupon ? state.appliedCoupon.code : "";

    lines.push("\n*Detalhes do atendimento:*");
    if (customerName) lines.push("👤 Cliente: " + customerName);
    if (customerPhone) lines.push("📱 WhatsApp: " + customerPhone);
    lines.push("📦 Recebimento: " + state.deliveryMode + (state.deliveryMode === "Entrega" && address ? " (" + address + ")" : ""));
    if (state.deliveryMode === "Entrega" && totals.selectedZone) {
      lines.push("📍 Bairro: " + totals.selectedZone.neighborhood + (totals.selectedZone.estimated_time ? " · " + totals.selectedZone.estimated_time : ""));
    }
    lines.push("💳 Pagamento: " + state.paymentMode);
    if (isGift) lines.push("🎁 *Embalagem especial para presente*");
    if (notes) lines.push("📝 Obs: " + notes);
    lines.push("\nPode confirmar a disponibilidade?");

    recordOrderInSupabase({
      customer_name: customerName,
      customer_phone: customerPhone,
      delivery_mode: state.deliveryMode,
      address: address,
      delivery_zone_id: totals.selectedZone ? totals.selectedZone.id : null,
      delivery_neighborhood: totals.selectedZone ? totals.selectedZone.neighborhood : "",
      delivery_fee: Number(totals.deliveryFee.toFixed(2)),
      payment_method: state.paymentMode,
      is_gift: isGift,
      notes: notes,
      coupon_code: activeCouponCode,
      coupon_discount: Number(totals.couponDiscount.toFixed(2)),
      items: orderItems,
      discount: Number(totals.discount.toFixed(2)),
      total: Number(totals.total.toFixed(2)),
      status: "novo"
    });

    openWhatsApp(lines.join("\n"));
  }

  /* ------------------------------------------------------------------------
     8. Eventos & Inicialização
     ------------------------------------------------------------------------ */
  function bindSegmentedControl(containerId, onSelect) {
    var container = $(containerId);
    container.onclick = function (e) {
      var btn = e.target.closest(".seg-btn");
      if (!btn) return;
      Array.from(container.querySelectorAll(".seg-btn")).forEach(function (b) {
        b.className = "seg-btn";
      });
      btn.className = "seg-btn on";
      onSelect(btn.getAttribute("data-v"));
    };
  }

  function toggleTheme() {
    var root = document.documentElement;
    var current = root.getAttribute("data-theme");
    var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme:dark)").matches;
    var isDark = current === "dark" || (!current && prefersDark);
    var nextTheme = isDark ? "light" : "dark";
    root.setAttribute("data-theme", nextTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch (e) { /* ignora modo privado restrito */ }
  }

  function bindEvents() {
    /* Topo e Atalhos */
    $("themeBtn").onclick = toggleTheme;
    $("heroPromoBtn").onclick = goToAvailableOffers;
    $("comboProg").onclick = goToAvailableBodySplashes;
    $("heroBsBtn").onclick = goToAvailableBodySplashes;
    $("upsellTip").onclick = goToAvailableBodySplashes;

    $("favTopBtn").onclick = function () {
      state.onlyAvailableSplash = false;
      state.category = state.category === "Favoritos" ? "Todos" : "Favoritos";
      state.brand = "Todas";
      syncFilterMenus();
      renderCatalog();
    };

    $("consultBtn").onclick = function () {
      openWhatsApp("Olá, SZ Perfumes & Presentes! Vim pelo catálogo online e queria uma indicação de perfume/presente.");
    };

    /* Busca e Painel de Filtros */
    $("q").oninput = renderCatalog;
    $("clearQ").onclick = function () {
      $("q").value = "";
      renderCatalog();
      $("q").focus();
    };

    $("fBtn").onclick = function (e) {
      e.stopPropagation();
      var isOpen = $("fDrop").classList.toggle("open");
      $("fBtn").setAttribute("aria-expanded", isOpen ? "true" : "false");
    };
    $("fPanel").onclick = function (e) { e.stopPropagation(); };
    document.addEventListener("click", function () {
      $("fDrop").classList.remove("open");
      $("fBtn").setAttribute("aria-expanded", "false");
    });

    $("fCat").onchange = function () {
      state.onlyAvailableSplash = false;
      state.category = $("fCat").value;
      state.brand = "Todas";
      syncFilterMenus();
      renderCatalog();
    };
    $("fBrand").onchange = function () {
      state.brand = $("fBrand").value;
      syncFilterMenus();
      renderCatalog();
    };
    $("gSel").onchange = function () { syncFilterMenus(); renderCatalog(); };
    $("s").onchange = function () { syncFilterMenus(); renderCatalog(); };
    $("fReset").onclick = function () { resetFilters(); $("fDrop").classList.remove("open"); };
    $("fApply").onclick = function () { $("fDrop").classList.remove("open"); };

    /* Modal da Ficha Olfativa */
    $("closeModal").onclick = closeProductModal;
    $("detailModal").onclick = function (e) {
      if (e.target === $("detailModal")) closeProductModal();
    };
    if ($("mShareBtn")) {
      $("mShareBtn").onclick = handleShareProduct;
    }
    $("mAskWa").onclick = function () {
      var item = findProduct(state.activeModalKey);
      if (!item) return;
      openWhatsApp(
        "Olá, SZ Perfumes & Presentes! Gostaria de tirar uma dúvida sobre *" +
        item.name + "* (" + item.brand + " — " + formatMoney(item.price) + "). Está disponível?"
      );
    };

    /* Sacola e Checkout */
    $("openDrawerBtn").onclick = openCartDrawer;
    $("bagTopBtn").onclick = openCartDrawer;
    $("closeDrawer").onclick = closeCartDrawer;
    $("drawerBg").onclick = function (e) {
      if (e.target === $("drawerBg")) closeCartDrawer();
    };
    $("sendOrderBtn").onclick = submitWhatsAppOrder;
    $("clearBagBtn").onclick = function () {
      state.cart = {};
      saveCart();
      state.appliedCoupon = null;
      if ($("cliCoupon")) $("cliCoupon").value = "";
      setCouponStatus("", "");
      updateCartUI();
      renderCatalog();
      closeCartDrawer();
    };

    $("cliCep").oninput = handleCepInput;

    if ($("cliPhone")) {
      $("cliPhone").oninput = function () {
        var formatted = formatPhoneDigits($("cliPhone").value);
        if ($("cliPhone").value !== formatted) {
          $("cliPhone").value = formatted;
        }
      };
    }

    if ($("cliZone")) {
      $("cliZone").onchange = function () {
        state.selectedZoneValue = $("cliZone").value;
        updateCartUI();
      };
    }

    if ($("applyCouponBtn")) {
      $("applyCouponBtn").onclick = handleCouponAction;
    }
    if ($("cliCoupon")) {
      $("cliCoupon").oninput = function () {
        syncCouponButton();
      };
      $("cliCoupon").onkeydown = function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          handleCouponAction();
        }
      };
    }

    bindSegmentedControl("segDelivery", function (val) {
      state.deliveryMode = val;
      $("deliveryBox").style.display = val === "Entrega" ? "flex" : "none";
      updateCartUI();
    });
    bindSegmentedControl("segPay", function (val) {
      state.paymentMode = val;
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeProductModal();
        closeCartDrawer();
        $("fDrop").classList.remove("open");
      }
    });
  }

  function init() {
    applySavedTheme();
    readInitialUrlFilters();
    bindEvents();
    syncFilterMenus();
    updateCartUI();
    renderCatalog();
    resolvePendingDeepLink();
    loadProductsFromSupabase();
    loadDeliveryZonesFromSupabase();
  }

  init();
})();
