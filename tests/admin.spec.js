const { test, expect } = require("@playwright/test");
const { ADMIN_CREDENTIALS, setupAdminMocks } = require("./helpers/fixtures");

async function loginAsAdmin(page) {
  await page.locator("#lEmail").fill(ADMIN_CREDENTIALS.email);
  await page.locator("#lPass").fill(ADMIN_CREDENTIALS.password);
  await page.locator('#loginForm button[type="submit"]').click();
  await expect(page.locator("#appView")).toBeVisible();
  await expect(page.locator("#loginView")).toHaveClass(/hidden/);
}

test.describe("Painel Admin — Autenticação, Métricas e Contas a Receber", () => {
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
});
