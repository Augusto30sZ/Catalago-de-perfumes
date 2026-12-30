/* ==========================================================================
   SZ Perfumes & Presentes — Lógica da Vitrine (Loja)
   ========================================================================== */

(function () {
  "use strict";

  var config = window.SZ_CONFIG || {};
  var BRAND_META = window.SZ_BRAND_META || {};
  var CATEGORIES = window.SZ_CATEGORIES || [];
  var toastTimer = null;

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

  var state = {
    products: (window.SZ_FALLBACK_PRODUCTS || []).map(attachSlugKey),
    cart: {},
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
     1. Utilitários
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

  function normalizeText(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f.]/g, "");
  }

  function attachSlugKey(item, index) {
    var key = normalizeText(item.category + "-" + item.brand + "-" + item.name)
      .replace(/[^a-z0-9]+/g, "-");
    return Object.assign({}, item, {
      key: key || String(index),
      legacyIndex: String(index)
    });
  }

  function findProduct(key) {
    for (var i = 0; i < state.products.length; i++) {
      if (state.products[i].key === key) return state.products[i];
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
     2. Favoritos & Cálculos da Sacola / Combo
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
      state.cart[key] = qty;
    } else {
      delete state.cart[key];
    }
    updateCartUI();
    renderCatalog();
  }
  function isComboSplash(item) {
    return item.category === "Body Splash" && item.brand === "Brand & Arabic" && item.price <= 40;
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

    var combos = Math.floor(splashQty / comboCfg.SIZE);
    var discount = combos * comboCfg.DISCOUNT_PER_COMBO;

    return {
      count: count,
      subtotal: subtotal,
      splashQty: splashQty,
      combos: combos,
      discount: discount,
      total: subtotal - discount
    };
  }

  /* ------------------------------------------------------------------------
     3. Integração com Supabase (Produtos & Registro de Pedidos)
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
        if (!Array.isArray(rows) || !rows.length) return;

        state.products = rows.map(function (p, index) {
          return attachSlugKey({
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
            inStock: p.in_stock !== false
          }, index);
        });

        syncFilterMenus();
        updateCartUI();
        renderCatalog();
      })
      .catch(function () {
        /* Mantém catálogo offline em caso de queda de conexão */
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
      if (!cat.always && count === 0) return;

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

    if (state.brand !== "Todas" && !brandCounts[state.brand]) {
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
     5. Renderização da Vitrine, Banner do Combo & Cards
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
      btn.innerHTML = "🎉 " + totals.combos + "x Combo ativo (-" + formatMoney(totals.discount) + ") · Ver mais →";
    } else if (rem === 2) {
      btn.innerHTML = dotsHtml + " 2/3 · Falta só +1! Escolher →";
    } else if (rem === 1) {
      btn.innerHTML = dotsHtml + " 1/3 · Escolher +2 →";
    } else {
      btn.innerHTML = dotsHtml + " 0/3 para fechar combo · Ver opções →";
    }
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

    var showcase = $("showcase");
    showcase.innerHTML = "";

    if (!filtered.length) {
      showcase.innerHTML =
        '<div class="empty">Nenhum item encontrado com esses filtros.<br><br>' +
        '<button class="icon-btn" id="resetAllBtn">Limpar todos os filtros</button></div>';
      $("resetAllBtn").onclick = resetFilters;
      return;
    }

    /* Visualização unificada da categoria Ofertas */
    if (state.category === "Ofertas") {
      var sortedOffers = sortProducts(filtered, sortMode);
      var offersCountLabel = sortedOffers.length + (sortedOffers.length === 1 ? " oferta" : " ofertas");
      showcase.appendChild(
        createPromoSection("🔥 Oportunidades Especiais", "Ofertas em Destaque", offersCountLabel, sortedOffers)
      );
      return;
    }

    /* Visualização única ordenada pelo menor preço geral */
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

    /* Vitrine inicial completa: destaca ofertas em estoque logo no topo */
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

    /* Agrupamento visual por Marca / Linha */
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
     6. Modal de Detalhes (Ficha Olfativa)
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
  }

  function closeProductModal() {
    $("detailModal").className = "overlay";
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
      (totals.discount > 0 ? " · Combo aplicado!" : "");
    $("barTotal").textContent = formatMoney(totals.total);
    $("drawerTotal").textContent = formatMoney(totals.total);

    $("discLine").className = totals.discount > 0 ? "disc-line show" : "disc-line";
    $("discVal").textContent = "− " + formatMoney(totals.discount);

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
    var city = String((data && data.city) || "").trim();
    var stateUf = String((data && data.state) || "").trim();
    var cityPart = city ? city + (stateUf ? "/" + stateUf : "") : stateUf;
    var formattedAddr = formatCepAddress(data);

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
        name: item.name,
        brand: item.brand,
        qty: qty,
        unit_price: item.price,
        subtotal: sub
      };
    });

    if (totals.discount > 0) {
      lines.push("\n🎉 *Promoção Combo Body Splash (3 por R$ 100):* -" + formatMoney(totals.discount));
    }
    lines.push("\n*Total:* " + formatMoney(totals.total));

    var customerName = $("cliName").value.trim();
    var address = state.deliveryMode === "Entrega" ? buildDeliveryAddress() : "";
    var notes = $("cliObs").value.trim();
    var isGift = $("chkGift").checked;

    lines.push("\n*Detalhes do atendimento:*");
    if (customerName) lines.push("👤 Cliente: " + customerName);
    lines.push("📦 Recebimento: " + state.deliveryMode + (state.deliveryMode === "Entrega" && address ? " (" + address + ")" : ""));
    lines.push("💳 Pagamento: " + state.paymentMode);
    if (isGift) lines.push("🎁 *Embalagem especial para presente*");
    if (notes) lines.push("📝 Obs: " + notes);
    lines.push("\nPode confirmar a disponibilidade?");

    recordOrderInSupabase({
      customer_name: customerName,
      delivery_mode: state.deliveryMode,
      address: address,
      payment_method: state.paymentMode,
      is_gift: isGift,
      notes: notes,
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
    root.setAttribute("data-theme", isDark ? "light" : "dark");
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
      updateCartUI();
      renderCatalog();
      closeCartDrawer();
    };

    $("cliCep").oninput = handleCepInput;

    bindSegmentedControl("segDelivery", function (val) {
      state.deliveryMode = val;
      $("deliveryBox").style.display = val === "Entrega" ? "flex" : "none";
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
    bindEvents();
    syncFilterMenus();
    updateCartUI();
    renderCatalog();
    loadProductsFromSupabase();
  }

  init();
})();
