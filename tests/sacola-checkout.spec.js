const { test, expect } = require("@playwright/test");
const {
  addProductUnits,
  gotoStore,
  setupStoreMocks
} = require("./helpers/fixtures");

test.describe("Sacola, Regra do Combo, CEP BrasilAPI e Checkout WhatsApp", () => {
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
      page.waitForRequest(
        (req) => req.url().includes("/rest/v1/orders") && req.method() === "POST"
      ),
      page.locator("#sendOrderBtn").click()
    ]);

    expect(capturedOrders).toHaveLength(1);
    expect(capturedOrders[0]).toEqual({
      customer_name: "Mariana Costa",
      delivery_mode: "Entrega",
      address: "Rua Álvaro Mendes, Centro — Teresina/PI, Nº/Comp: 120, Ap 302 (CEP 64000-040)",
      payment_method: "Pix",
      is_gift: false,
      notes: "",
      items: [
        {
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
});
