/* ==========================================================================
   SZ Perfumes & Presentes — Configurações Globais & Fonte Única de Categorias
   ========================================================================== */

window.SZ_CONFIG = {
  SUPABASE_URL: "https://tzlycnffjhjzfbrxpgrr.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_ZVmNa15jqAYL3xYU8Nb5ng_ZgCtEQlE",
  WHATSAPP_PHONE: "5586921401507",

  COMBO_SPLASH: {
    SIZE: 3,
    DISCOUNT_PER_COMBO: 5,
    MAX_UNIT_PRICE: 40,
    CATEGORY: "Body Splash",
    BRAND: "Brand & Arabic"
  },

  /* Fonte única compartilhada entre Vitrine (Loja) e Painel Administrativo */
  CATEGORIES: [
    { id: "Todos",       label: "✨ Todos",                always: true,  isProductCategory: false },
    { id: "Árabes",      label: "🕌 Perfumes Árabes",      adminLabel: "Árabes",      isProductCategory: true, formOrder: 2 },
    { id: "Perfumes",    label: "🧴 Perfumes",             adminLabel: "Perfumes",    isProductCategory: true, formOrder: 1 },
    { id: "Miniaturas",  label: "💎 Miniaturas",           adminLabel: "Miniaturas",  isProductCategory: true, formOrder: 3 },
    { id: "Body Splash", label: "🌸 Body Splash",          adminLabel: "Body Splash", isProductCategory: true, formOrder: 4 },
    { id: "Hidratantes", label: "✨ Hidratantes & Cremes", adminLabel: "Hidratantes", isProductCategory: true, formOrder: 5 },
    { id: "Ofertas",     label: "🔥 Ofertas",              isProductCategory: false },
    { id: "Favoritos",   label: "❤️ Favoritos",            always: true,  isProductCategory: false }
  ],

  LEGAL: {
    STORE_NAME: "SZ Perfumes e Presentes",
    OWNER_NAME: "SZ Perfumes e Presentes",
    DOCUMENT: "116.295.713-18",
    CITY_STATE: "Parnaíba - Piauí",
    CONTACT_EMAIL: "augusto.souza.dev@outlook.com",
    WHATSAPP_DISPLAY: "(86) 92140-1507",
    UPDATED_AT: "30/12/2026"
  }
};

window.SZ_CATEGORIES = window.SZ_CONFIG.CATEGORIES;
