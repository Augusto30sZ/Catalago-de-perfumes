/* ==========================================================================
   SZ Perfumes & Presentes — Lógica do Painel Administrativo
   ========================================================================== */

(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  function showMsg(el, text, type) {
    if (!el) return;
    el.textContent = text;
    el.className = text ? "msg " + type : "msg";
  }

  const cfg = window.SZ_CONFIG;
  if (!window.supabase || !cfg) {
    showMsg(
      $("loginMsg"),
      "Não foi possível iniciar a conexão com o banco (SDK local ou js/config.js ausente).",
      "err"
    );
    return;
  }

  const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY);

  let products = [];
  let orders = [];
  let receivables = [];
  let coupons = [];
  let deliveryZones = [];
  let storeSettings = {
    pix_key: "",
    pix_beneficiary: (cfg.LEGAL && cfg.LEGAL.STORE_NAME) || "SZ Perfumes e Presentes"
  };
  let opsLoaded = false;

  /* Cache temporário da foto já otimizada em WebP 600×600 antes de salvar o produto */
  let pendingOptimizedImage = null;
  let previewObjectUrl = null;

  /* ------------------------------------------------------------------------
     1. Utilitários
     ------------------------------------------------------------------------ */
  const formatMoney = (value) =>
    "R$ " + Number(value || 0).toFixed(2).replace(".", ",");

  function esc(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function todayLocal() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function formatIsoDateBR(isoDate) {
    if (!isoDate) return "";
    const parts = String(isoDate).split("-");
    if (parts.length !== 3) return isoDate;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  function getProductStockQty(p) {
    if (p.stock_qty != null && !Number.isNaN(Number(p.stock_qty))) {
      return Math.max(0, Math.trunc(Number(p.stock_qty)));
    }
    return p.in_stock ? 1 : 0;
  }

  function getRemaining(rec) {
    const diff = Number(rec.total_amount || 0) - Number(rec.paid_amount || 0);
    return Math.max(0, Math.round(diff * 100) / 100);
  }

  function isOverdue(rec) {
    return rec.status === "pendente" && Boolean(rec.due_date) && rec.due_date < todayLocal();
  }

  function isDueToday(rec) {
    return rec.status === "pendente" && Boolean(rec.due_date) && rec.due_date === todayLocal();
  }

  function normalizeWhatsAppPhone(rawPhone) {
    const digits = String(rawPhone || "").replace(/\D/g, "");
    if (!digits) return "";
    if ((digits.length === 10 || digits.length === 11) && !digits.startsWith("55")) {
      return "55" + digits;
    }
    return digits;
  }

  function revokePreviewUrl() {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }
  }

  /* Preenche #aCat e #fCat a partir da lista única window.SZ_CONFIG.CATEGORIES */
  function populateCategorySelects() {
    const allCats = Array.isArray(cfg.CATEGORIES) ? cfg.CATEGORIES : [];
    const prodCats = allCats.filter((c) => c.isProductCategory);

    const filterSel = $("aCat");
    if (filterSel) {
      filterSel.innerHTML =
        '<option value="Todos">Todas categorias</option>' +
        prodCats
          .map((c) => `<option value="${esc(c.id)}">${esc(c.adminLabel || c.id)}</option>`)
          .join("");
    }

    const formSel = $("fCat");
    if (formSel) {
      const orderedForForm = prodCats
        .slice()
        .sort((a, b) => (a.formOrder || 99) - (b.formOrder || 99));
      formSel.innerHTML = orderedForForm
        .map((c) => `<option value="${esc(c.id)}">${esc(c.adminLabel || c.id)}</option>`)
        .join("");
    }
  }

  /* ------------------------------------------------------------------------
     2. Autenticação & Verificação de Administrador
     ------------------------------------------------------------------------ */
  async function checkAdminSession() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) {
      $("loginView").classList.remove("hidden");
      $("appView").classList.add("hidden");
      return;
    }

    const { data: adm, error } = await sb
      .from("admins")
      .select("user_id")
      .eq("user_id", session.user.id)
      .maybeSingle();

    if (error || !adm) {
      await sb.auth.signOut();
      $("loginView").classList.remove("hidden");
      $("appView").classList.add("hidden");
      showMsg(
        $("loginMsg"),
        `Esta conta (${session.user.email}) ainda não tem permissão de administrador na tabela admins.`,
        "err"
      );
      return;
    }

    $("loginView").classList.add("hidden");
    $("appView").classList.remove("hidden");
    await Promise.all([
      loadProducts(),
      loadOrders(),
      loadReceivables(),
      loadOpsData()
    ]);
  }

  async function handleLogin(e) {
    e.preventDefault();
    $("loginMsg").className = "msg";

    const { error } = await sb.auth.signInWithPassword({
      email: $("lEmail").value.trim(),
      password: $("lPass").value
    });

    if (error) {
      showMsg($("loginMsg"), "E-mail ou senha inválidos: " + error.message, "err");
      return;
    }
    await checkAdminSession();
  }

  async function handleLogout() {
    await sb.auth.signOut();
    checkAdminSession();
  }

  /* ------------------------------------------------------------------------
     3. Carregamento de Dados & Métricas do Topo
     ------------------------------------------------------------------------ */
  async function loadProducts() {
    const { data, error } = await sb
      .from("products")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });

    if (error) {
      alert("Erro ao carregar produtos: " + error.message);
      return;
    }
    products = data || [];
    renderStats();
    renderProducts();
  }

  async function loadOrders() {
    const { data, error } = await sb
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      alert("Erro ao carregar pedidos: " + error.message);
      return;
    }
    orders = data || [];
    renderStats();
    renderOrders();
  }

  async function loadReceivables() {
    const { data, error } = await sb
      .from("receivables")
      .select("*, receivable_payments(id, amount, note, paid_at)")
      .order("created_at", { ascending: false });

    if (error) {
      alert("Erro ao carregar contas a receber: " + error.message);
      return;
    }
    receivables = data || [];
    renderStats();
    updateRecTabBadge();
    renderReceivables();
    if (orders.length > 0) {
      renderOrders();
    }
  }

  async function loadOpsData() {
    await Promise.all([
      loadStoreSettings(),
      loadCoupons(),
      loadDeliveryZones()
    ]);
    opsLoaded = true;
  }

  async function loadStoreSettings() {
    const { data, error } = await sb
      .from("store_settings")
      .select("*")
      .eq("id", 1);

    if (!error && Array.isArray(data) && data.length > 0) {
      storeSettings = {
        pix_key: data[0].pix_key || "",
        pix_beneficiary: data[0].pix_beneficiary || "SZ Perfumes e Presentes"
      };
    }

    const pixInp = $("sPixKey");
    const benInp = $("sPixBeneficiary");
    if (pixInp && document.activeElement !== pixInp) {
      pixInp.value = storeSettings.pix_key || "";
    }
    if (benInp && document.activeElement !== benInp) {
      benInp.value = storeSettings.pix_beneficiary || "";
    }
  }

  async function loadCoupons() {
    const { data, error } = await sb
      .from("coupons")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      coupons = data;
      renderCoupons();
    }
  }

  async function loadDeliveryZones() {
    const { data, error } = await sb
      .from("delivery_zones")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("neighborhood", { ascending: true });

    if (!error && Array.isArray(data)) {
      deliveryZones = data;
      renderDeliveryZones();
    }
  }

  function updateRecTabBadge() {
    const overdueCount = receivables.filter(isOverdue).length;
    $("tabRec").innerHTML = overdueCount > 0
      ? `💰 A Receber <span class="tab-badge">${overdueCount}</span>`
      : "💰 A Receber";
  }

  function renderStats() {
    const ativos = products.filter((p) => p.is_active && p.in_stock).length;
    const esgotados = products.filter((p) => !p.in_stock).length;
    const novos = orders.filter((o) => o.status === "novo").length;
    const totalVendas = orders
      .filter((o) => o.status !== "cancelado")
      .reduce((acc, o) => acc + Number(o.total || 0), 0);

    const pendentes = receivables.filter((r) => r.status === "pendente");
    const totalReceber = pendentes.reduce(
      (acc, r) => acc + Math.max(0, Number(r.total_amount || 0) - Number(r.paid_amount || 0)),
      0
    );
    const atrasados = pendentes.filter(isOverdue).length;
    const recSubHtml = atrasados > 0
      ? `<span class="stat-sub alert">⚠️ ${atrasados} em atraso</span>`
      : `<span class="stat-sub">${pendentes.length} cliente(s) em aberto</span>`;

    $("statsRow").innerHTML = `
      <div class="stat"><small>Produtos Disponíveis</small><b>${ativos} / ${products.length}</b></div>
      <div class="stat"><small>Esgotados</small><b>${esgotados}</b></div>
      <div class="stat"><small>Pedidos Novos</small><b>${novos}</b></div>
      <div class="stat"><small>Total em Pedidos</small><b>${formatMoney(totalVendas)}</b></div>
      <div class="stat clickable" id="statRecCard" title="Abrir aba Contas a Receber">
        <small>Total a Receber</small>
        <b>${formatMoney(totalReceber)}</b>
        ${recSubHtml}
      </div>
    `;

    $("statRecCard").onclick = () => switchTab("rec");
  }

  /* ------------------------------------------------------------------------
     4. Gestão de Produtos (Estoque Quantitativo, Toggles Rápidos & Exclusão)
     ------------------------------------------------------------------------ */
  function renderProducts() {
    const query = $("aSearch").value.trim().toLowerCase();
    const cat = $("aCat").value;

    const list = products.filter((p) => {
      const okCat = cat === "Todos" || p.category === cat;
      const okQuery = !query || `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(query);
      return okCat && okQuery;
    });

    const wrap = $("prodList");
    if (!list.length) {
      wrap.innerHTML = '<div class="empty-msg">Nenhum produto encontrado.</div>';
      return;
    }

    wrap.innerHTML = "";
    list.forEach((p) => {
      const qty = getProductStockQty(p);
      const inStock = qty > 0 && Boolean(p.in_stock);

      const row = document.createElement("div");
      row.className = "p-row" + (!p.is_active ? " off" : "");
      row.innerHTML = `
        <img src="${esc(p.image_url)}" alt="${esc(p.name)}">
        <div class="p-meta">
          <div class="top">${esc(p.brand)} · ${esc(p.category)} · ${esc(p.gender)}</div>
          <div class="title">${esc(p.name)}</div>
          <div class="sub">${esc(p.volume || "")} ${p.family ? "· " + esc(p.family) : ""}</div>
        </div>
        <div class="p-price">${formatMoney(p.price)}</div>
        <div class="p-ctrl">
          <div class="stk-ctrl" title="Quantidade disponível em estoque">
            <button type="button" class="stk-btn" data-stk="-1" aria-label="Diminuir estoque">−</button>
            <span class="stk-num" data-stk-num>${qty} un.</span>
            <button type="button" class="stk-btn" data-stk="+1" aria-label="Aumentar estoque">+</button>
          </div>
          <button type="button" class="pill-tog ${inStock ? "ok" : "err"}" data-tog="in_stock">${inStock ? "● Em estoque" : "✕ Esgotado"}</button>
          <button type="button" class="pill-tog ${p.is_promo ? "gold" : ""}" data-tog="is_promo">🔥 Oferta</button>
          <button type="button" class="pill-tog ${p.is_active ? "ok" : ""}" data-tog="is_active">${p.is_active ? "Visível" : "Oculto"}</button>
          <button type="button" class="btn sm" data-edit="1">Editar</button>
          <button type="button" class="btn sm danger" data-del="1">Excluir</button>
        </div>
      `;

      row.onclick = async (e) => {
        const stkBtn = e.target.closest("[data-stk]");
        if (stkBtn) {
          const delta = Number(stkBtn.getAttribute("data-stk"));
          const nextQty = Math.max(0, qty + delta);
          if (nextQty === qty) return;

          const nextInStock = nextQty > 0;
          const { error } = await sb
            .from("products")
            .update({ stock_qty: nextQty, in_stock: nextInStock })
            .eq("id", p.id);

          if (error) {
            alert("Erro ao ajustar estoque: " + error.message);
            return;
          }
          p.stock_qty = nextQty;
          p.in_stock = nextInStock;
          renderStats();
          renderProducts();
          return;
        }

        const togBtn = e.target.closest("[data-tog]");
        if (togBtn) {
          const field = togBtn.getAttribute("data-tog");
          const nextValue = !p[field];
          const patch = { [field]: nextValue };

          if (field === "in_stock") {
            patch.stock_qty = nextValue ? Math.max(1, qty) : 0;
          }

          const { error } = await sb.from("products").update(patch).eq("id", p.id);
          if (error) {
            alert("Erro ao atualizar: " + error.message);
            return;
          }
          Object.assign(p, patch);
          renderStats();
          renderProducts();
          return;
        }

        if (e.target.closest("[data-edit]")) {
          openProdModal(p);
        } else if (e.target.closest("[data-del]")) {
          if (!confirm(`Tem certeza que deseja excluir "${p.name}"?`)) return;
          const { error } = await sb.from("products").delete().eq("id", p.id);
          if (error) {
            alert("Erro ao excluir: " + error.message);
            return;
          }
          await loadProducts();
        }
      };

      wrap.appendChild(row);
    });
  }

  /* ------------------------------------------------------------------------
     5. Gestão de Pedidos (Baixa Automática de Estoque + Ponte p/ A Receber)
     ------------------------------------------------------------------------ */
  function openRecFromOrder(order) {
    $("recFormMsg").className = "msg";
    $("recForm").reset();
    $("rId").value = "";
    $("rOrderId").value = String(order.id);
    $("recModalTitle").textContent = `Gerar A Receber · Pedido #${order.id}`;

    const itemsSummary = (order.items || [])
      .map((it) => `${Number(it.qty)}x ${it.name}`)
      .join(", ");

    $("rName").value = order.customer_name || "";
    $("rPhone").value = order.customer_phone || "";
    $("rDesc").value = itemsSummary
      ? `Pedido #${order.id}: ${itemsSummary}`
      : `Pedido #${order.id}`;
    $("rTotal").value = Number(order.total || 0).toFixed(2);
    $("rEntry").value = "";
    $("rEntryWrap").classList.remove("hidden");
    $("rDue").value = "";
    $("rNotes").value = order.notes || "";

    $("recModal").classList.add("show");
    if ($("rName").value) {
      $("rEntry").focus();
    } else {
      $("rName").focus();
    }
  }

  function renderOrders() {
    const statusFilter = $("oFilter").value;
    const list = orders.filter((o) => statusFilter === "todos" || o.status === statusFilter);
    const wrap = $("orderList");

    if (!list.length) {
      wrap.innerHTML = '<div class="empty-msg">Nenhum pedido registrado ainda.</div>';
      return;
    }

    wrap.innerHTML = "";
    list.forEach((o) => {
      const dateStr = new Date(o.created_at).toLocaleString("pt-BR");
      const itemsHtml = (o.items || [])
        .map((it) => `<div>• ${Number(it.qty)}x <b>${esc(it.name)}</b> (${esc(it.brand || "")}) — ${formatMoney(it.subtotal)}</div>`)
        .join("");

      const waDigits = normalizeWhatsAppPhone(o.customer_phone);
      const phoneHtml = o.customer_phone
        ? waDigits
          ? ` · 📞 <a class="o-phone-link" href="https://wa.me/${esc(waDigits)}" target="_blank" rel="noopener">${esc(o.customer_phone)}</a>`
          : ` · 📞 ${esc(o.customer_phone)}`
        : "";

      const deliveryFee = Number(o.delivery_fee || 0);
      const deliveryZoneNote = o.delivery_neighborhood
        ? ` · 🛵 Bairro: <b>${esc(o.delivery_neighborhood)}</b> (${deliveryFee > 0 ? "+" + formatMoney(deliveryFee) : "Grátis"})`
        : deliveryFee > 0
          ? ` · 🛵 Taxa: +${formatMoney(deliveryFee)}`
          : "";

      const couponDiscount = Number(o.coupon_discount || 0);
      const comboDiscount = Math.max(0, Math.round((Number(o.discount || 0) - couponDiscount) * 100) / 100);

      const discParts = [];
      if (comboDiscount > 0) {
        discParts.push(`<span class="o-disc">Combo: -${formatMoney(comboDiscount)}</span>`);
      }
      if (o.coupon_code && couponDiscount > 0) {
        discParts.push(`<span class="o-disc">🏷️ Cupom ${esc(o.coupon_code)}: -${formatMoney(couponDiscount)}</span>`);
      } else if (o.discount > 0 && discParts.length === 0) {
        discParts.push(`<span class="o-disc">Desconto: -${formatMoney(o.discount)}</span>`);
      }

      const stockBadgeHtml = o.stock_deducted
        ? '<span class="o-pill ok">📉 Estoque baixado</span>'
        : "";

      const linkedRec = receivables.find((r) => r.order_id != null && Number(r.order_id) === Number(o.id));
      let recActionHtml = "";
      if (linkedRec) {
        const rem = getRemaining(linkedRec);
        const recLabel = linkedRec.status === "quitado"
          ? "💰 Quitado em A Receber"
          : `💰 Ver em A Receber (${formatMoney(rem)})`;
        recActionHtml = `<button type="button" class="btn sm" data-view-rec="${linkedRec.id}">${esc(recLabel)}</button>`;
      } else if (o.status !== "cancelado") {
        recActionHtml = `<button type="button" class="btn sm gold" data-gen-rec="${o.id}">💰 Gerar A Receber</button>`;
      }

      const card = document.createElement("div");
      card.className = "o-card";
      card.innerHTML = `
        <div class="o-head">
          <div>
            <b>Pedido #${o.id}</b> · ${esc(o.customer_name || "Cliente sem nome")}${phoneHtml}
            <div class="o-date">${esc(dateStr)}</div>
          </div>
          <div class="o-badges">
            ${stockBadgeHtml}
            <select class="st-sel" data-oid="${o.id}">
              <option value="novo" ${o.status === "novo" ? "selected" : ""}>🟡 Novo</option>
              <option value="confirmado" ${o.status === "confirmado" ? "selected" : ""}>🔵 Confirmado</option>
              <option value="entregue" ${o.status === "entregue" ? "selected" : ""}>🟢 Entregue</option>
              <option value="cancelado" ${o.status === "cancelado" ? "selected" : ""}>🔴 Cancelado</option>
            </select>
          </div>
        </div>
        <div class="o-items">${itemsHtml}</div>
        <div class="o-meta">
          📦 ${esc(o.delivery_mode)}${o.address ? " (" + esc(o.address) + ")" : ""}${deliveryZoneNote} · 💳 ${esc(o.payment_method)}
          ${o.is_gift ? " · <b>🎁 Para presente</b>" : ""}
          ${o.notes ? "<br>📝 " + esc(o.notes) : ""}
        </div>
        <div class="o-foot">
          <div class="o-foot-left">${discParts.join(" · ")}</div>
          <div class="o-foot-right">
            ${recActionHtml}
            <b class="o-total">${formatMoney(o.total)}</b>
          </div>
        </div>
      `;

      const statusSel = card.querySelector(".st-sel");
      statusSel.onchange = async (e) => {
        const prevStatus = o.status;
        const nextStatus = e.target.value;
        statusSel.disabled = true;

        const { error } = await sb.from("orders").update({ status: nextStatus }).eq("id", o.id);
        statusSel.disabled = false;

        if (error) {
          e.target.value = prevStatus;
          alert("Não foi possível alterar o status: " + error.message);
          return;
        }

        await Promise.all([loadOrders(), loadProducts(), loadCoupons()]);
      };

      const genBtn = card.querySelector("[data-gen-rec]");
      if (genBtn) {
        genBtn.onclick = () => openRecFromOrder(o);
      }

      const viewBtn = card.querySelector("[data-view-rec]");
      if (viewBtn && linkedRec) {
        viewBtn.onclick = () => {
          $("rFilter").value = "todos";
          $("rSearch").value = linkedRec.customer_name || "";
          switchTab("rec");
          renderReceivables();
        };
      }

      wrap.appendChild(card);
    });
  }

  /* ------------------------------------------------------------------------
     6. Modal de Produto & Compressão Automática WebP 600×600 no Upload
     ------------------------------------------------------------------------ */
  function setImgInfo(text, tone) {
    const el = $("fImgInfo");
    if (!el) return;
    el.textContent = text || "";
    el.className = "img-info" + (tone ? " " + tone : "");
  }

  function compressImageToWebP(file) {
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error("Nenhum arquivo selecionado."));
        return;
      }

      const isHeic =
        /\.(heic|heif)$/i.test(file.name || "") ||
        /^image\/hei(c|f)/i.test(file.type || "");

      const tempUrl = URL.createObjectURL(file);
      const img = new Image();

      img.onload = () => {
        URL.revokeObjectURL(tempUrl);
        try {
          const TARGET = 600;
          const canvas = document.createElement("canvas");
          canvas.width = TARGET;
          canvas.height = TARGET;

          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, TARGET, TARGET);

          const srcW = img.naturalWidth || img.width || TARGET;
          const srcH = img.naturalHeight || img.height || TARGET;
          const scale = Math.min(TARGET / srcW, TARGET / srcH);
          const drawW = Math.round(srcW * scale);
          const drawH = Math.round(srcH * scale);
          const dx = Math.round((TARGET - drawW) / 2);
          const dy = Math.round((TARGET - drawH) / 2);

          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, dx, dy, drawW, drawH);

          canvas.toBlob(
            (webpBlob) => {
              if (webpBlob && webpBlob.type === "image/webp") {
                resolve({
                  blob: webpBlob,
                  ext: "webp",
                  contentType: "image/webp",
                  width: TARGET,
                  height: TARGET
                });
                return;
              }

              canvas.toBlob(
                (jpgBlob) => {
                  if (!jpgBlob) {
                    reject(new Error("Falha ao comprimir imagem no navegador."));
                    return;
                  }
                  resolve({
                    blob: jpgBlob,
                    ext: "jpg",
                    contentType: "image/jpeg",
                    width: TARGET,
                    height: TARGET
                  });
                },
                "image/jpeg",
                0.86
              );
            },
            "image/webp",
            0.85
          );
        } catch (err) {
          reject(err);
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(tempUrl);
        if (isHeic) {
          reject(
            new Error(
              "Formato HEIC não suportado neste navegador. Exporte como JPG/PNG ou envie pelo Safari."
            )
          );
        } else {
          reject(new Error("Não foi possível decodificar o arquivo de imagem selecionado."));
        }
      };

      img.src = tempUrl;
    });
  }

  function openProdModal(product) {
    $("formMsg").className = "msg";
    $("fFile").value = "";
    pendingOptimizedImage = null;
    revokePreviewUrl();
    setImgInfo("", "");

    if (product) {
      const qty = getProductStockQty(product);
      $("modalTitle").textContent = "Editar Produto";
      $("fId").value = product.id;
      $("fName").value = product.name;
      $("fBrand").value = product.brand;
      $("fCat").value = product.category;
      $("fPrice").value = product.price;
      $("fOldPrice").value = product.old_price || "";
      $("fGen").value = product.gender || "Compartilhável";
      $("fVol").value = product.volume || "";
      $("fFam").value = product.family || "";
      $("fNotes").value = product.notes || "";
      $("fStockQty").value = qty;
      $("fOrder").value = product.sort_order ?? 100;
      $("fImgUrl").value = product.image_url || "";
      $("fImgPrev").src = product.image_url || "";
      $("fStock").checked = qty > 0 && Boolean(product.in_stock);
      $("fPromo").checked = Boolean(product.is_promo);
      $("fActive").checked = Boolean(product.is_active);
    } else {
      $("modalTitle").textContent = "Novo Produto";
      $("prodForm").reset();
      $("fId").value = "";
      $("fStockQty").value = 1;
      $("fOrder").value = 100;
      $("fStock").checked = true;
      $("fActive").checked = true;
      $("fImgPrev").removeAttribute("src");
    }

    $("prodModal").classList.add("show");
  }

  async function handleFileInputChange() {
    const file = $("fFile").files[0];
    pendingOptimizedImage = null;
    revokePreviewUrl();

    if (!file) {
      setImgInfo("", "");
      return;
    }

    setImgInfo("Otimizando imagem p/ 600×600…", "");
    try {
      const optimized = await compressImageToWebP(file);
      pendingOptimizedImage = optimized;
      previewObjectUrl = URL.createObjectURL(optimized.blob);
      $("fImgPrev").src = previewObjectUrl;

      const kb = Math.max(1, Math.round(optimized.blob.size / 1024));
      const fmtLabel = optimized.ext.toUpperCase();
      setImgInfo(`✓ Otimizada p/ ${fmtLabel} 600×600 (${kb} KB)`, "ok");
    } catch (err) {
      $("fFile").value = "";
      setImgInfo(err.message || "Erro ao otimizar imagem.", "err");
    }
  }

  async function uploadImageIfNeeded(file, productName) {
    if (!file && !pendingOptimizedImage) return $("fImgUrl").value.trim();

    const optimized = pendingOptimizedImage || (await compressImageToWebP(file));
    const slug = (productName || "produto")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "produto";

    const path = `${slug}-${Date.now()}.${optimized.ext}`;

    const { error: uploadError } = await sb.storage
      .from("product-images")
      .upload(path, optimized.blob, {
        upsert: true,
        contentType: optimized.contentType
      });

    if (uploadError) throw uploadError;

    const { data: pub } = sb.storage.from("product-images").getPublicUrl(path);
    return pub.publicUrl;
  }

  async function handleSaveProduct(e) {
    e.preventDefault();
    const btn = $("saveProdBtn");
    btn.disabled = true;
    btn.textContent = "Salvando…";
    $("formMsg").className = "msg";

    try {
      const name = $("fName").value.trim();
      const imageUrl = await uploadImageIfNeeded($("fFile").files[0], name);
      const rawQty = Math.max(0, Math.trunc(Number($("fStockQty").value || 0)));
      const stockQty = $("fStock").checked ? Math.max(1, rawQty) : 0;

      const payload = {
        name,
        brand: $("fBrand").value.trim(),
        category: $("fCat").value,
        price: Number($("fPrice").value),
        old_price: $("fOldPrice").value ? Number($("fOldPrice").value) : null,
        gender: $("fGen").value,
        volume: $("fVol").value.trim(),
        family: $("fFam").value.trim(),
        notes: $("fNotes").value.trim(),
        stock_qty: stockQty,
        sort_order: Number($("fOrder").value || 100),
        image_url: imageUrl,
        in_stock: stockQty > 0,
        is_promo: $("fPromo").checked,
        is_active: $("fActive").checked
      };

      const id = $("fId").value;
      const { error } = id
        ? await sb.from("products").update(payload).eq("id", Number(id))
        : await sb.from("products").insert(payload);

      if (error) throw error;

      pendingOptimizedImage = null;
      revokePreviewUrl();
      $("prodModal").classList.remove("show");
      await loadProducts();
    } catch (err) {
      showMsg($("formMsg"), "Erro ao salvar: " + (err.message || err), "err");
    } finally {
      btn.disabled = false;
      btn.textContent = "Salvar Produto";
    }
  }

  /* ------------------------------------------------------------------------
     7. Gestão de Contas a Receber, Abatimentos & Cobrança 1-Clique WhatsApp
     ------------------------------------------------------------------------ */
  function getRecSortRank(rec) {
    if (isOverdue(rec)) return 0;
    if (rec.status === "pendente" && rec.due_date) return 1;
    if (rec.status === "pendente") return 2;
    return 3;
  }

  function compareReceivables(a, b) {
    const rankA = getRecSortRank(a);
    const rankB = getRecSortRank(b);
    if (rankA !== rankB) return rankA - rankB;

    if (rankA === 0 || rankA === 1) {
      return String(a.due_date).localeCompare(String(b.due_date));
    }
    return String(b.created_at || "").localeCompare(String(a.created_at || ""));
  }

  function getRecStatusBadge(rec) {
    if (rec.status === "quitado") {
      return { cls: "paid", label: "✅ Quitado" };
    }
    if (isOverdue(rec)) {
      return { cls: "overdue", label: `⚠️ Vencido em ${formatIsoDateBR(rec.due_date)}` };
    }
    if (isDueToday(rec)) {
      return { cls: "today", label: "⏰ Vence hoje" };
    }
    if (rec.due_date) {
      return { cls: "scheduled", label: `🗓️ Combinado p/ ${formatIsoDateBR(rec.due_date)}` };
    }
    return { cls: "open", label: "🟡 Em aberto" };
  }

  function openReceivableWhatsApp(rec) {
    const total = Number(rec.total_amount || 0);
    const paid = Number(rec.paid_amount || 0);
    const rem = getRemaining(rec);
    const firstName = String(rec.customer_name || "Cliente").trim().split(/\s+/)[0];

    const lines = [
      `Olá, *${firstName}*! Tudo bem?`,
      "Passando com o resumo atualizado da sua compra na *SZ Perfumes & Presentes*:\n",
      `🧴 *Itens:* ${rec.description}`,
      `💰 *Valor total:* ${formatMoney(total)} · *Já pago:* ${formatMoney(paid)}`,
      `📌 *Saldo restante:* *${formatMoney(rem)}*`
    ];

    if (rec.due_date) {
      lines.push(`🗓️ *Data combinada:* ${formatIsoDateBR(rec.due_date)}`);
    }

    const pixKey = String(storeSettings.pix_key || "").trim();
    const pixName = String(storeSettings.pix_beneficiary || "").trim();
    if (pixKey) {
      lines.push(
        `\n💳 *Chave Pix:* ${pixKey}` + (pixName ? ` (${pixName})` : "")
      );
    }

    lines.push("\nQualquer dúvida ou para enviar o comprovante, é só me responder por aqui. Muito obrigado!");

    const digits = normalizeWhatsAppPhone(rec.customer_phone);
    const base = digits.length >= 10 ? `https://wa.me/${digits}` : "https://wa.me/";
    const url = `${base}?text=${encodeURIComponent(lines.join("\n"))}`;
    window.open(url, "_blank");
  }

  function renderReceivables() {
    const query = $("rSearch").value.trim().toLowerCase();
    const filter = $("rFilter").value;

    const list = receivables
      .filter((r) => {
        const matchesFilter =
          filter === "todos" ||
          (filter === "pendente" && r.status === "pendente") ||
          (filter === "atrasado" && isOverdue(r)) ||
          (filter === "quitado" && r.status === "quitado");

        const haystack = `${r.customer_name || ""} ${r.customer_phone || ""} ${r.description || ""} ${r.notes || ""}`.toLowerCase();
        const matchesQuery = !query || haystack.includes(query);
        return matchesFilter && matchesQuery;
      })
      .sort(compareReceivables);

    const wrap = $("recList");
    if (!list.length) {
      wrap.innerHTML = '<div class="empty-msg">Nenhuma conta encontrada para este filtro.</div>';
      return;
    }

    wrap.innerHTML = "";
    list.forEach((r) => {
      const total = Number(r.total_amount || 0);
      const paid = Number(r.paid_amount || 0);
      const rem = getRemaining(r);
      const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
      const overdue = isOverdue(r);
      const isPaid = r.status === "quitado";
      const badge = getRecStatusBadge(r);

      const payments = (r.receivable_payments || [])
        .slice()
        .sort((a, b) => new Date(a.paid_at) - new Date(b.paid_at));

      const paymentsHtml = payments.length
        ? `
          <div class="r-pays">
            <div class="r-pays-title">Histórico de Pagamentos (${payments.length})</div>
            ${payments
              .map((p) => {
                const dt = new Date(p.paid_at).toLocaleDateString("pt-BR");
                const noteTxt = p.note ? ` · ${esc(p.note)}` : "";
                return `
                  <div class="r-pay-item">
                    <span>${esc(dt)} — <b>${formatMoney(p.amount)}</b>${noteTxt}</span>
                    <button type="button" class="pay-del-btn" data-del-pay="${p.id}" title="Estornar este pagamento">✕</button>
                  </div>
                `;
              })
              .join("")}
          </div>
        `
        : "";

      const card = document.createElement("div");
      card.className = "r-card" + (overdue ? " overdue" : "") + (isPaid ? " paid" : "");
      card.innerHTML = `
        <div class="r-head">
          <div class="r-person">
            <div class="r-name">${esc(r.customer_name)}</div>
            ${r.customer_phone ? `<div class="r-phone">📞 ${esc(r.customer_phone)}</div>` : ""}
          </div>
          <span class="r-badge ${badge.cls}">${esc(badge.label)}</span>
        </div>

        <div>
          <div class="r-desc">🧴 ${esc(r.description)}</div>
          ${r.notes ? `<div class="r-notes">📝 ${esc(r.notes)}</div>` : ""}
        </div>

        <div class="r-fin-box">
          <div class="r-fin-row">
            <span class="r-fin-meta">Total: <b>${formatMoney(total)}</b> · Já pagou: <b>${formatMoney(paid)}</b> (${pct}%)</span>
            <span class="r-rem ${overdue ? "overdue" : isPaid ? "paid" : ""}">
              ${rem > 0 ? `Falta pagar: ${formatMoney(rem)}` : "Quitado"}
            </span>
          </div>
          <div class="r-bar">
            <div class="r-bar-fill ${isPaid || pct >= 100 ? "done" : ""}" style="width: ${pct}%"></div>
          </div>
        </div>

        ${paymentsHtml}

        <div class="r-actions">
          ${rem > 0 ? `<button type="button" class="btn sm wa" data-wa-rec="${r.id}">📲 Cobrar no WhatsApp</button>` : ""}
          ${rem > 0 ? '<button type="button" class="btn sm gold" data-pay="1">+ Abater valor</button>' : ""}
          <button type="button" class="btn sm" data-edit-rec="1">Editar</button>
          <button type="button" class="btn sm danger" data-del-rec="1">Excluir</button>
        </div>
      `;

      card.onclick = async (e) => {
        const btn = e.target.closest("[data-wa-rec], [data-del-pay], [data-pay], [data-edit-rec], [data-del-rec]");
        if (!btn) return;

        if (btn.hasAttribute("data-wa-rec")) {
          openReceivableWhatsApp(r);
          return;
        }

        const payId = btn.getAttribute("data-del-pay");
        if (payId) {
          if (!confirm("Deseja realmente estornar/excluir este lançamento de pagamento?")) return;
          const { error } = await sb.from("receivable_payments").delete().eq("id", Number(payId));
          if (error) {
            alert("Erro ao excluir pagamento: " + error.message);
            return;
          }
          await loadReceivables();
          return;
        }

        if (btn.hasAttribute("data-pay")) {
          openPayModal(r);
        } else if (btn.hasAttribute("data-edit-rec")) {
          openRecModal(r);
        } else if (btn.hasAttribute("data-del-rec")) {
          if (!confirm(`Tem certeza que deseja excluir a cobrança de "${r.customer_name}"?`)) return;
          const { error } = await sb.from("receivables").delete().eq("id", r.id);
          if (error) {
            alert("Erro ao excluir cobrança: " + error.message);
            return;
          }
          await loadReceivables();
        }
      };

      wrap.appendChild(card);
    });
  }

  function openRecModal(rec) {
    $("recFormMsg").className = "msg";

    if (rec) {
      $("recModalTitle").textContent = "Editar Cobrança";
      $("rId").value = rec.id;
      $("rOrderId").value = rec.order_id || "";
      $("rName").value = rec.customer_name || "";
      $("rPhone").value = rec.customer_phone || "";
      $("rDesc").value = rec.description || "";
      $("rTotal").value = Number(rec.total_amount || 0).toFixed(2);
      $("rEntry").value = "";
      $("rEntryWrap").classList.add("hidden");
      $("rDue").value = rec.due_date || "";
      $("rNotes").value = rec.notes || "";
    } else {
      $("recModalTitle").textContent = "Nova Cobrança";
      $("recForm").reset();
      $("rId").value = "";
      $("rOrderId").value = "";
      $("rEntryWrap").classList.remove("hidden");
    }

    $("recModal").classList.add("show");
  }

  async function handleSaveReceivable(e) {
    e.preventDefault();
    const btn = $("saveRecBtn");
    btn.disabled = true;
    btn.textContent = "Salvando…";
    $("recFormMsg").className = "msg";

    try {
      const id = $("rId").value;
      const orderIdRaw = $("rOrderId").value;
      const total = Math.round(Number($("rTotal").value || 0) * 100) / 100;
      const entry = Math.round(Number($("rEntry").value || 0) * 100) / 100;

      if (total <= 0) {
        throw new Error("Informe um valor total maior que zero.");
      }

      if (!id && entry > total) {
        throw new Error("A entrada paga agora não pode ser maior que o valor total.");
      }

      const payload = {
        customer_name: $("rName").value.trim(),
        customer_phone: $("rPhone").value.trim() || "",
        description: $("rDesc").value.trim(),
        total_amount: total,
        due_date: $("rDue").value || null,
        notes: $("rNotes").value.trim() || ""
      };

      if (id) {
        const existing = receivables.find((item) => item.id === Number(id));
        const paidSoFar = Number(existing?.paid_amount || 0);
        const updatePayload = {
          ...payload,
          status: paidSoFar >= total ? "quitado" : "pendente",
          updated_at: new Date().toISOString()
        };

        const { error } = await sb.from("receivables").update(updatePayload).eq("id", Number(id));
        if (error) throw error;
      } else {
        if (orderIdRaw) {
          payload.order_id = Number(orderIdRaw);
        }

        const { data: created, error: createError } = await sb
          .from("receivables")
          .insert(payload)
          .select("id")
          .single();

        if (createError) throw createError;

        if (entry > 0) {
          const { error: payError } = await sb.from("receivable_payments").insert({
            receivable_id: created.id,
            amount: entry,
            note: "Entrada inicial"
          });
          if (payError) throw payError;
        }
      }

      $("recModal").classList.remove("show");
      await loadReceivables();
    } catch (err) {
      showMsg($("recFormMsg"), "Erro ao salvar: " + (err.message || err), "err");
    } finally {
      btn.disabled = false;
      btn.textContent = "Salvar Cobrança";
    }
  }

  function openPayModal(rec) {
    const rem = getRemaining(rec);
    $("payFormMsg").className = "msg";
    $("payForm").reset();
    $("pRecId").value = rec.id;
    $("pNextDue").value = rec.due_date || "";

    $("paySummary").innerHTML = `
      <div><b>${esc(rec.customer_name)}</b> · ${esc(rec.description)}</div>
      <div class="rem-highlight">Falta pagar: ${formatMoney(rem)}</div>
    `;

    $("fillFullPayBtn").textContent = `Quitar tudo (${formatMoney(rem)})`;
    $("fillFullPayBtn").onclick = () => {
      $("pAmount").value = rem.toFixed(2);
    };

    $("payModal").classList.add("show");
  }

  async function handleSavePayment(e) {
    e.preventDefault();
    const btn = $("savePayBtn");
    btn.disabled = true;
    btn.textContent = "Salvando…";
    $("payFormMsg").className = "msg";

    try {
      const recId = Number($("pRecId").value);
      const rec = receivables.find((item) => item.id === recId);
      if (!rec) throw new Error("Cobrança não encontrada.");

      const rem = getRemaining(rec);
      const amount = Math.round(Number($("pAmount").value || 0) * 100) / 100;

      if (amount <= 0) {
        throw new Error("Informe um valor recebido maior que zero.");
      }
      if (amount > rem + 0.009) {
        throw new Error(`O valor informado excede o saldo restante (${formatMoney(rem)}).`);
      }

      const { error: payError } = await sb.from("receivable_payments").insert({
        receivable_id: rec.id,
        amount,
        note: $("pNote").value.trim() || ""
      });
      if (payError) throw payError;

      const remAfter = Math.max(0, Math.round((rem - amount) * 100) / 100);
      const nextDue = $("pNextDue").value || null;
      const prevDue = rec.due_date || null;

      if (remAfter > 0 && nextDue !== prevDue) {
        const { error: dueError } = await sb
          .from("receivables")
          .update({ due_date: nextDue, updated_at: new Date().toISOString() })
          .eq("id", rec.id);
        if (dueError) throw dueError;
      }

      $("payModal").classList.remove("show");
      await loadReceivables();
    } catch (err) {
      showMsg($("payFormMsg"), "Erro ao registrar pagamento: " + (err.message || err), "err");
    } finally {
      btn.disabled = false;
      btn.textContent = "Confirmar Abatimento";
    }
  }

  /* ------------------------------------------------------------------------
     8. Aba Operação & Regras (Chave Pix, Cupons de Desconto & Bairros/Taxas)
     ------------------------------------------------------------------------ */
  async function handleSavePix(e) {
    e.preventDefault();
    const btn = $("savePixBtn");
    btn.disabled = true;
    btn.textContent = "Salvando…";
    showMsg($("pixMsg"), "", "");

    try {
      const pixKey = $("sPixKey").value.trim();
      const pixBeneficiary = $("sPixBeneficiary").value.trim() || "SZ Perfumes e Presentes";

      const { error } = await sb
        .from("store_settings")
        .upsert({ id: 1, pix_key: pixKey, pix_beneficiary: pixBeneficiary });

      if (error) throw error;

      storeSettings = { pix_key: pixKey, pix_beneficiary: pixBeneficiary };
      showMsg($("pixMsg"), "✓ Chave Pix salva com sucesso para as cobranças no WhatsApp!", "ok");
    } catch (err) {
      showMsg($("pixMsg"), "Erro ao salvar Chave Pix: " + (err.message || err), "err");
    } finally {
      btn.disabled = false;
      btn.textContent = "Salvar Chave Pix";
    }
  }

  function renderCoupons() {
    const wrap = $("couponList");
    if (!wrap) return;

    if (!coupons.length) {
      wrap.innerHTML = '<div class="empty-msg">Nenhum cupom cadastrado ainda.</div>';
      return;
    }

    wrap.innerHTML = "";
    coupons.forEach((c) => {
      const ruleText = c.discount_type === "percent"
        ? `${Number(c.discount_value)}% OFF`
        : `${formatMoney(c.discount_value)} OFF`;
      const minText = Number(c.min_order_total || 0) > 0
        ? `Mínimo: ${formatMoney(c.min_order_total)}`
        : "Sem pedido mínimo";
      const usesText = c.max_uses
        ? `Usos: ${c.uses_count || 0}/${c.max_uses}`
        : `Usos: ${c.uses_count || 0} (ilimitado)`;
      const expText = c.expires_at
        ? ` · Validade: ${formatIsoDateBR(c.expires_at)}`
        : "";

      const item = document.createElement("div");
      item.className = "ops-item" + (!c.is_active ? " off" : "");
      item.innerHTML = `
        <div class="ops-item-main">
          <div class="ops-item-title">
            <span class="ops-code">${esc(c.code)}</span>
            <span>${esc(ruleText)}</span>
          </div>
          <div class="ops-item-sub">${esc(minText)} · ${esc(usesText)}${esc(expText)}</div>
        </div>
        <div class="ops-item-ctrl">
          <button type="button" class="pill-tog ${c.is_active ? "ok" : ""}" data-tog-coupon="${c.id}">
            ${c.is_active ? "● Ativo" : "Pausado"}
          </button>
          <button type="button" class="btn sm danger" data-del-coupon="${c.id}">Excluir</button>
        </div>
      `;

      item.onclick = async (e) => {
        const tog = e.target.closest("[data-tog-coupon]");
        if (tog) {
          const { error } = await sb
            .from("coupons")
            .update({ is_active: !c.is_active })
            .eq("id", c.id);
          if (error) {
            alert("Erro ao atualizar cupom: " + error.message);
            return;
          }
          await loadCoupons();
          return;
        }

        const del = e.target.closest("[data-del-coupon]");
        if (del) {
          if (!confirm(`Excluir o cupom "${c.code}"?`)) return;
          const { error } = await sb.from("coupons").delete().eq("id", c.id);
          if (error) {
            alert("Erro ao excluir cupom: " + error.message);
            return;
          }
          await loadCoupons();
        }
      };

      wrap.appendChild(item);
    });
  }

  async function handleSaveCoupon(e) {
    e.preventDefault();
    const btn = $("saveCouponBtn");
    btn.disabled = true;
    showMsg($("couponMsg"), "", "");

    try {
      const code = $("cCode").value.trim().toUpperCase();
      const discountType = $("cType").value;
      const discountValue = Number($("cValue").value || 0);
      const minOrderTotal = Math.max(0, Number($("cMinTotal").value || 0));
      const maxUses = $("cMaxUses").value ? Number($("cMaxUses").value) : null;
      const expiresAt = $("cExpires").value || null;

      if (code.length < 2 || code.length > 32) {
        throw new Error("O código do cupom deve ter entre 2 e 32 caracteres.");
      }
      if (discountValue <= 0 || (discountType === "percent" && discountValue > 100)) {
        throw new Error("Informe um valor de desconto válido.");
      }

      const { error } = await sb.from("coupons").insert({
        code,
        discount_type: discountType,
        discount_value: discountValue,
        min_order_total: minOrderTotal,
        max_uses: maxUses,
        expires_at: expiresAt,
        is_active: true
      });

      if (error) throw error;

      $("couponForm").reset();
      showMsg($("couponMsg"), `✓ Cupom ${code} criado com sucesso!`, "ok");
      await loadCoupons();
    } catch (err) {
      showMsg($("couponMsg"), "Erro ao criar cupom: " + (err.message || err), "err");
    } finally {
      btn.disabled = false;
    }
  }

  function renderDeliveryZones() {
    const wrap = $("zoneList");
    if (!wrap) return;

    if (!deliveryZones.length) {
      wrap.innerHTML = '<div class="empty-msg">Nenhum bairro cadastrado (entrega combinada manualmente no WhatsApp).</div>';
      return;
    }

    wrap.innerHTML = "";
    deliveryZones.forEach((z) => {
      const feeNum = Number(z.fee || 0);
      const feeText = feeNum > 0 ? formatMoney(feeNum) : "Entrega Grátis";
      const timeText = z.estimated_time ? ` · Prazo: ${z.estimated_time}` : "";

      const item = document.createElement("div");
      item.className = "ops-item" + (!z.is_active ? " off" : "");
      item.innerHTML = `
        <div class="ops-item-main">
          <div class="ops-item-title">
            <span>🛵 ${esc(z.neighborhood)}</span>
            <span class="o-pill gold">${esc(feeText)}</span>
          </div>
          <div class="ops-item-sub">${esc(z.city || "Parnaíba - PI")}${esc(timeText)}</div>
        </div>
        <div class="ops-item-ctrl">
          <button type="button" class="pill-tog ${z.is_active ? "ok" : ""}" data-tog-zone="${z.id}">
            ${z.is_active ? "● Ativo" : "Pausado"}
          </button>
          <button type="button" class="btn sm danger" data-del-zone="${z.id}">Excluir</button>
        </div>
      `;

      item.onclick = async (e) => {
        const tog = e.target.closest("[data-tog-zone]");
        if (tog) {
          const { error } = await sb
            .from("delivery_zones")
            .update({ is_active: !z.is_active })
            .eq("id", z.id);
          if (error) {
            alert("Erro ao atualizar bairro: " + error.message);
            return;
          }
          await loadDeliveryZones();
          return;
        }

        const del = e.target.closest("[data-del-zone]");
        if (del) {
          if (!confirm(`Remover o bairro "${z.neighborhood}"?`)) return;
          const { error } = await sb.from("delivery_zones").delete().eq("id", z.id);
          if (error) {
            alert("Erro ao remover bairro: " + error.message);
            return;
          }
          await loadDeliveryZones();
        }
      };

      wrap.appendChild(item);
    });
  }

  async function handleSaveZone(e) {
    e.preventDefault();
    const btn = $("saveZoneBtn");
    btn.disabled = true;
    showMsg($("zoneMsg"), "", "");

    try {
      const neighborhood = $("zNeighborhood").value.trim();
      const city = $("zCity").value.trim() || "Parnaíba - PI";
      const fee = Math.max(0, Number($("zFee").value || 0));
      const estimatedTime = $("zTime").value.trim();

      if (neighborhood.length < 2) {
        throw new Error("Informe o nome do bairro.");
      }

      const { error } = await sb.from("delivery_zones").insert({
        neighborhood,
        city,
        fee,
        estimated_time: estimatedTime,
        is_active: true
      });

      if (error) throw error;

      $("zNeighborhood").value = "";
      $("zFee").value = "";
      $("zTime").value = "";
      showMsg($("zoneMsg"), `✓ Bairro "${neighborhood}" adicionado com sucesso!`, "ok");
      await loadDeliveryZones();
    } catch (err) {
      showMsg($("zoneMsg"), "Erro ao adicionar bairro: " + (err.message || err), "err");
    } finally {
      btn.disabled = false;
    }
  }

  /* ------------------------------------------------------------------------
     9. Eventos & Inicialização
     ------------------------------------------------------------------------ */
  function switchTab(tab) {
    $("tabProd").classList.toggle("on", tab === "prod");
    $("tabOrders").classList.toggle("on", tab === "orders");
    $("tabRec").classList.toggle("on", tab === "rec");
    $("tabOps").classList.toggle("on", tab === "ops");

    $("secProd").classList.toggle("hidden", tab !== "prod");
    $("secOrders").classList.toggle("hidden", tab !== "orders");
    $("secRec").classList.toggle("hidden", tab !== "rec");
    $("secOps").classList.toggle("hidden", tab !== "ops");

    $("newProdBtn").classList.toggle("hidden", tab !== "prod");
    $("newRecBtn").classList.toggle("hidden", tab !== "rec");

    if (tab === "orders") loadOrders();
    if (tab === "rec") loadReceivables();
    if (tab === "ops" && !opsLoaded) loadOpsData();
  }

  function bindEvents() {
    $("loginForm").onsubmit = handleLogin;
    $("logoutBtn").onclick = handleLogout;

    $("newProdBtn").onclick = () => openProdModal(null);
    $("cancelModal").onclick = () => {
      pendingOptimizedImage = null;
      revokePreviewUrl();
      $("prodModal").classList.remove("show");
    };
    $("prodForm").onsubmit = handleSaveProduct;

    $("fStockQty").oninput = () => {
      const q = Math.max(0, Math.trunc(Number($("fStockQty").value || 0)));
      $("fStock").checked = q > 0;
    };
    $("fStock").onchange = () => {
      const q = Math.max(0, Math.trunc(Number($("fStockQty").value || 0)));
      if (!$("fStock").checked) {
        $("fStockQty").value = 0;
      } else if (q === 0) {
        $("fStockQty").value = 1;
      }
    };

    $("newRecBtn").onclick = () => openRecModal(null);
    $("cancelRecModal").onclick = () => $("recModal").classList.remove("show");
    $("recForm").onsubmit = handleSaveReceivable;

    $("cancelPayModal").onclick = () => $("payModal").classList.remove("show");
    $("payForm").onsubmit = handleSavePayment;

    $("fFile").onchange = handleFileInputChange;
    $("fImgUrl").oninput = () => {
      if (!pendingOptimizedImage) {
        $("fImgPrev").src = $("fImgUrl").value.trim();
      }
    };

    $("cCode").oninput = () => {
      $("cCode").value = $("cCode").value.toUpperCase();
    };
    $("pixForm").onsubmit = handleSavePix;
    $("couponForm").onsubmit = handleSaveCoupon;
    $("zoneForm").onsubmit = handleSaveZone;

    $("tabProd").onclick = () => switchTab("prod");
    $("tabOrders").onclick = () => switchTab("orders");
    $("tabRec").onclick = () => switchTab("rec");
    $("tabOps").onclick = () => switchTab("ops");

    $("aSearch").oninput = renderProducts;
    $("aCat").onchange = renderProducts;
    $("oFilter").onchange = renderOrders;
    $("refreshOrdersBtn").onclick = loadOrders;

    $("rSearch").oninput = renderReceivables;
    $("rFilter").onchange = renderReceivables;
    $("refreshRecBtn").onclick = loadReceivables;
  }

  populateCategorySelects();
  bindEvents();
  checkAdminSession();
})();
