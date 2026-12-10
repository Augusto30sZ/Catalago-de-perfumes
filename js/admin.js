/* ==========================================================================
   SZ Perfumes & Presentes — Lógica do Painel Administrativo
   ========================================================================== */

(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  function showMsg(el, text, type) {
    if (!el) return;
    el.textContent = text;
    el.className = "msg " + type;
  }

  const cfg = window.SZ_CONFIG;
  if (!window.supabase || !cfg) {
    showMsg(
      $("loginMsg"),
      "Não foi possível iniciar a conexão com o banco (Supabase CDN bloqueado ou js/config.js ausente). Desative bloqueadores de anúncio ou verifique sua internet.",
      "err"
    );
    return;
  }

  const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY);

  let products = [];
  let orders = [];
  let receivables = [];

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
    await Promise.all([loadProducts(), loadOrders(), loadReceivables()]);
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
     7. Gestão de Contas a Receber & Abatimentos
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
          ${rem > 0 ? '<button type="button" class="btn sm gold" data-pay="1">+ Abater valor</button>' : ""}
          <button type="button" class="btn sm" data-edit-rec="1">Editar</button>
          <button type="button" class="btn sm danger" data-del-rec="1">Excluir</button>
        </div>
      `;

      card.onclick = async (e) => {
        const btn = e.target.closest("[data-del-pay], [data-pay], [data-edit-rec], [data-del-rec]");
        if (!btn) return;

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
        customer_phone: $("rPhone").value.trim() || null,
        description: $("rDesc").value.trim(),
        total_amount: total,
        due_date: $("rDue").value || null,
        notes: $("rNotes").value.trim() || null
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
        note: $("pNote").value.trim() || null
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
     8. Eventos & Inicialização
     ------------------------------------------------------------------------ */
  function switchTab(tab) {
    $("tabProd").classList.toggle("on", tab === "prod");
    $("tabOrders").classList.toggle("on", tab === "orders");
    $("tabRec").classList.toggle("on", tab === "rec");

    $("secProd").classList.toggle("hidden", tab !== "prod");
    $("secOrders").classList.toggle("hidden", tab !== "orders");
    $("secRec").classList.toggle("hidden", tab !== "rec");

    $("newProdBtn").classList.toggle("hidden", tab !== "prod");
    $("newRecBtn").classList.toggle("hidden", tab !== "rec");

    if (tab === "orders") loadOrders();
    if (tab === "rec") loadReceivables();
  }

  function bindEvents() {
    $("loginForm").onsubmit = handleLogin;
    $("logoutBtn").onclick = handleLogout;

    $("newProdBtn").onclick = () => openProdModal(null);
    $("cancelModal").onclick = () => $("prodModal").classList.remove("show");
    $("prodForm").onsubmit = handleSaveProduct;

    $("newRecBtn").onclick = () => openRecModal(null);
    $("cancelRecModal").onclick = () => $("recModal").classList.remove("show");
    $("recForm").onsubmit = handleSaveReceivable;

    $("cancelPayModal").onclick = () => $("payModal").classList.remove("show");
    $("payForm").onsubmit = handleSavePayment;

    $("fFile").onchange = () => {
      const file = $("fFile").files[0];
      if (file) $("fImgPrev").src = URL.createObjectURL(file);
    };
    $("fImgUrl").oninput = () => {
      $("fImgPrev").src = $("fImgUrl").value.trim();
    };

    $("tabProd").onclick = () => switchTab("prod");
    $("tabOrders").onclick = () => switchTab("orders");
    $("tabRec").onclick = () => switchTab("rec");

    $("aSearch").oninput = renderProducts;
    $("aCat").onchange = renderProducts;
    $("oFilter").onchange = renderOrders;
    $("refreshOrdersBtn").onclick = loadOrders;

    $("rSearch").oninput = renderReceivables;
    $("rFilter").onchange = renderReceivables;
    $("refreshRecBtn").onclick = loadReceivables;
  }

  bindEvents();
  checkAdminSession();
})();
