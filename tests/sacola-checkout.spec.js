const { test, expect } = require("@playwright/test");
const {
  MOCK_DELIVERY_ZONES,
  MOCK_STORE_PRODUCTS,
  addProductUnits,
  gotoStore,
  productCardByName,
  setupStoreMocks
} = require("./helpers/fixtures");

test.describe("Sacola, Regra do Combo, Cupom, Taxa por Bairro, CEP BrasilAPI e Checkout WhatsApp", () => {
  test("test_should_apply_combo_discount_for_three_brand_and_arabic_body_splashes", async ({ page }) => {
    await setupStoreMocks(page);
    await gotoStore(page);

    await addProductUnits(page, "Body Splash Good Girl", 3);

    await expect(page.locator("#comboProg")).toContainText("Combo ativo");
    await expect(page.locator("#barItems")).toContainText("3 itens na sacola · Combo aplicado!");
    await expect(page.locator("#barTotal")).toHaveText("R$ 100,00");

    await page.locator("#openDrawerBtn").click();
    await expect(page.locator("#drawerBg")).toBeVisible();
    await expect(page.locator("#discLine")).toBeVisible();
    await expect(page.locator("#discVal")).toContainText("R$ 5,00");
    await expect(page.locator("#drawerTotal")).toHaveText("R$ 100,00");
  });

  test.describe("Blindagem contra falso combo em outras linhas de Body Splash", () => {
    const nonComboCases = [
      {
        brand: "O Boticário",
        product: "Body Splash Cuide-se Bem Nuvem",
        expectedTotal: "R$ 270,00"
      },
      {
        brand: "Brand Collection",
        product: "Body Splash Scandal (Tradicional)",
        expectedTotal: "R$ 315,00"
      },
      {
        brand: "Isabelle La Belle",
        product: "Body Splash Fakhar Rose (300ml)",
        expectedTotal: "R$ 360,00"
      }
    ];

    for (const { brand, product, expectedTotal } of nonComboCases) {
      test(`test_should_not_apply_combo_discount_for_three_units_of_${brand}`, async ({ page }) => {
        await setupStoreMocks(page);
        await gotoStore(page);

        await addProductUnits(page, product, 3);

        await expect(page.locator("#comboProg")).not.toContainText("Combo ativo");
        await expect(page.locator("#barTotal")).toHaveText(expectedTotal);

        await page.locator("#openDrawerBtn").click();
        await expect(page.locator("#discLine")).toBeHidden();
        await expect(page.locator("#drawerTotal")).toHaveText(expectedTotal);
      });
    }
  });

  test("test_should_autofill_cep_via_brasilapi_toggle_delivery_record_order_and_open_whatsapp", async ({ page }) => {
    const { capturedOrders } = await setupStoreMocks(page);
    await gotoStore(page);

    await addProductUnits(page, "Body Splash Good Girl", 3);
    await page.locator("#openDrawerBtn").click();

    await page.locator("#cliName").fill("Mariana Costa");

    await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("brasilapi.com.br/api/cep/") && res.url().endsWith("/64000040")
      ),
      page.locator("#cliCep").fill("64000040")
    ]);

    await expect(page.locator("#cliCep")).toHaveValue("64000-040");
    await expect(page.locator("#cliAddr")).toHaveValue("Rua Álvaro Mendes, Centro — Teresina/PI");
    await expect(page.locator("#cliAddrNum")).toBeFocused();

    await page.locator("#cliAddrNum").fill("120, Ap 302");

    await page.locator('#segDelivery button[data-v="Retirada / Combinar"]').click();
    await expect(page.locator("#deliveryBox")).toBeHidden();

    await page.locator('#segDelivery button[data-v="Entrega"]').click();
    await expect(page.locator("#deliveryBox")).toBeVisible();

    await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("/rest/v1/orders") && res.request().method() === "POST"
      ),
      page.locator("#sendOrderBtn").click()
    ]);

    expect(capturedOrders).toHaveLength(1);
    expect(capturedOrders[0]).toEqual({
      customer_name: "Mariana Costa",
      customer_phone: "",
      delivery_mode: "Entrega",
      address: "Rua Álvaro Mendes, Centro — Teresina/PI, Nº/Comp: 120, Ap 302 (CEP 64000-040)",
      delivery_zone_id: null,
      delivery_neighborhood: "",
      delivery_fee: 0,
      payment_method: "Pix",
      is_gift: false,
      notes: "",
      coupon_code: "",
      coupon_discount: 0,
      items: [
        {
          id: 5,
          name: "Body Splash Good Girl",
          brand: "Brand & Arabic",
          qty: 3,
          unit_price: 35,
          subtotal: 105
        }
      ],
      discount: 5,
      total: 100,
      status: "novo"
    });

    const openedUrl = await page.evaluate(() => window.__lastOpenedUrl);
    expect(openedUrl).toBeTruthy();
    expect(openedUrl.startsWith("https://wa.me/5586921401507?text=")).toBe(true);

    const decodedText = new URL(openedUrl).searchParams.get("text") || "";
    expect(decodedText).toContain("3x *Body Splash Good Girl* (Brand & Arabic) — R$ 105,00");
    expect(decodedText).toContain("Promoção Combo Body Splash (3 por R$ 100):* -R$ 5,00");
    expect(decodedText).toContain("*Total:* R$ 100,00");
    expect(decodedText).toContain("👤 Cliente: Mariana Costa");
    expect(decodedText).toContain(
      "Rua Álvaro Mendes, Centro — Teresina/PI, Nº/Comp: 120, Ap 302 (CEP 64000-040)"
    );
  });

  test("test_should_cap_stock_qty_apply_coupon_autoselect_zone_from_cep_and_format_customer_phone", async ({ page }) => {
    const productsWithStock = MOCK_STORE_PRODUCTS.map((p) =>
      p.name === "Asad Bourbon" ? { ...p, stock_qty: 1 } : { ...p, stock_qty: 5 }
    );
    const { capturedOrders } = await setupStoreMocks(page, productsWithStock, {
      deliveryZones: MOCK_DELIVERY_ZONES
    });
    await gotoStore(page);

    /* 1. Teto de estoque unitário: Asad Bourbon tem stock_qty = 1 */
    const asadCard = productCardByName(page, "Asad Bourbon").first();
    await asadCard.locator("[data-add]").click();
    await asadCard.locator('[data-qty="+"]').click();
    await expect(asadCard.locator(".qty b")).toHaveText("1");
    await expect(page.locator("#szToast")).toContainText("Última unidade disponível em estoque");

    await page.locator("#openDrawerBtn").click();
    await expect(page.locator("#zoneWrap")).toBeVisible();

    /* 2. Nome e máscara automática de WhatsApp */
    await page.locator("#cliName").fill("Rafael Mendes");
    await page.locator("#cliPhone").fill("86999123456");
    await expect(page.locator("#cliPhone")).toHaveValue("(86) 99912-3456");

    /* 3. CEP BrasilAPI ("Centro") auto-seleciona a zona Centro (+R$ 8,00) */
    await Promise.all([
      page.waitForResponse((res) => res.url().endsWith("/64000040")),
      page.locator("#cliCep").fill("64000040")
    ]);
    await expect(page.locator("#cliZone")).toHaveValue("1");
    await expect(page.locator("#feeLine")).toBeVisible();
    await expect(page.locator("#feeVal")).toHaveText("+ R$ 8,00");
    await expect(page.locator("#drawerTotal")).toHaveText("R$ 357,90");

    /* 4. Cupom inválido exibe erro; cupom BEMVINDO10 aplica 10% (-R$ 34,99) */
    await page.locator("#cliCoupon").fill("invalido");
    await page.locator("#applyCouponBtn").click();
    await expect(page.locator("#couponStatus")).toContainText("Cupom inválido");

    await page.locator("#cliCoupon").fill("bemvindo10");
    await Promise.all([
      page.waitForResponse((res) => res.url().includes("/rest/v1/rpc/validate_coupon")),
      page.locator("#applyCouponBtn").click()
    ]);

    await expect(page.locator("#couponStatus")).toContainText("Cupom aplicado com sucesso");
    await expect(page.locator("#applyCouponBtn")).toHaveText("Remover");
    await expect(page.locator("#couponLine")).toBeVisible();
    await expect(page.locator("#couponVal")).toContainText("R$ 34,99");
    /* 349,90 - 34,99 + 8,00 = 322,91 */
    await expect(page.locator("#drawerTotal")).toHaveText("R$ 322,91");

    await Promise.all([
      page.waitForResponse((res) => res.url().includes("/rest/v1/orders") && res.request().method() === "POST"),
      page.locator("#sendOrderBtn").click()
    ]);

    expect(capturedOrders[0]).toMatchObject({
      customer_name: "Rafael Mendes",
      customer_phone: "(86) 99912-3456",
      delivery_zone_id: 1,
      delivery_neighborhood: "Centro",
      delivery_fee: 8,
      coupon_code: "BEMVINDO10",
      coupon_discount: 34.99,
      discount: 34.99,
      total: 322.91
    });

    const openedUrl = await page.evaluate(() => window.__lastOpenedUrl);
    const decodedText = new URL(openedUrl).searchParams.get("text") || "";
    expect(decodedText).toContain("📱 WhatsApp: (86) 99912-3456");
    expect(decodedText).toContain("Cupom (BEMVINDO10):* -R$ 34,99");
    expect(decodedText).toContain("Entrega (Centro):* +R$ 8,00");
    expect(decodedText).toContain("*Total:* R$ 322,91");
  });
});
