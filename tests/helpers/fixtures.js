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

/* Shim UMD compatível com @supabase/supabase-js caso o runner esteja offline ou com CDN restrito */
const SUPABASE_UMD_FALLBACK = `
window.supabase = {
  createClient: function (supabaseUrl, supabaseKey) {
    var storageKey = "sb-tzlycnffjhjzfbrxpgrr-auth-token";
    function getStoredSession() {
      try { return JSON.parse(localStorage.getItem(storageKey) || "null"); }
      catch (e) { return null; }
    }
    function buildHeaders(extra) {
      var session = getStoredSession();
      return Object.assign({
        apikey: supabaseKey,
        Authorization: "Bearer " + (session && session.access_token ? session.access_token : supabaseKey)
      }, extra || {});
    }
    var auth = {
      getSession: async function () {
        return { data: { session: getStoredSession() }, error: null };
      },
      signInWithPassword: async function (creds) {
        var res = await fetch(supabaseUrl + "/auth/v1/token?grant_type=password", {
          method: "POST",
          headers: buildHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify(creds)
        });
        var body = await res.json().catch(function () { return {}; });
        if (!res.ok) {
          return {
            data: { user: null, session: null },
            error: { message: body.msg || body.error_description || body.message || "Invalid login credentials" }
          };
        }
        localStorage.setItem(storageKey, JSON.stringify(body));
        return { data: { user: body.user, session: body }, error: null };
      },
      signOut: async function () {
        await fetch(supabaseUrl + "/auth/v1/logout", { method: "POST", headers: buildHeaders() }).catch(function () {});
        localStorage.removeItem(storageKey);
        return { error: null };
      }
    };
    function from(table) {
      var state = { method: "GET", params: [], payload: null, singleMode: null };
      var builder = {
        select: function (cols) {
          state.params.push("select=" + encodeURIComponent(cols || "*"));
          return builder;
        },
        insert: function (values) {
          state.method = "POST";
          state.payload = values;
          return builder;
        },
        update: function (values) {
          state.method = "PATCH";
          state.payload = values;
          return builder;
        },
        delete: function () {
          state.method = "DELETE";
          return builder;
        },
        eq: function (col, val) {
          state.params.push(encodeURIComponent(col) + "=eq." + encodeURIComponent(val));
          return builder;
        },
        order: function (col, opts) {
          var dir = opts && opts.ascending === false ? "desc" : "asc";
          state.params.push("order=" + encodeURIComponent(col) + "." + dir);
          return builder;
        },
        limit: function (n) {
          state.params.push("limit=" + Number(n));
          return builder;
        },
        maybeSingle: function () {
          state.singleMode = "maybe";
          return builder;
        },
        single: function () {
          state.singleMode = "single";
          return builder;
        },
        then: function (resolve, reject) {
          var qs = state.params.length ? "?" + state.params.join("&") : "";
          var headers = buildHeaders({
            Accept: state.singleMode === "single" ? "application/vnd.pgrst.object+json" : "application/json"
          });
          var init = { method: state.method, headers: headers };
          if (state.payload !== null) {
            headers["Content-Type"] = "application/json";
            init.body = JSON.stringify(state.payload);
          }
          return fetch(supabaseUrl + "/rest/v1/" + table + qs, init)
            .then(async function (res) {
              var text = await res.text();
              var data = text ? JSON.parse(text) : null;
              if (!res.ok) {
                return { data: null, error: { message: (data && (data.message || data.msg)) || ("HTTP " + res.status) } };
              }
              if (state.singleMode === "maybe" && Array.isArray(data)) {
                data = data.length ? data[0] : null;
              } else if (state.singleMode === "single" && Array.isArray(data)) {
                data = data[0] || null;
              }
              return { data: data, error: null };
            })
            .then(resolve, reject);
        }
      };
      return builder;
    }
    return { auth: auth, from: from };
  }
};
`;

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

async function installWindowOpenSpy(page) {
  await page.addInitScript(() => {
    window.__lastOpenedUrl = null;
    window.open = (url) => {
      window.__lastOpenedUrl = url;
      return null;
    };
  });
}

async function setupStoreMocks(page, products = MOCK_STORE_PRODUCTS) {
  const capturedOrders = [];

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

  const adminProducts = [
    { ...MOCK_STORE_PRODUCTS[0] },
    { ...MOCK_STORE_PRODUCTS[1] },
    {
      id: 99,
      name: "Hawas Black",
      price: 299.9,
      old_price: null,
      brand: "Rasasi",
      category: "Árabes",
      gender: "Masculino",
      volume: "100ml · EDP",
      family: "Chypre Amadeirado Frutal",
      notes: "Abacaxi, bergamota, cedro e âmbar",
      image_url: "img/hawas-black.jpg",
      is_promo: false,
      in_stock: false,
      is_active: true,
      sort_order: 3
    }
  ];

  const adminOrders = [
    {
      id: 501,
      customer_name: "Fernanda Lima",
      delivery_mode: "Entrega",
      address: "Rua Álvaro Mendes, Centro — Teresina/PI (CEP 64000-040)",
      payment_method: "Pix",
      is_gift: true,
      notes: "Enviar sacola presenteável",
      discount: 5,
      total: 100,
      status: "novo",
      created_at: "2025-05-01T14:30:00.000Z",
      items: [
        { name: "Body Splash Good Girl", brand: "Brand & Arabic", qty: 3, unit_price: 35, subtotal: 105 }
      ]
    },
    {
      id: 500,
      customer_name: "Lucas Rocha",
      delivery_mode: "Retirada / Combinar",
      address: "",
      payment_method: "Cartão",
      is_gift: false,
      notes: "",
      discount: 0,
      total: 215,
      status: "entregue",
      created_at: "2025-04-28T10:15:00.000Z",
      items: [
        { name: "087 - Olympéa (80ml)", brand: "Dream Brand", qty: 1, unit_price: 215, subtotal: 215 }
      ]
    }
  ];

  /* Carlos tem created_at mais recente, mas Ana está vencida (due_date no passado),
     garantindo validação real da ordenação de atrasados no topo */
  const adminReceivables = [
    {
      id: 102,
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

  await page.route("**/npm/@supabase/**", (route) => {
    return route.fulfill({
      status: 200,
      contentType: "application/javascript; charset=utf-8",
      body: SUPABASE_UMD_FALLBACK
    });
  });

  await page.route("**/*supabase.co/**", (route) => {
    if (route.request().method() === "OPTIONS") return fulfillPreflight(route);
    return fulfillCorsJson(route, { message: "Blocked unmocked Supabase endpoint" }, 403);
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

    if (url.pathname.endsWith("/rest/v1/products") && req.method() === "GET") {
      return fulfillCorsJson(route, adminProducts, 200);
    }

    if (url.pathname.endsWith("/rest/v1/orders") && req.method() === "GET") {
      return fulfillCorsJson(route, adminOrders, 200);
    }

    if (url.pathname.endsWith("/rest/v1/receivables") && req.method() === "GET") {
      return fulfillCorsJson(route, adminReceivables, 200);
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

    return fulfillCorsJson(route, [], 200);
  });

  return { capturedPayments, adminReceivables };
}

module.exports = {
  ADMIN_CREDENTIALS,
  MOCK_CEP_64000040,
  MOCK_STORE_PRODUCTS,
  addProductUnits,
  gotoStore,
  installWindowOpenSpy,
  productCardByName,
  setupAdminMocks,
  setupStoreMocks
};
