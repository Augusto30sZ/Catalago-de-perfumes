const { test, expect } = require("@playwright/test");
const { setupStoreMocks, gotoStore } = require("./helpers/fixtures");

test.describe("Política de Privacidade, Termos (CDC/LGPD) e Aviso de Marcas", () => {
  test("test_should_expose_privacy_links_in_footer_and_checkout_drawer", async ({ page }) => {
    await setupStoreMocks(page);
    await gotoStore(page);

    const footerPrivacy = page.locator('footer a[href="privacidade.html"]');
    await expect(footerPrivacy).toBeVisible();
    await expect(page.locator("footer .footer-disclaimer")).toContainText("referência olfativa");

    await page.locator("#bagTopBtn").click();
    await expect(page.locator("#drawerBg")).toHaveClass(/show/);

    const checkoutPrivacy = page.locator('.d-foot .legal-note a[href="privacidade.html"]');
    await expect(checkoutPrivacy).toBeVisible();
  });

  test("test_should_render_privacy_policy_cdc_terms_and_trademark_notice_page", async ({ page }) => {
    await page.goto("/privacidade.html");

    await expect(page.locator("h1")).toContainText("POLÍTICA DE PRIVACIDADE");
    await expect(page.locator("#identificacao")).toContainText("7.962/2013");
    await expect(page.locator("#legalOwner")).toHaveText("SZ Perfumes e Presentes");
    await expect(page.locator("#legalCity")).toHaveText("Parnaíba - Piauí");
    await expect(page.locator("#privacidade")).toContainText("13.709/2018");
    await expect(page.locator("#privacidade")).toContainText("BrasilAPI");
    await expect(page.locator("#termos")).toContainText("art. 49 do CDC");
    await expect(page.locator("#marcas")).toContainText("9.279/1996");
    await expect(page.locator("#legalWa")).toHaveAttribute("href", "https://wa.me/5586921401507");
  });
});
