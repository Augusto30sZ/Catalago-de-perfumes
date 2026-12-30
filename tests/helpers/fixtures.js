const { expect } = require("@playwright/test");

const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
  "access-control-allow-headers": "*",
  "access-control-expose-headers": "content-range, x-supabase-api-version"
};

const ADMIN_CREDENTIALS = {
  email: "lojista@szperfumes.com.br",
  password: "SenhaForte!2025",
  userId: "11111111-1111-1111-1111-111111111111"
};

const MOCK_CEP_64000040 = {
  cep: "64000040",
  state: "PI",
  city: "Teresina",
  neighborhood: "Centro",
  street: "Rua Álvaro Mendes"
};

const MOCK_DELIVERY_ZONES = [
  {
    id: 1,
    neighborhood: "Centro",
    city: "Parnaíba - PI",
    fee: 8,
    estimated_time: "30–50 min",
    sort_order: 1,
    is_active: true
  },
  {
    id: 2,
    neighborhood: "Reis Veloso",
    city: "Parnaíba - PI",
    fee: 0,
    estimated_time: "40 min",
    sort_order: 2,
    is_active: true
  }
];

const MOCK_STORE_PRODUCTS = [
  {
    id: 1,
    name: "Natura Humor da Minha Vida",
    price: 99.9,
    old_price: 139.9,
    brand: "Natura",
    category: "Perfumes",
    gender: "Feminino",
    volume: "75ml · Colônia",
    family: "Floral Frutal Gourmand",
    notes: "Maçã do amor caramelizada, bergamota, pimenta rosa, rosa, âmbar e baunilha",
    image_url: "img/natura-humor-da-minha-vida.jpg",
    is_promo: true,
    in_stock: true,
    is_active: true,
    sort_order: 1
  },
  {
    id: 2,
    name: "Asad Bourbon",
    price: 349.9,
    old_price: null,
    brand: "Lattafa",
    category: "Árabes",
    gender: "Masculino",
    volume: "100ml · EDP",
    family: "Oriental Especiado Gourmand",
    notes: "Ameixa Mirabelle, pimenta rosa, lavanda, cacau, noz-moscada e baunilha Bourbon",
    image_url: "img/asad-bourbon.jpg",
    is_promo: false,
    in_stock: true,
    is_active: true,
    sort_order: 2
  },
  {
    id: 3,
    name: "087 - Olympéa (80ml)",
    price: 215,
    old_price: null,
    brand: "Dream Brand",
    category: "Perfumes",
    gender: "Feminino",
    volume: "80ml · Parfum",
    family: "Oriental Floral Salgado",
    notes: "Dream Brand Collection Nº G-087 (Only Love) · Inspiração Olympéa Paco Rabanne (tangerina verde, jasmim aquático, flor de gengibre, baunilha salgada, sândalo e caxemira)",
    image_url: "img/dream-olympea-087.jpg",
    is_promo: false,
    in_stock: true,
    is_active: true,
    sort_order: 3
  },
  {
    id: 4,
    name: "Hidratante Perfumado Angel",
    price: 110,
    old_price: null,
    brand: "Isabelle La Belle",
    category: "Hidratantes",
    gender: "Feminino",
    volume: "200ml · Loção Perfumada",
    family: "Oriental Gourmand",
    notes: "Isabelle La Belle Parfum en Lait · Inspiração Angel Mugler (algodão-doce, frutas vermelhas, mel, caramelo, baunilha, chocolate e patchouli)",
    image_url: "img/hidratante-angel.jpg",
    is_promo: false,
    in_stock: true,
    is_active: true,
    sort_order: 4
  },
  {
    id: 5,
    name: "Body Splash Good Girl",
    price: 35,
    old_price: null,
    brand: "Brand & Arabic",
    category: "Body Splash",
    gender: "Feminino",
    volume: "200ml · Body Splash",
    family: "Floral Oriental Adocicado",
    notes: "Body Brand Collection · Inspiração Good Girl (amêndoa, café, jasmim, cacau, fava tonka e baunilha)",
    image_url: "img/bs-good-girl.jpg",
    is_promo: false,
    in_stock: true,
    is_active: true,
    sort_order: 5
  },
  {
    id: 6,
    name: "Body Splash Fakhar Rose",
    price: 35,
    old_price: null,
    brand: "Brand & Arabic",
    category: "Body Splash",
    gender: "Feminino",
    volume: "200ml · Body Splash",
    family: "Floral Oriental Árabe",
    notes: "Body Arabic Collection · Inspiração Fakhar Rose Lattafa",
    image_url: "img/bs-fakhar-rose.jpg",
    is_promo: false,
    in_stock: true,
    is_active: true,
    sort_order: 6
  },
  {
    id: 7,
    name: "Body Splash Sabah Al Ward",
    price: 35,
    old_price: null,
    brand: "Brand & Arabic",
    category: "Body Splash",
    gender: "Feminino",
    volume: "200ml · Body Splash",
    family: "Floral Ambarado Árabe",
    notes: "Body Arabic Collection · Inspiração Sabah Al Ward",
    image_url: "img/bs-sabah-al-ward.jpg",
    is_promo: false,
    in_stock: true,
    is_active: true,
    sort_order: 7
  },
  {
    id: 8,
    name: "Body Splash Cuide-se Bem Nuvem",
    price: 90,
    old_price: null,
    brand: "O Boticário",
    category: "Body Splash",
    gender: "Feminino",
    volume: "200ml · Body Splash",
    family: "Floral Branco Confortável",
    notes: "Fragrância leve e aconchegante O Boticário",
    image_url: "img/egeo-dolce.jpg",
    is_promo: false,
    in_stock: true,
    is_active: true,
    sort_order: 8
  },
  {
    id: 9,
    name: "Body Splash Scandal (Tradicional)",
    price: 105,
    old_price: null,
    brand: "Brand Collection",
    category: "Body Splash",
    gender: "Feminino",
    volume: "250ml · Body Splash",
    family: "Chypre Floral Mel",
    notes: "Brand Collection Body Splash Nº 136 · Inspiração Scandal Jean Paul Gaultier",
    image_url: "img/body-scandal-tradicional.jpg",
    is_promo: false,
    in_stock: true,
    is_active: true,
    sort_order: 9
  },
  {
    id: 10,
    name: "Body Splash Fakhar Rose (300ml)",
    price: 120,
    old_price: null,
    brand: "Isabelle La Belle",
    category: "Body Splash",
    gender: "Feminino",
    volume: "300ml · Body Splash",
    family: "Floral Oriental Árabe",
    notes: "Isabelle La Belle Perfumed Body Splash · Inspiração Fakhar Rose",
    image_url: "img/body-isabelle-fakhar-rose.jpg",
    is_promo: false,
    in_stock: true,
    is_active: true,
    sort_order: 10
  }
];

function fulfillCorsJson(route, data, status = 200) {
  const accept = route.request().headers()["accept"] || "";
  const wantsObject = accept.includes("application/vnd.pgrst.object+json");
  const payload = wantsObject && Array.isArray(data) ? (data[0] ?? null) : data;

  return route.fulfill({
    status,
    headers: {
      ...CORS_HEADERS,
      "content-type": wantsObject
        ? "application/vnd.pgrst.object+json; charset=utf-8"
        : "application/json; charset=utf-8"
    },
    body: JSON.stringify(payload)
  });
}

function fulfillPreflight(route) {
  return route.fulfill({
    status: 204,
    headers: CORS_HEADERS,
    body: ""
  });
}

function createMockJwt(payload) {
  const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode(payload)}.mock_sig_sz`;
}

function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractEqParam(url, col) {
  const raw = url.searchParams.get(col) || "";
  return raw.startsWith("eq.") ? raw.slice(3) : null;
}

async function installWindowOpenSpy(page) {
  await page.addInitScript(() => {
    window.__lastOpenedUrl = null;
    window.open = (url) => {
      window.__lastOpenedUrl = url;
      return null;
    };
  });
}

async function setupStoreMocks(page, products = MOCK_STORE_PRODUCTS, options = {}) {
  const capturedOrders = [];
  const deliveryZones = options.deliveryZones || [];

  await installWindowOpenSpy(page);

  /* Bloqueio preventivo total contra vazamento ao projeto real no Supabase */
  await page.route("**/*supabase.co/**", (route) => {
    if (route.request().method() === "OPTIONS") return fulfillPreflight(route);
    return fulfillCorsJson(route, { message: "Blocked unmocked Supabase endpoint" }, 403);
  });

  await page.route("**/auth/v1/**", (route) => {
    if (route.request().method() === "OPTIONS") return fulfillPreflight(route);
    return fulfillCorsJson(route, {}, 200);
  });

  await page.route("**/rest/v1/**", (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return fulfillPreflight(route);

    const url = new URL(req.url());
    if (url.pathname.endsWith("/rest/v1/products") && req.method() === "GET") {
      return fulfillCorsJson(route, products, 200);
    }

    if (url.pathname.endsWith("/rest/v1/delivery_zones") && req.method() === "GET") {
      return fulfillCorsJson(route, deliveryZones, 200);
    }

    if (url.pathname.endsWith("/rest/v1/rpc/validate_coupon") && req.method() === "POST") {
      const body = JSON.parse(req.postData() || "{}");
      const code = String(body.p_code || "").trim().toUpperCase();
      const base = Number(body.p_subtotal || 0);

      if (code === "BEMVINDO10") {
        if (base < 50) {
          return fulfillCorsJson(route, {
            valid: false,
            code: "BEMVINDO10",
            min_order_total: 50,
            discount_amount: 0,
            message: "Pedido mínimo para este cupom: R$ 50,00"
          }, 200);
        }
        const disc = Math.round(base * 0.1 * 100) / 100;
        return fulfillCorsJson(route, {
          valid: true,
          code: "BEMVINDO10",
          discount_type: "percent",
          discount_value: 10,
          min_order_total: 50,
          discount_amount: disc,
          message: "Cupom aplicado com sucesso!"
        }, 200);
      }

      return fulfillCorsJson(route, {
        valid: false,
        code,
        discount_amount: 0,
        message: "Cupom inválido ou indisponível."
      }, 200);
    }

    if (url.pathname.endsWith("/rest/v1/orders") && req.method() === "POST") {
      const payload = JSON.parse(req.postData() || "{}");
      capturedOrders.push(payload);
      return route.fulfill({
        status: 201,
        headers: CORS_HEADERS,
        body: ""
      });
    }

    return fulfillCorsJson(route, [], 200);
  });

  await page.route("https://brasilapi.com.br/api/cep/**", (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return fulfillPreflight(route);

    if (req.url().endsWith("/64000040")) {
      return fulfillCorsJson(route, MOCK_CEP_64000040, 200);
    }
    return fulfillCorsJson(route, { message: "CEP não encontrado" }, 404);
  });

  return { capturedOrders, products };
}

async function gotoStore(page, expectedCount = MOCK_STORE_PRODUCTS.length) {
  await Promise.all([
    page.waitForResponse(
      (res) => res.url().includes("/rest/v1/products") && res.request().method() === "GET"
    ),
    page.goto("/")
  ]);
  await expect(page.locator("#resCount")).toContainText(`${expectedCount} itens exibidos`);
}

function productCardByName(page, exactName) {
  return page.locator(".card").filter({
    has: page.locator(".nm", {
      hasText: new RegExp(`^${escapeRegExp(exactName)}$`)
    })
  });
}

async function addProductUnits(page, exactName, units = 1) {
  const card = productCardByName(page, exactName).first();
  await card.locator("[data-add]").click();
  for (let i = 1; i < units; i++) {
    await card.locator('[data-qty="+"]').click();
  }
}

async function setupAdminMocks(page) {
  const capturedPayments = [];
  const capturedStorageUploads = [];
  const capturedProducts = [];

  await installWindowOpenSpy(page);

  const adminProducts = [
    { ...MOCK_STORE_PRODUCTS[0], stock_qty: 2 },
    { ...MOCK_STORE_PRODUCTS[1], stock_qty: 1 },
    {
      ...MOCK_STORE_PRODUCTS[4],
      id: 5,
      in_stock: false,
      stock_qty: 0,
      is_active: true
    }
  ];
  /* Nota: adminProducts mantém 3 produtos (2 em estoque, 1 esgotado) p/ preservar
     100% as métricas "2 / 3" e "Esgotados: 1" nos testes de dashboard existentes,
     permitindo testar também ajuste de estoque e baixa de pedidos! */

  const adminOrders = [
    {
      id: 501,
      customer_name: "Fernanda Lima",
      customer_phone: "(86) 99988-7766",
      delivery_mode: "Entrega",
      address: "Rua Álvaro Mendes, Centro — Teresina/PI (CEP 64000-040)",
      delivery_neighborhood: "Centro",
      delivery_fee: 0,
      payment_method: "Pix",
      is_gift: true,
      notes: "Enviar sacola presenteável",
      coupon_code: "",
      coupon_discount: 0,
      discount: 0,
      total: 100,
      status: "novo",
      stock_deducted: false,
      created_at: "2025-05-01T14:30:00.000Z",
      items: [
        { id: 1, name: "Natura Humor da Minha Vida", brand: "Natura", qty: 1, unit_price: 99.9, subtotal: 99.9 }
      ]
    },
    {
      id: 500,
      customer_name: "Lucas Rocha",
      customer_phone: "",
      delivery_mode: "Retirada / Combinar",
      address: "",
      delivery_neighborhood: "",
      delivery_fee: 0,
      payment_method: "Cartão",
      is_gift: false,
      notes: "",
      coupon_code: "",
      coupon_discount: 0,
      discount: 0,
      total: 215,
      status: "entregue",
      stock_deducted: true,
      created_at: "2025-04-28T10:15:00.000Z",
      items: [
        { id: 3, name: "087 - Olympéa (80ml)", brand: "Dream Brand", qty: 1, unit_price: 215, subtotal: 215 }
      ]
    }
  ];

  const adminReceivables = [
    {
      id: 102,
      order_id: null,
      customer_name: "Carlos Eduardo",
      customer_phone: "(86) 98877-6655",
      description: "Club de Nuit Élite",
      total_amount: 400,
      paid_amount: 150,
      status: "pendente",
      due_date: "2099-12-15",
      notes: "Parcela combinada",
      created_at: "2025-02-10T15:00:00.000Z",
      receivable_payments: [
        { id: 701, amount: 150, note: "Sinal", paid_at: "2025-02-10T15:00:00.000Z" }
      ]
    },
    {
      id: 101,
      order_id: null,
      customer_name: "Ana Beatriz",
      customer_phone: "(86) 99911-2233",
      description: "Asad Bourbon 100ml",
      total_amount: 350,
      paid_amount: 100,
      status: "pendente",
      due_date: "2024-05-10",
      notes: "Combinou quitar via Pix",
      created_at: "2025-01-10T12:00:00.000Z",
      receivable_payments: [
        { id: 700, amount: 100, note: "Entrada inicial", paid_at: "2025-01-10T12:00:00.000Z" }
      ]
    }
  ];

  const adminStoreSettings = [
    {
      id: 1,
      pix_key: "",
      pix_beneficiary: "SZ Perfumes e Presentes"
    }
  ];

  const adminCoupons = [];
  const adminZones = [];

  await page.route("**/*supabase.co/**", (route) => {
    if (route.request().method() === "OPTIONS") return fulfillPreflight(route);
    return fulfillCorsJson(route, { message: "Blocked unmocked Supabase endpoint" }, 403);
  });

  await page.route("**/storage/v1/object/product-images/**", (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return fulfillPreflight(route);

    const url = new URL(req.url());
    const buf = req.postDataBuffer() || Buffer.alloc(0);
    const objectKey = url.pathname.split("/product-images/")[1] || "";

    capturedStorageUploads.push({
      key: objectKey,
      contentType: req.headers()["content-type"] || "",
      byteLength: buf.length,
      rawBodyLatin1: buf.toString("latin1")
    });

    return fulfillCorsJson(route, { Key: `product-images/${objectKey}` }, 200);
  });

  await page.route("**/auth/v1/**", (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return fulfillPreflight(route);

    const url = new URL(req.url());
    if (url.pathname.endsWith("/auth/v1/token") && req.method() === "POST") {
      const body = JSON.parse(req.postData() || "{}");
      if (
        body.email === ADMIN_CREDENTIALS.email &&
        body.password === ADMIN_CREDENTIALS.password
      ) {
        const now = Math.floor(Date.now() / 1000);
        const user = {
          id: ADMIN_CREDENTIALS.userId,
          aud: "authenticated",
          role: "authenticated",
          email: ADMIN_CREDENTIALS.email,
          email_confirmed_at: "2025-01-01T00:00:00.000Z",
          app_metadata: { provider: "email", providers: ["email"] },
          user_metadata: {},
          created_at: "2025-01-01T00:00:00.000Z",
          updated_at: "2025-01-01T00:00:00.000Z"
        };
        const accessToken = createMockJwt({
          sub: user.id,
          email: user.email,
          role: "authenticated",
          aud: "authenticated",
          iat: now,
          exp: now + 3600
        });

        return fulfillCorsJson(route, {
          access_token: accessToken,
          token_type: "bearer",
          expires_in: 3600,
          expires_at: now + 3600,
          refresh_token: "mock-refresh-token-sz",
          user
        }, 200);
      }

      return fulfillCorsJson(route, {
        code: 400,
        error_code: "invalid_credentials",
        msg: "Invalid login credentials",
        message: "Invalid login credentials",
        error_description: "Invalid login credentials"
      }, 400);
    }

    if (url.pathname.endsWith("/auth/v1/logout")) {
      return route.fulfill({ status: 204, headers: CORS_HEADERS, body: "" });
    }

    if (url.pathname.endsWith("/auth/v1/user")) {
      return fulfillCorsJson(route, {
        id: ADMIN_CREDENTIALS.userId,
        email: ADMIN_CREDENTIALS.email,
        role: "authenticated"
      }, 200);
    }

    return fulfillCorsJson(route, {}, 200);
  });

  await page.route("**/rest/v1/**", (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return fulfillPreflight(route);

    const url = new URL(req.url());

    if (url.pathname.endsWith("/rest/v1/admins") && req.method() === "GET") {
      return fulfillCorsJson(route, [{ user_id: ADMIN_CREDENTIALS.userId }], 200);
    }

    if (url.pathname.endsWith("/rest/v1/products")) {
      if (req.method() === "GET") {
        return fulfillCorsJson(route, adminProducts, 200);
      }
      if (req.method() === "POST") {
        const raw = JSON.parse(req.postData() || "{}");
        const payload = Array.isArray(raw) ? raw[0] : raw;
        const created = { id: 200 + adminProducts.length, ...payload };
        adminProducts.push(created);
        capturedProducts.push(created);
        return fulfillCorsJson(route, [created], 201);
      }
      if (req.method() === "PATCH") {
        const id = Number(extractEqParam(url, "id"));
        const patch = JSON.parse(req.postData() || "{}");
        const prod = adminProducts.find((p) => p.id === id);
        if (prod) {
          Object.assign(prod, patch);
          if (patch.stock_qty != null) prod.in_stock = Number(patch.stock_qty) > 0;
        }
        return fulfillCorsJson(route, prod ? [prod] : [], 200);
      }
    }

    if (url.pathname.endsWith("/rest/v1/orders")) {
      if (req.method() === "GET") {
        return fulfillCorsJson(route, adminOrders, 200);
      }
      if (req.method() === "PATCH") {
        const id = Number(extractEqParam(url, "id"));
        const patch = JSON.parse(req.postData() || "{}");
        const order = adminOrders.find((o) => o.id === id);
        if (!order) return fulfillCorsJson(route, [], 200);

        /* Simula fielmente a trigger trg_orders_before_update_stock do Postgres */
        if (
          (patch.status === "confirmado" || patch.status === "entregue") &&
          !order.stock_deducted
        ) {
          for (const it of order.items || []) {
            const p = adminProducts.find((pr) => pr.id === Number(it.id));
            if (p && p.stock_qty < Number(it.qty)) {
              return fulfillCorsJson(
                route,
                { message: `Estoque insuficiente para "${p.name}" (necessário: ${it.qty}, disponível: ${p.stock_qty}).` },
                400
              );
            }
          }
          for (const it of order.items || []) {
            const p = adminProducts.find((pr) => pr.id === Number(it.id));
            if (p) {
              p.stock_qty -= Number(it.qty);
              p.in_stock = p.stock_qty > 0;
            }
          }
          order.stock_deducted = true;
        } else if (patch.status === "cancelado" && order.stock_deducted) {
          for (const it of order.items || []) {
            const p = adminProducts.find((pr) => pr.id === Number(it.id));
            if (p) {
              p.stock_qty += Number(it.qty);
              p.in_stock = p.stock_qty > 0;
            }
          }
          order.stock_deducted = false;
        }

        order.status = patch.status || order.status;
        return fulfillCorsJson(route, [order], 200);
      }
    }

    if (url.pathname.endsWith("/rest/v1/receivables")) {
      if (req.method() === "GET") {
        return fulfillCorsJson(route, adminReceivables, 200);
      }
      if (req.method() === "POST") {
        const raw = JSON.parse(req.postData() || "{}");
        const payload = Array.isArray(raw) ? raw[0] : raw;
        const created = {
          id: 300 + adminReceivables.length,
          order_id: payload.order_id ?? null,
          customer_name: payload.customer_name,
          customer_phone: payload.customer_phone || "",
          description: payload.description,
          total_amount: Number(payload.total_amount),
          paid_amount: 0,
          status: "pendente",
          due_date: payload.due_date || null,
          notes: payload.notes || "",
          created_at: new Date().toISOString(),
          receivable_payments: []
        };
        adminReceivables.unshift(created);
        return fulfillCorsJson(route, [created], 201);
      }
    }

    if (url.pathname.endsWith("/rest/v1/receivable_payments") && req.method() === "POST") {
      const raw = JSON.parse(req.postData() || "{}");
      const payload = Array.isArray(raw) ? raw[0] : raw;
      capturedPayments.push(payload);

      const target = adminReceivables.find((r) => r.id === Number(payload.receivable_id));
      const newPayment = {
        id: 800 + capturedPayments.length,
        receivable_id: Number(payload.receivable_id),
        amount: Number(payload.amount),
        note: payload.note ?? null,
        paid_at: new Date().toISOString()
      };

      if (target) {
        target.paid_amount = Math.round((Number(target.paid_amount) + newPayment.amount) * 100) / 100;
        target.receivable_payments.push(newPayment);
        if (target.paid_amount >= Number(target.total_amount)) {
          target.status = "quitado";
        }
      }

      return fulfillCorsJson(route, [newPayment], 201);
    }

    if (url.pathname.endsWith("/rest/v1/store_settings")) {
      if (req.method() === "GET") {
        return fulfillCorsJson(route, adminStoreSettings, 200);
      }
      if (req.method() === "POST" || req.method() === "PATCH") {
        const raw = JSON.parse(req.postData() || "{}");
        const payload = Array.isArray(raw) ? raw[0] : raw;
        Object.assign(adminStoreSettings[0], payload);
        return fulfillCorsJson(route, adminStoreSettings, 200);
      }
    }

    if (url.pathname.endsWith("/rest/v1/coupons")) {
      if (req.method() === "GET") {
        return fulfillCorsJson(route, adminCoupons, 200);
      }
      if (req.method() === "POST") {
        const raw = JSON.parse(req.postData() || "{}");
        const payload = Array.isArray(raw) ? raw[0] : raw;
        const created = { id: 10 + adminCoupons.length, uses_count: 0, ...payload };
        adminCoupons.unshift(created);
        return fulfillCorsJson(route, [created], 201);
      }
    }

    if (url.pathname.endsWith("/rest/v1/delivery_zones")) {
      if (req.method() === "GET") {
        return fulfillCorsJson(route, adminZones, 200);
      }
      if (req.method() === "POST") {
        const raw = JSON.parse(req.postData() || "{}");
        const payload = Array.isArray(raw) ? raw[0] : raw;
        const created = { id: 20 + adminZones.length, ...payload };
        adminZones.push(created);
        return fulfillCorsJson(route, [created], 201);
      }
    }

    return fulfillCorsJson(route, [], 200);
  });

  return {
    capturedPayments,
    capturedProducts,
    capturedStorageUploads,
    adminProducts,
    adminOrders,
    adminReceivables
  };
}

module.exports = {
  ADMIN_CREDENTIALS,
  MOCK_CEP_64000040,
  MOCK_DELIVERY_ZONES,
  MOCK_STORE_PRODUCTS,
  addProductUnits,
  gotoStore,
  installWindowOpenSpy,
  productCardByName,
  setupAdminMocks,
  setupStoreMocks
};
