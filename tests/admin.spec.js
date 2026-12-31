const { test, expect } = require("@playwright/test");
const { ADMIN_CREDENTIALS, setupAdminMocks } = require("./helpers/fixtures");

async function loginAsAdmin(page) {
  await page.locator("#lEmail").fill(ADMIN_CREDENTIALS.email);
  await page.locator("#lPass").fill(ADMIN_CREDENTIALS.password);
  await page.locator('#loginForm button[type="submit"]').click();
  await expect(page.locator("#appView")).toBeVisible();
  await expect(page.locator("#loginView")).toHaveClass(/hidden/);
}

test.describe("Painel Admin — Autenticação, Operação Automática e Contas a Receber", () => {
  test("test_should_keep_panel_hidden_when_unauthenticated_and_display_error_on_invalid_login", async ({ page }) => {
    await setupAdminMocks(page);
    await page.goto("/admin.html");

    await expect(page.locator("#loginView")).toBeVisible();
    await expect(page.locator("#appView")).toHaveClass(/hidden/);
    await expect(page.locator("#appView")).toBeHidden();

    await page.locator("#lEmail").fill("nao-autorizado@szperfumes.com.br");
    await page.locator("#lPass").fill("SenhaIncorreta123");
    await page.locator('#loginForm button[type="submit"]').click();

    await expect(page.locator("#loginMsg")).toBeVisible();
    await expect(page.locator("#loginMsg")).toHaveClass(/err/);
    await expect(page.locator("#loginMsg")).toContainText("E-mail ou senha inválidos");
    await expect(page.locator("#appView")).toHaveClass(/hidden/);
  });

  test("test_should_render_dashboard_stats_and_overdue_receivables_alert_after_login", async ({ page }) => {
    await setupAdminMocks(page);
    await page.goto("/admin.html");

    await loginAsAdmin(page);

    const statsRow = page.locator("#statsRow");
    await expect(statsRow).toContainText("Produtos Disponíveis");
    await expect(statsRow).toContainText("2 / 3");
    await expect(statsRow).toContainText("Esgotados");
    await expect(statsRow).toContainText("Pedidos Novos");
    await expect(statsRow).toContainText("R$ 315,00");

    const recStatCard = page.locator("#statRecCard");
    await expect(recStatCard).toContainText("Total a Receber");
    await expect(recStatCard).toContainText("R$ 500,00");
    await expect(recStatCard.locator(".stat-sub.alert")).toHaveText("⚠️ 1 em atraso");
  });

  test("test_should_highlight_overdue_receivable_first_and_settle_via_full_pay_shortcut", async ({ page }) => {
    const { capturedPayments } = await setupAdminMocks(page);
    await page.goto("/admin.html");

    await loginAsAdmin(page);

    await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("/rest/v1/receivables") && res.request().method() === "GET"
      ),
      page.locator("#tabRec").click()
    ]);
    await expect(page.locator("#secRec")).toBeVisible();

    const recCards = page.locator("#recList .r-card");
    await expect(recCards).toHaveCount(2);

    const firstCard = recCards.first();
    await expect(firstCard).toHaveClass(/overdue/);
    await expect(firstCard.locator(".r-name")).toHaveText("Ana Beatriz");
    await expect(firstCard.locator(".r-badge.overdue")).toContainText("⚠️ Vencido em 10/05/2024");

    const secondCard = recCards.nth(1);
    await expect(secondCard.locator(".r-name")).toHaveText("Carlos Eduardo");
    await expect(secondCard).not.toHaveClass(/overdue/);

    await firstCard.locator("[data-pay]").click();
    await expect(page.locator("#payModal")).toBeVisible();
    await expect(page.locator("#paySummary")).toContainText("Ana Beatriz");
    await expect(page.locator("#paySummary")).toContainText("Falta pagar: R$ 250,00");

    await page.locator("#fillFullPayBtn").click();
    await expect(page.locator("#pAmount")).toHaveValue("250.00");

    await page.locator("#pNote").fill("Quitado integralmente no Pix");

    await Promise.all([
      page.waitForRequest(
        (req) => req.url().includes("/rest/v1/receivable_payments") && req.method() === "POST"
      ),
      page.waitForResponse(
        (res) => res.url().includes("/rest/v1/receivables") && res.request().method() === "GET"
      ),
      page.locator("#savePayBtn").click()
    ]);

    expect(capturedPayments).toEqual([
      {
        receivable_id: 101,
        amount: 250,
        note: "Quitado integralmente no Pix"
      }
    ]);

    await expect(page.locator("#payModal")).toBeHidden();
    await expect(page.locator("#statRecCard")).toContainText("R$ 250,00");
    await expect(page.locator("#statRecCard")).toContainText("1 cliente(s) em aberto");
  });

  test("test_should_deduct_stock_when_confirming_order_and_bridge_order_to_receivables_in_one_click", async ({ page }) => {
    const { adminProducts } = await setupAdminMocks(page);
    await page.goto("/admin.html");
    await loginAsAdmin(page);

    /* Produto 1 começa com 2 un. em estoque */
    await expect(page.locator("#prodList .p-row").first().locator("[data-stk-num]")).toHaveText("2 un.");

    await page.locator("#tabOrders").click();
    await expect(page.locator("#secOrders")).toBeVisible();

    const order501 = page.locator("#orderList .o-card").filter({ hasText: "Pedido #501" });
    await expect(order501).not.toContainText("Estoque baixado");

    /* Confirma o pedido -> baixa automática de 1 unidade no estoque */
    await Promise.all([
      page.waitForRequest((req) => req.url().includes("/rest/v1/orders") && req.method() === "PATCH"),
      order501.locator(".st-sel").selectOption("confirmado")
    ]);

    await expect(order501).toContainText("Estoque baixado");
    expect(adminProducts[0].stock_qty).toBe(1);

    /* Ponte 1-clique Pedidos -> A Receber com entrada de R$ 40,00 */
    await order501.locator("[data-gen-rec]").click();
    await expect(page.locator("#recModal")).toBeVisible();
    await expect(page.locator("#rName")).toHaveValue("Fernanda Lima");
    await expect(page.locator("#rPhone")).toHaveValue("(86) 99988-7766");
    await expect(page.locator("#rDesc")).toHaveValue("Pedido #501: 1x Natura Humor da Minha Vida");
    await expect(page.locator("#rTotal")).toHaveValue("100.00");

    await page.locator("#rEntry").fill("40");
    await page.locator("#saveRecBtn").click();
    await expect(page.locator("#recModal")).toBeHidden();

    /* O pedido agora exibe vínculo direto com o saldo restante (R$ 60,00) */
    await expect(order501.locator("[data-view-rec]")).toContainText("Ver em A Receber (R$ 60,00)");
  });

  test("test_should_configure_pix_coupon_and_zone_in_ops_tab_and_bill_customer_via_whatsapp", async ({ page }) => {
    await setupAdminMocks(page);
    await page.goto("/admin.html");
    await loginAsAdmin(page);

    /* 1. Configura Chave Pix, Cupom e Bairro na aba Operação & Regras */
    await page.locator("#tabOps").click();
    await expect(page.locator("#secOps")).toBeVisible();

    await page.locator("#sPixKey").fill("pix@szperfumes.com.br");
    await page.locator("#sPixBeneficiary").fill("SZ Perfumes e Presentes");
    await page.locator("#savePixBtn").click();
    await expect(page.locator("#pixMsg")).toContainText("Chave Pix salva com sucesso");

    await page.locator("#cCode").fill("vip15");
    await expect(page.locator("#cCode")).toHaveValue("VIP15");
    await page.locator("#cValue").fill("15");
    await page.locator("#cMinTotal").fill("100");
    await page.locator("#saveCouponBtn").click();
    await expect(page.locator("#couponList")).toContainText("VIP15");
    await expect(page.locator("#couponList")).toContainText("15% OFF");

    await page.locator("#zNeighborhood").fill("Centro");
    await page.locator("#zFee").fill("8");
    await page.locator("#zTime").fill("30–50 min");
    await page.locator("#saveZoneBtn").click();
    await expect(page.locator("#zoneList")).toContainText("Centro");
    await expect(page.locator("#zoneList")).toContainText("R$ 8,00");

    /* 2. Dispara cobrança em 1 clique no WhatsApp já com a Chave Pix configurada */
    await page.locator("#tabRec").click();
    const firstRec = page.locator("#recList .r-card").first();
    await firstRec.locator("[data-wa-rec]").click();

    const openedUrl = await page.evaluate(() => window.__lastOpenedUrl);
    expect(openedUrl).toBeTruthy();
    expect(openedUrl.startsWith("https://wa.me/5586999112233?text=")).toBe(true);

    const decoded = new URL(openedUrl).searchParams.get("text") || "";
    expect(decoded).toContain("Olá, *Ana*!");
    expect(decoded).toContain("Asad Bourbon 100ml");
    expect(decoded).toContain("*Saldo restante:* *R$ 250,00*");
    expect(decoded).toContain("10/05/2024");
    expect(decoded).toContain("*Chave Pix:* pix@szperfumes.com.br (SZ Perfumes e Presentes)");
  });

  test("test_should_compress_uploaded_photo_to_600x600_webp_before_uploading_to_supabase_storage", async ({ page }) => {
    const { capturedStorageUploads } = await setupAdminMocks(page);
    await page.goto("/admin.html");
    await loginAsAdmin(page);

    /* Gera uma imagem PNG grande (1200×900) em memória no navegador p/ testar a compressão */
    const largePngBase64 = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 1200;
      c.height = 900;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#d4b06a";
      ctx.fillRect(0, 0, 1200, 900);
      ctx.fillStyle = "#171513";
      ctx.fillRect(350, 150, 500, 600);
      return c.toDataURL("image/png").split(",")[1];
    });

    await page.locator("#newProdBtn").click();
    await expect(page.locator("#prodModal")).toBeVisible();

    await page.locator("#fName").fill("Lattafa Khamrah Qahwa");
    await page.locator("#fBrand").fill("Lattafa");
    await page.locator("#fPrice").fill("369.90");
    await page.locator("#fStockQty").fill("3");

    await page.locator("#fFile").setInputFiles({
      name: "foto-camera-grande.png",
      mimeType: "image/png",
      buffer: Buffer.from(largePngBase64, "base64")
    });

    await expect(page.locator("#fImgInfo")).toContainText("✓ Otimizada p/ WEBP 600×600");

    await Promise.all([
      page.waitForRequest((req) => req.url().includes("/storage/v1/object/product-images/")),
      page.locator("#saveProdBtn").click()
    ]);

    await expect(page.locator("#prodModal")).toBeHidden();
    expect(capturedStorageUploads).toHaveLength(1);
    expect(capturedStorageUploads[0].key).toMatch(/^lattafa-khamrah-qahwa-\d+\.webp$/);
    expect(capturedStorageUploads[0].rawBodyLatin1).toContain("image/webp");
    expect(capturedStorageUploads[0].rawBodyLatin1).toContain("RIFF");
    expect(capturedStorageUploads[0].rawBodyLatin1).toContain("WEBP");
  });

  test("test_should_populate_admin_category_selects_from_shared_sz_config_categories", async ({ page }) => {
    await setupAdminMocks(page);
    await page.goto("/admin.html");
    await loginAsAdmin(page);

    const sharedProdCategories = await page.evaluate(() =>
      (window.SZ_CONFIG.CATEGORIES || [])
        .filter((c) => c.isProductCategory)
        .map((c) => c.id)
    );
    expect(sharedProdCategories).toEqual([
      "Árabes",
      "Perfumes",
      "Miniaturas",
      "Body Splash",
      "Hidratantes"
    ]);

    const filterValues = await page.locator("#aCat option").evaluateAll((opts) =>
      opts.map((o) => o.value)
    );
    expect(filterValues).toEqual(["Todos", ...sharedProdCategories]);

    const expectedFormValues = await page.evaluate(() =>
      (window.SZ_CONFIG.CATEGORIES || [])
        .filter((c) => c.isProductCategory)
        .slice()
        .sort((a, b) => (a.formOrder || 99) - (b.formOrder || 99))
        .map((c) => c.id)
    );
    const formValues = await page.locator("#fCat option").evaluateAll((opts) =>
      opts.map((o) => o.value)
    );
    expect(formValues).toEqual(expectedFormValues);
  });
});
