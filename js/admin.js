/* ==========================================================================
   SZ Perfumes & Presentes — Lógica do Painel Administrativo
   ========================================================================== */

(function () {
  "use strict";

  const cfg = window.SZ_CONFIG;
  const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY);

  let products = [];
  let orders = [];

  /* ------------------------------------------------------------------------
     1. Utilitários
     ------------------------------------------------------------------------ */
  const $ = (id) => document.getElementById(id);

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

  function showMsg(el, text, type) {
    el.textContent = text;
    el.className = "msg " + type;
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
    await Promise.all([loadProducts(), loadOrders()]);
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

  function renderStats() {
    const ativos = products.filter((p) => p.is_active && p.in_stock).length;
    const esgotados = products.filter((p) => !p.in_stock).length;
    const novos = orders.filter((o) => o.status === "novo").length;
    const totalVendas = orders
      .filter((o) => o.status !== "cancelado")
      .reduce((acc, o) => acc + Number(o.total || 0), 0);

    $("statsRow").innerHTML = `
      <div class="stat"><small>Produtos Disponíveis</small><b>${ativos} / ${products.length}</b></div>
      <div class="stat"><small>Esgotados</small><b>${esgotados}</b></div>
      <div class="stat"><small>Pedidos Novos</small><b>${novos}</b></div>
      <div class="stat"><small>Total em Pedidos</small><b>${formatMoney(totalVendas)}</b></div>
    `;
  }

  /* ------------------------------------------------------------------------
     4. Gestão de Produtos (Listagem, Toggles Rápidos & Exclusão)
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
          <button class="pill-tog ${p.in_stock ? "ok" : "err"}" data-tog="in_stock">${p.in_stock ? "● Em estoque" : "✕ Esgotado"}</button>
          <button class="pill-tog ${p.is_promo ? "gold" : ""}" data-tog="is_promo">🔥 Oferta</button>
          <button class="pill-tog ${p.is_active ? "ok" : ""}" data-tog="is_active">${p.is_active ? "Visível" : "Oculto"}</button>
          <button class="btn sm" data-edit="1">Editar</button>
          <button class="btn sm danger" data-del="1">Excluir</button>
        </div>
      `;

      row.onclick = async (e) => {
        const field = e.target.getAttribute("data-tog");
        if (field) {
          const nextValue = !p[field];
          const { error } = await sb.from("products").update({ [field]: nextValue }).eq("id", p.id);
          if (error) {
            alert("Erro ao atualizar: " + error.message);
            return;
          }
          p[field] = nextValue;
          renderStats();
          renderProducts();
        } else if (e.target.getAttribute("data-edit")) {
          openProdModal(p);
        } else if (e.target.getAttribute("data-del")) {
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
     5. Gestão de Pedidos
     ------------------------------------------------------------------------ */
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

      const card = document.createElement("div");
      card.className = "o-card";
      card.innerHTML = `
        <div class="o-head">
          <div>
            <b>Pedido #${o.id}</b> · ${esc(o.customer_name || "Cliente sem nome")}
            <div class="o-date">${esc(dateStr)}</div>
          </div>
          <select class="st-sel" data-oid="${o.id}">
            <option value="novo" ${o.status === "novo" ? "selected" : ""}>🟡 Novo</option>
            <option value="confirmado" ${o.status === "confirmado" ? "selected" : ""}>🔵 Confirmado</option>
            <option value="entregue" ${o.status === "entregue" ? "selected" : ""}>🟢 Entregue</option>
            <option value="cancelado" ${o.status === "cancelado" ? "selected" : ""}>🔴 Cancelado</option>
          </select>
        </div>
        <div class="o-items">${itemsHtml}</div>
        <div class="o-meta">
          📦 ${esc(o.delivery_mode)}${o.address ? " (" + esc(o.address) + ")" : ""} · 💳 ${esc(o.payment_method)}
          ${o.is_gift ? " · <b>🎁 Para presente</b>" : ""}
          ${o.notes ? "<br>📝 " + esc(o.notes) : ""}
        </div>
        <div class="o-foot">
          <div>${o.discount > 0 ? `<span class="o-disc">Desconto combo: -${formatMoney(o.discount)}</span>` : ""}</div>
          <b class="o-total">${formatMoney(o.total)}</b>
        </div>
      `;

      card.querySelector(".st-sel").onchange = async (e) => {
        const nextStatus = e.target.value;
        const { error } = await sb.from("orders").update({ status: nextStatus }).eq("id", o.id);
        if (error) {
          alert("Erro ao mudar status: " + error.message);
          return;
        }
        o.status = nextStatus;
        renderStats();
      };

      wrap.appendChild(card);
    });
  }

  /* ------------------------------------------------------------------------
     6. Modal de Criação / Edição & Upload de Foto no Supabase Storage
     ------------------------------------------------------------------------ */
  function openProdModal(product) {
    $("formMsg").className = "msg";
    $("fFile").value = "";

    if (product) {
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
      $("fOrder").value = product.sort_order ?? 100;
      $("fImgUrl").value = product.image_url || "";
      $("fImgPrev").src = product.image_url || "";
      $("fStock").checked = Boolean(product.in_stock);
      $("fPromo").checked = Boolean(product.is_promo);
      $("fActive").checked = Boolean(product.is_active);
    } else {
      $("modalTitle").textContent = "Novo Produto";
      $("prodForm").reset();
      $("fId").value = "";
      $("fOrder").value = 100;
      $("fStock").checked = true;
      $("fActive").checked = true;
      $("fImgPrev").src = "";
    }

    $("prodModal").classList.add("show");
  }

  async function uploadImageIfNeeded(file, productName) {
    if (!file) return $("fImgUrl").value.trim();

    const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
    const slug = productName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-");
    const path = `${slug}-${Date.now()}.${ext}`;

    const { error: uploadError } = await sb.storage
      .from("product-images")
      .upload(path, file, { upsert: true, contentType: file.type });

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
        sort_order: Number($("fOrder").value || 100),
        image_url: imageUrl,
        in_stock: $("fStock").checked,
        is_promo: $("fPromo").checked,
        is_active: $("fActive").checked
      };

      const id = $("fId").value;
      const { error } = id
        ? await sb.from("products").update(payload).eq("id", Number(id))
        : await sb.from("products").insert(payload);

      if (error) throw error;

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
     7. Eventos & Inicialização
     ------------------------------------------------------------------------ */
  function switchTab(tab) {
    const isProd = tab === "prod";
    $("tabProd").classList.toggle("on", isProd);
    $("tabOrders").classList.toggle("on", !isProd);
    $("secProd").classList.toggle("hidden", !isProd);
    $("secOrders").classList.toggle("hidden", isProd);
    if (!isProd) loadOrders();
  }

  function bindEvents() {
    $("loginForm").onsubmit = handleLogin;
    $("logoutBtn").onclick = handleLogout;

    $("newProdBtn").onclick = () => openProdModal(null);
    $("cancelModal").onclick = () => $("prodModal").classList.remove("show");
    $("prodForm").onsubmit = handleSaveProduct;

    $("fFile").onchange = () => {
      const file = $("fFile").files[0];
      if (file) $("fImgPrev").src = URL.createObjectURL(file);
    };
    $("fImgUrl").oninput = () => {
      $("fImgPrev").src = $("fImgUrl").value.trim();
    };

    $("tabProd").onclick = () => switchTab("prod");
    $("tabOrders").onclick = () => switchTab("orders");

    $("aSearch").oninput = renderProducts;
    $("aCat").onchange = renderProducts;
    $("oFilter").onchange = renderOrders;
    $("refreshOrdersBtn").onclick = loadOrders;
  }

  bindEvents();
  checkAdminSession();
})();
