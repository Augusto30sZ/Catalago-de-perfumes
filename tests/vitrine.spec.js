const { test, expect } = require("@playwright/test");
const {
  MOCK_STORE_PRODUCTS,
  gotoStore,
  productCardByName,
  setupStoreMocks
} = require("./helpers/fixtures");

test.describe("Vitrine — Catálogo, Busca, Filtros, Tema, Favoritos e Ficha Olfativa", () => {
  test.beforeEach(async ({ page }) => {
    await setupStoreMocks(page);
    await gotoStore(page);
  });

  test("test_should_render_special_offers_section_at_top_and_filter_via_hero_promo_button", async ({ page }) => {
    await expect(page.locator("header.hero h1")).toHaveText("SZ PERFUMES & PRESENTES");

    const topSection = page.locator("#showcase .brand-sec").first();
    await expect(topSection).toHaveClass(/promo-sec/);
    await expect(topSection.locator(".sec-title")).toHaveText("Ofertas Especiais");
    await expect(topSection).toContainText("Natura Humor da Minha Vida");

    const heroPromoBtn = page.locator("#heroPromoBtn");
    await expect(heroPromoBtn).toContainText("🔥 Ofertas");
    await heroPromoBtn.click();

    await expect(page.locator("#showcase .promo-sec .sec-title")).toHaveText("Ofertas em Destaque");
    await expect(page.locator("#resCount")).toContainText("1 item exibido");
    await expect(page.locator("#resCount")).toContainText("Ofertas");
    await expect(productCardByName(page, "Natura Humor da Minha Vida")).toBeVisible();
  });

  test("test_should_find_accented_product_with_unaccented_query_and_clear_search", async ({ page }) => {
    const searchInput = page.locator("#q");
    const clearBtn = page.locator("#clearQ");

    await expect(clearBtn).toBeHidden();

    await searchInput.fill("olympea");
    await expect(clearBtn).toBeVisible();
    await expect(page.locator("#resCount")).toContainText("1 item exibido");
    await expect(productCardByName(page, "087 - Olympéa (80ml)")).toBeVisible();

    await clearBtn.click();
    await expect(searchInput).toHaveValue("");
    await expect(clearBtn).toBeHidden();
    await expect(page.locator("#resCount")).toContainText(`${MOCK_STORE_PRODUCTS.length} itens exibidos`);
  });

  test("test_should_filter_showcase_by_hidratantes_category", async ({ page }) => {
    await page.locator("#fBtn").click();
    await expect(page.locator("#fPanel")).toBeVisible();

    await page.locator("#fCat").selectOption("Hidratantes");

    await expect(page.locator("#fBadge")).toHaveText("1");
    await expect(page.locator("#resCount")).toContainText("1 item exibido");
    await expect(page.locator("#resCount")).toContainText("Hidratantes");
    await expect(productCardByName(page, "Hidratante Perfumado Angel")).toBeVisible();
    await expect(productCardByName(page, "Asad Bourbon")).toHaveCount(0);
  });

  test("test_should_toggle_between_light_and_dark_themes", async ({ page }) => {
    const html = page.locator("html");

    await page.locator("#themeBtn").click();
    const firstTheme = await html.getAttribute("data-theme");
    expect(["dark", "light"]).toContain(firstTheme);

    await page.locator("#themeBtn").click();
    const secondTheme = await html.getAttribute("data-theme");
    expect(secondTheme).toBe(firstTheme === "dark" ? "light" : "dark");
  });

  test("test_should_favorite_product_update_badge_and_persist_across_reloads", async ({ page }) => {
    await expect(page.locator("#favCnt")).toHaveText("0");

    const olympeaCard = productCardByName(page, "087 - Olympéa (80ml)");
    await olympeaCard.locator("[data-fav]").click();

    await expect(page.locator("#favCnt")).toHaveText("1");
    await expect(olympeaCard.locator("[data-fav]")).toHaveClass(/on/);

    const storedFavs = await page.evaluate(() => JSON.parse(localStorage.getItem("sz_favs") || "{}"));
    expect(Object.keys(storedFavs)).toHaveLength(1);

    await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("/rest/v1/products") && res.request().method() === "GET"
      ),
      page.reload()
    ]);

    await expect(page.locator("#favCnt")).toHaveText("1");

    await page.locator("#favTopBtn").click();
    await expect(page.locator("#resCount")).toContainText("1 item exibido");
    await expect(page.locator("#resCount")).toContainText("Favoritos");
    await expect(productCardByName(page, "087 - Olympéa (80ml)")).toBeVisible();
  });

  test("test_should_open_and_close_olfactory_detail_modal", async ({ page }) => {
    const modal = page.locator("#detailModal");
    await expect(modal).toBeHidden();

    await productCardByName(page, "087 - Olympéa (80ml)").locator(".nm").click();

    await expect(modal).toBeVisible();
    await expect(page.locator("#mName")).toHaveText("087 - Olympéa (80ml)");
    await expect(page.locator("#mPrice")).toContainText("R$ 215,00");
    await expect(page.locator("#mFam")).toHaveText("Oriental Floral Salgado");
    await expect(page.locator("#mNotes")).toContainText("Inspiração Olympéa Paco Rabanne");
    await expect(page.locator("#mBadges")).toContainText("Dream Brand");

    await page.locator("#closeModal").click();
    await expect(modal).toBeHidden();
  });

  test("test_should_show_toast_feedback_when_adding_item_and_open_drawer_from_toast_cta", async ({ page }) => {
    const toast = page.locator("#szToast");
    await expect(toast).toBeHidden();

    await productCardByName(page, "Asad Bourbon").locator("[data-add]").click();

    await expect(toast).toBeVisible();
    await expect(toast).toContainText("Asad Bourbon na sacola");

    await page.locator("#toastBagBtn").click();
    await expect(page.locator("#drawerBg")).toBeVisible();
  });

  test("test_should_persist_cart_and_selected_theme_across_page_reloads", async ({ page }) => {
    const html = page.locator("html");

    await page.locator("#themeBtn").click();
    const chosenTheme = await html.getAttribute("data-theme");
    expect(["dark", "light"]).toContain(chosenTheme);

    await productCardByName(page, "Asad Bourbon").locator("[data-add]").click();
    await expect(page.locator("#bagCnt")).toHaveText("1");
    await expect(page.locator("#barTotal")).toHaveText("R$ 349,90");

    await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("/rest/v1/products") && res.request().method() === "GET"
      ),
      page.reload()
    ]);

    await expect(html).toHaveAttribute("data-theme", chosenTheme);
    await expect(page.locator("#bagCnt")).toHaveText("1");
    await expect(page.locator("#barTotal")).toHaveText("R$ 349,90");

    const cachedProducts = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("sz_products_cache_v1") || "[]")
    );
    expect(cachedProducts).toHaveLength(MOCK_STORE_PRODUCTS.length);
  });

  test("test_should_expose_seo_favicon_and_open_graph_preview_tags", async ({ page }) => {
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "img/favicon.svg");
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      /SZ Perfumes/
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      "https://augusto30sz.github.io/Catalago-de-perfumes/img/og-cover.jpg"
    );
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /Parnaíba/
    );
  });
});

test.describe("Vitrine — Deep Linking, Compartilhamento e Carregamento sem Flash", () => {
  test("test_should_open_product_modal_directly_from_url_deep_link_and_share_link", async ({ page }) => {
    await setupStoreMocks(page);

    await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("/rest/v1/products") && res.request().method() === "GET"
      ),
      page.goto("/?produto=arabes-lattafa-asad-bourbon")
    ]);

    await expect(page.locator("#detailModal")).toBeVisible();
    await expect(page.locator("#mName")).toHaveText("Asad Bourbon");

    await page.locator("#mShareBtn").click();
    await expect(page.locator("#szToast")).toContainText("Link do perfume copiado!");

    const sharedUrl = await page.evaluate(() => window.__lastSharedProductUrl);
    expect(sharedUrl).toContain("?produto=arabes-lattafa-asad-bourbon");

    await page.locator("#closeModal").click();
    await expect(page.locator("#detailModal")).toBeHidden();
    expect(page.url()).not.toContain("produto=");
  });

  test("test_should_show_skeleton_instead_of_stale_fallback_during_first_load", async ({ page }) => {
    let releaseProducts;
    const gate = new Promise((resolve) => {
      releaseProducts = resolve;
    });

    await page.route("**/*supabase.co/**", async (route) => {
      const url = route.request().url();
      if (url.includes("/rest/v1/products")) {
        await gate;
        return route.fulfill({
          status: 200,
          contentType: "application/json; charset=utf-8",
          headers: { "access-control-allow-origin": "*" },
          body: JSON.stringify(MOCK_STORE_PRODUCTS)
        });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json; charset=utf-8",
        headers: { "access-control-allow-origin": "*" },
        body: "[]"
      });
    });

    await page.goto("/");

    /* Enquanto o Supabase ainda não respondeu na 1ª visita, exibe skeleton (0 cards antigos piscando) */
    await expect(page.locator("#showcase .skel-card")).toHaveCount(8);
    await expect(page.locator("#showcase .card")).toHaveCount(0);

    releaseProducts();

    await expect(page.locator("#resCount")).toContainText(`${MOCK_STORE_PRODUCTS.length} itens exibidos`);
    await expect(page.locator("#showcase .skel-card")).toHaveCount(0);
  });
});
