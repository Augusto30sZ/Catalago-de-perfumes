const { test, expect } = require("@playwright/test");
const { setupStoreMocks } = require("./helpers/fixtures");

test.describe("Página Bio Link (Instagram) — Catálogo Oficial & WhatsApp", () => {
  test("test_should_render_clean_bio_page_on_short_route_with_only_catalog_and_whatsapp_links", async ({ page }) => {
    await setupStoreMocks(page);
    await page.goto("/bio");

    await expect(page.locator("h1")).toContainText("SZ PERFUMES & PRESENTES");

    const links = page.locator(".bio-links a");
    await expect(links).toHaveCount(2);

    const catalogBtn = page.locator("#bioCatalogBtn");
    const whatsappBtn = page.locator("#bioWhatsappBtn");

    await expect(catalogBtn).toBeVisible();
    await expect(catalogBtn).toContainText("Catálogo");

    await expect(whatsappBtn).toBeVisible();
    await expect(whatsappBtn).toContainText("WhatsApp");
    await expect(whatsappBtn).toHaveAttribute(
      "href",
      /^https:\/\/wa\.me\/5586921401507\?text=.*Instagram/
    );

    /* Persistência de tema claro/escuro compartilhada com a vitrine */
    await page.locator("#themeBtn").click();
    const selectedTheme = await page.locator("html").getAttribute("data-theme");
    expect(["light", "dark"]).toContain(selectedTheme);

    /* Clicar em Ver Catálogo Oficial abre a vitrine mantendo o mesmo tema */
    await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("/rest/v1/products") && res.request().method() === "GET"
      ),
      catalogBtn.click()
    ]);

    await expect(page.locator("header.hero h1")).toHaveText("SZ PERFUMES & PRESENTES");
    await expect(page.locator("html")).toHaveAttribute("data-theme", selectedTheme);
  });
});
