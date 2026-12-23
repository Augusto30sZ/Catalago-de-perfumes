/* ==========================================================================
   SZ Perfumes & Presentes — Metadados de Vitrine & Catálogo Base (Offline)
   ========================================================================== */

window.SZ_BRAND_META = {
  "Lattafa":           { order: 1,   color: "#c9a35e", kicker: "🕌 Perfumaria Árabe Original · Importado", title: "Lattafa Perfumes" },
  "Afnan":             { order: 1.5, color: "#c9a35e", kicker: "🕌 Perfumaria Árabe Original · Importado", title: "Afnan Perfumes" },
  "Rasasi":            { order: 2,   color: "#c9a35e", kicker: "🕌 Perfumaria Árabe Original · Importado", title: "Rasasi Perfumes" },
  "French Avenue":     { order: 2.5, color: "#c9a35e", kicker: "🕌 Perfumaria Árabe Original · Importado", title: "French Avenue" },
  "Al Wataniah":       { order: 3,   color: "#c9a35e", kicker: "🕌 Perfumaria Árabe Original · Importado", title: "Al Wataniah" },
  "Armaf":             { order: 4,   color: "#c9a35e", kicker: "🕌 Perfumaria Árabe Original · Importado", title: "Armaf Perfumes" },
  "Bidaya":            { order: 4.5, color: "#c9a35e", kicker: "🕌 Perfumaria Árabe Original · Importado", title: "Bidaya Parfums" },
  "Natura":            { order: 5,   color: "#d96b27", kicker: "🌿 Perfumaria Nacional Oficial", title: "Natura" },
  "O Boticário":       { order: 6,   color: "#1f7a54", kicker: "💚 Perfumaria Nacional Oficial", title: "O Boticário" },
  "Eudora":            { order: 7,   color: "#7a358a", kicker: "💜 Perfumaria Nacional Oficial", title: "Eudora" },
  "Dream Brand":       { order: 7.5, color: "#c9a35e", kicker: "✨ Inspirados Importados · 80ml & 100ml", title: "Dream Brand Collection" },
  "Miniaturas":        { order: 8,   color: "#b08d57", kicker: "💎 Frascos de Bolso · 25ml", title: "Miniaturas — Brand, Dream & Arabic Collection" },
  "Arabic Collection": { order: 8.2, color: "#b08d57", kicker: "💎 Perfumaria Árabe · 25ml", title: "Arabic Collection" },
  "Isabelle La Belle": { order: 8.4, color: "#b56576", kicker: "🌸 Perfumaria Árabe Corporal & Hidratação", title: "Isabelle La Belle" },
  "Brand Collection":  { order: 8.6, color: "#c44569", kicker: "🌸 Body Splash Importado · 250ml", title: "Body Splash — Brand Collection (250ml)" },
  "Barbour's Beauty":  { order: 8.7, color: "#1e5f48", kicker: "🌿 Body Splash Intense · 200ml", title: "Barbour's Beauty" },
  "Brand & Arabic":    { order: 9,   color: "#c44569", kicker: "🌸 Linha Corporal 200ml · Combo 3 por R$ 100,00", title: "Body Splash — Brand & Arabic Collection" }
};

window.SZ_CATEGORIES = [
  { id: "Todos",       label: "✨ Todos",                always: true },
  { id: "Árabes",      label: "🕌 Perfumes Árabes" },
  { id: "Perfumes",    label: "🧴 Perfumes" },
  { id: "Miniaturas",  label: "💎 Miniaturas" },
  { id: "Body Splash", label: "🌸 Body Splash" },
  { id: "Hidratantes", label: "✨ Hidratantes & Cremes" },
  { id: "Ofertas",     label: "🔥 Ofertas" },
  { id: "Favoritos",   label: "❤️ Favoritos",            always: true }
];

/* Converte tupla compacta do catálogo offline em objeto legível */
function createFallbackItem(row, index) {
  return {
    key: String(index),
    name: row[0],
    price: Number(row[1]),
    brand: row[2],
    isPromo: Boolean(row[3]),
    imageUrl: row[4],
    category: row[5],
    gender: row[6] || "Compartilhável",
    volume: row[7] || "",
    family: row[8] || "",
    notes: row[9] || "",
    inStock: true,
    oldPrice: null
  };
}

var RAW_FALLBACK = [
  /* === LATTAFA (Árabes Originais) === */
  ["Asad Tradicional", 299.9, "Lattafa", 0, "img/asad-tradicional.jpg", "Árabes", "Masculino", "100ml · EDP", "Oriental Especiado", "Pimenta preta, tabaco, abacaxi, café, baunilha, âmbar e madeiras nobres"],
  ["Asad Bourbon", 349.9, "Lattafa", 0, "img/asad-bourbon.jpg", "Árabes", "Masculino", "100ml · EDP", "Oriental Especiado Gourmand", "Ameixa Mirabelle, pimenta rosa, lavanda, cacau, noz-moscada e baunilha Bourbon"],
  ["Asad Elixir", 329.9, "Lattafa", 0, "img/asad-elixir.jpg", "Árabes", "Masculino", "100ml · EDP", "Oriental Amadeirado Especiado", "Pimenta rosa, açafrão, toranja, tabaco encorpado, cedro, baunilha, patchouli, olíbano, cashmeran e âmbar seco"],
  ["Fakhar Rose", 319.9, "Lattafa", 0, "img/fakhar-rose.jpg", "Árabes", "Feminino", "100ml · EDP", "Floral Branco Oriental", "Lattafa Pride · Frutas luminosas, romã, lírio, tuberosa, jasmim, gardênia, ylang-ylang, peônia, rosa, baunilha, ambroxan e almíscar branco"],
  ["Art of Arabia I", 329.9, "Lattafa", 0, "img/art-of-arabia-i.jpg", "Árabes", "Masculino", "100ml · EDP", "Cítrico Aromático Especiado", "Lattafa Pride · Bergamota luminosa, hortelã fresca, chá preto, gengibre, lavanda, ambroxan, olíbano (incenso) e canela"],

  /* === AFNAN (Árabes Originais) === */
  ["Supremacy Collector's Edition", 589.9, "Afnan", 0, "img/afnan-supremacy-collectors.jpg", "Árabes", "Masculino", "100ml · EDP", "Chypre Frutal Amadeirado", "Abacaxi, bergamota, maçã, flores brancas, flor de laranjeira, bétula defumada, âmbar, musgo de carvalho, almíscar e ambergris"],

  /* === RASASI (Árabes Originais) === */
  ["Hawas Black", 299.9, "Rasasi", 0, "img/hawas-black.jpg", "Árabes", "Masculino", "100ml · EDP", "Chypre Amadeirado Frutal", "Abacaxi, bergamota, toranja, cedro, patchouli, âmbar e musgo de carvalho"],

  /* === FRENCH AVENUE (Árabes Originais) === */
  ["Liquid Brun", 399.9, "French Avenue", 0, "img/liquid-brun.jpg", "Árabes", "Masculino", "100ml · EDP", "Oriental Baunilha Especiado", "Canela, flor de laranjeira, cardamomo, bergamota, baunilha Bourbon, elemi, pralinê, ambroxan, madeira guaiac e almíscar"],

  /* === AL WATANIAH (Árabes Originais) === */
  ["Sabah Al Ward Delilah", 260, "Al Wataniah", 0, "img/sabah-al-ward-delilah.jpg", "Árabes", "Feminino", "100ml · EDP", "Floral Frutal Gourmand", "Bergamota, lichia, frutas vermelhas, flores brancas, marshmallow, baunilha cremosa e almíscar"],
  ["Sabah Al Ward", 199.9, "Al Wataniah", 0, "img/sabah-al-ward.jpg", "Árabes", "Feminino", "100ml · EDP", "Floral Oriental Ambarado", "Pimenta rosa, mandarina fresca, flor de laranjeira, semente de cacau, jasmim sambac, baunilha cremosa, fava tonka e patchouli"],

  /* === ARMAF (Árabes Originais) === */
  ["Club de Nuit Élite", 439.9, "Armaf", 0, "img/club-de-nuit-elite.jpg", "Árabes", "Masculino", "105ml · EDP", "Cítrico Aromático Amadeirado", "Pimenta de Sichuan, bergamota, pimenta rosa, chá verde, maçã, rosa de Maio, groselha preta, gerânio, vetiver, cashmeran, cedro, âmbar e almíscar"],

  /* === BIDAYA (Árabes Originais) === */
  ["Maktub La Vie", 289.9, "Bidaya", 0, "img/bidaya-maktub-la-vie.jpg", "Árabes", "Compartilhável", "100ml · EDP", "Oriental Especiado Tropical", "Manga suculenta, frutas tropicais, toranja, limão siciliano, cássia, gengibre, íris, noz-moscada, âmbar, almíscar e cedro"],

  /* === NATURA === */
  ["Una Tradicional", 330, "Natura", 0, "img/una-tradicional.jpg", "Perfumes", "Feminino", "75ml · Deo Parfum", "Adocicado Intenso", "Morango, amora, rosa damascena, pralinê, ganache, sândalo e musk"],
  ["Una Infinito", 330, "Natura", 0, "img/una-infinito.jpg", "Perfumes", "Feminino", "75ml · Deo Parfum", "Adocicado Intenso", "Ameixa negra, mandarina, gardênia, jasmim, cumaru e notas amadeiradas"],
  ["Una Celebrar", 330, "Natura", 0, "img/una-celebrar.jpg", "Perfumes", "Feminino", "75ml · Deo Parfum", "Adocicado Floral", "Frutas luminosas, flor de laranjeira, paramela, cacau e baunilha cremosa"],
  ["Natura Aura Alba", 330, "Natura", 0, "img/natura-aura-alba.jpg", "Perfumes", "Feminino", "75ml · EDP", "Floral Luminoso", "Lichia, flor do mel, óleo natural de Rosa Alba da Bulgária, sândalo e patchouli"],
  ["Natura Ekos Pedra", 330, "Natura", 0, "img/natura-ekos-pedra.jpg", "Perfumes", "Compartilhável", "50ml · EDP", "Amadeirado Mineral", "Resina de breu-branco amazônico, acordes minerais, especiarias e sândalo"],
  ["Essencial Atrai", 279.9, "Natura", 0, "img/essencial-atrai.jpg", "Perfumes", "Feminino", "100ml · Deo Parfum", "Floral Sensual", "Pimenta rosa, framboesa, rosa, acorde de chocolate ruby, baunilha e sândalo"],
  ["Essencial Sentir", 279.9, "Natura", 0, "img/essencial-sentir.jpg", "Perfumes", "Masculino", "100ml · Deo Parfum", "Amadeirado Aromático", "Bergamota, lavanda, piper brasileiro, noz-moscada, sândalo e cedro"],
  ["Natura Homem Cor.agio Elixir", 329.9, "Natura", 0, "img/coragio-elixir.jpg", "Perfumes", "Masculino", "100ml · Deo Parfum", "Amadeirado Ambarado", "Bergamota, especiarias frias, couro encorpado, ládano, priprioca e âmbar"],
  ["Natura Homem Sagaz", 244.9, "Natura", 0, "img/natura-homem-sagaz.jpg", "Perfumes", "Masculino", "100ml · Deo Parfum", "Amadeirado Especiado", "Mandarina verde, cipreste, pimenta preta, ameixa negra, cacau e âmbar"],
  ["Luna Tradicional", 186.9, "Natura", 0, "img/luna-tradicional.jpg", "Perfumes", "Feminino", "75ml · Colônia", "Chypre Frutal", "Frutas vermelhas, maçã, rosa, jasmim, violeta, cedro e patchouli"],
  ["Luna Intenso", 219.9, "Natura", 0, "img/luna-intenso.jpg", "Perfumes", "Feminino", "50ml · Deo Parfum", "Chypre Intenso", "Pêssego, groselha preta, rosa negra, patchouli puro, baunilha e sândalo"],
  ["Luna Absoluta", 186.9, "Natura", 0, "img/luna-absoluta.jpg", "Perfumes", "Feminino", "75ml · Colônia", "Chypre Adocicado", "Orquídea negra, ameixa, framboesa, rosa, cacau, folha de violeta e patchouli"],
  ["Luna Marcante", 186.9, "Natura", 0, "img/luna-marcante.jpg", "Perfumes", "Feminino", "75ml · Colônia", "Chypre Floral", "Pimenta rosa, flor de íris, jasmim, ishpink, sândalo e patchouli"],
  ["Luna Liberdade", 186.9, "Natura", 0, "img/luna-liberdade.jpg", "Perfumes", "Feminino", "75ml · Colônia", "Chypre Frutal", "Maçã cristalizada, framboesa, buquê floral, baunilha cremosa e patchouli"],
  ["Luna Nuit", 186, "Natura", 0, "img/luna-nuit.jpg", "Perfumes", "Feminino", "75ml · Colônia", "Chypre Adocicado", "Frutas escuras, jasmim noturno, especiarias suaves, patchouli e âmbar"],
  ["Natura Ília Ser", 199.9, "Natura", 0, "img/natura-ilia-ser.jpg", "Perfumes", "Feminino", "50ml · Deo Parfum", "Floral Intenso", "Lavanda, bergamota, rosa, jasmim, baunilha de Madagascar, benjoim e âmbar"],
  ["Natura Ília Plena", 199.9, "Natura", 0, "img/natura-ilia-plena.jpg", "Perfumes", "Feminino", "50ml · Deo Parfum", "Floral Adocicado", "Rosa upcycling, pataqueira da biodiversidade brasileira, musk cremoso e cedro"],
  ["Natura Kaiak Aventura", 169.9, "Natura", 0, "img/natura-kaiak-aventura.jpg", "Perfumes", "Masculino", "100ml · Colônia", "Aromático Cítrico", "Bergamota, mandarina, notas aquosas, pimenta preta, muguet, sândalo e musk"],
  ["Natura Humor da Minha Vida", 99.9, "Natura", 1, "img/natura-humor-da-minha-vida.jpg", "Perfumes", "Feminino", "75ml · Colônia", "Floral Frutal Gourmand", "Maçã do amor caramelizada, bergamota, pimenta rosa, rosa, âmbar e baunilha"],
  ["Natura Humor Envolve", 165, "Natura", 0, "img/natura-humor-envolve.jpg", "Perfumes", "Compartilhável", "75ml · Colônia", "Floral Ambarado", "Cítricos vibrantes, aldeídos, flor de laranjeira, madeiras quentes, âmbar e musk"],
  ["Natura Humor a Dois", 145, "Natura", 0, "img/natura-humor-a-dois.jpg", "Perfumes", "Masculino", "75ml · Colônia", "Amadeirado Especiado", "Bergamota, pimenta preta, gengibre, violeta, vetiver, cedro e âmbar"],

  /* === O BOTICÁRIO === */
  ["Malbec Eau de Parfum", 279.9, "O Boticário", 0, "img/malbec-eau-de-parfum.jpg", "Perfumes", "Masculino", "90ml · EDP", "Amadeirado Intenso", "Álcool vínico em carvalho francês, couro de Grasse, especiarias, baunilha e patchouli"],
  ["Malbec Tradicional 100ml", 279.9, "O Boticário", 0, "img/malbec-tradicional-100ml.jpg", "Perfumes", "Masculino", "100ml · Colônia", "Amadeirado Seco", "Notas vínicas, lima da Pérsia, cedro da Virgínia, carvalho, patchouli, musgo e âmbar"],
  ["Botica 214 Sevilla Dorada", 249.9, "O Boticário", 0, "img/botica-214-sevilla-dorada.jpg", "Perfumes", "Compartilhável", "90ml · EDP", "Fougère Cítrico Aromático", "Toranja, flor de laranjeira de Sevilha, sálvia, cedro e âmbar dourado"],
  ["Arbo", 189.9, "O Boticário", 0, "img/arbo.jpg", "Perfumes", "Masculino", "100ml · Colônia", "Fougère Fresco", "Acorde ar da montanha, hortelã, folha de laranjeira, artemísia, sândalo e musgo"],
  ["Egeo Dolce", 164.9, "O Boticário", 0, "img/egeo-dolce.jpg", "Perfumes", "Feminino", "90ml · Colônia", "Oriental Gourmand", "Marshmallow, sorvete de framboesa, algodão-doce, anis, baunilha e fava tonka"],
  ["Egeo Red", 164.9, "O Boticário", 0, "img/egeo-red.jpg", "Perfumes", "Compartilhável", "90ml · Colônia", "Floriental Amadeirado", "Rum, frutas vermelhas, pimenta rosa, flor de chocolate, sândalo e baunilha"],
  ["Floratta Flores Secretas", 160, "O Boticário", 0, "img/floratta-flores-secretas.jpg", "Perfumes", "Feminino", "75ml · Colônia", "Floral Frutal", "Acorde de figo, toranja, maçã vermelha, frésia, flor de figo, pêssego e âmbar"],

  /* === EUDORA === */
  ["Eudora Absolu", 244.9, "Eudora", 0, "img/eudora-absolu.jpg", "Perfumes", "Feminino", "75ml · EDP", "Chypre Amadeirado Intenso", "Licor de ameixa, frutas silvestres, peônia negra, rosa, âmbar dourado e patchouli"],
  ["Eudora Lyra Happy", 179.9, "Eudora", 0, "img/eudora-lyra-happy.jpg", "Perfumes", "Feminino", "75ml · Colônia", "Chypre Frutal", "Framboesa, pêra, bergamota, gardênia, Acorde Glow, cashmere, patchouli e baunilha"],
  ["Eudora Imensi Alive", 159.9, "Eudora", 0, "img/eudora-imensi-alive.jpg", "Perfumes", "Feminino", "100ml · Colônia", "Floriental Frutal", "Pêssego, mandarina, orquídea tailandesa, ylang-ylang, baunilha e sândalo"],
  ["Eudora Magnific Pink Peônia", 144.9, "Eudora", 0, "img/eudora-magnific-pink-peonia.jpg", "Perfumes", "Feminino", "75ml · Colônia", "Floral Gourmand", "Toranja, pêra fresca, acorde Pink Peônia, pétalas florais, maçã caramelizada e baunilha"],
  ["Eudora Kiss Me Again", 109.9, "Eudora", 0, "img/eudora-kiss-me-again.jpg", "Perfumes", "Feminino", "50ml · Colônia", "Floriental Gourmand", "Maçã pink, ameixa em calda, flor de laranjeira, caramelo e pink marshmallow"],
  ["Eudora Club 6 Spotlight", 150, "Eudora", 0, "img/eudora-club-6-spotlight.jpg", "Perfumes", "Masculino", "95ml · Colônia", "Oriental Especiado", "Acorde Gold Oud, canela, especiarias quentes, âmbar dourado, sândalo e baunilha"],

  /* === BODY SPLASH 200ml === */
  ["Body Splash Good Girl", 35, "Brand & Arabic", 0, "img/bs-good-girl.jpg", "Body Splash", "Feminino", "200ml · Body Splash", "Floral Oriental Adocicado", "Body Brand Collection · Inspiração Good Girl (amêndoa, café, jasmim, cacau, fava tonka e baunilha)"],
  ["Body Splash Fakhar Rose", 35, "Brand & Arabic", 0, "img/bs-fakhar-rose.jpg", "Body Splash", "Feminino", "200ml · Body Splash", "Floral Oriental Árabe", "Body Arabic Collection · Inspiração Fakhar Rose Lattafa (romã, lírio, tuberosa, peônia, baunilha e almíscar)"],
  ["Body Splash Sabah Al Ward", 35, "Brand & Arabic", 0, "img/bs-sabah-al-ward.jpg", "Body Splash", "Feminino", "200ml · Body Splash", "Floral Ambarado Árabe", "Body Arabic Collection · Inspiração Sabah Al Ward (pimenta rosa, flor de laranjeira, cacau e baunilha)"],
  ["Body Splash Angel Mugler", 35, "Brand & Arabic", 0, "img/bs-angel-mugler.jpg", "Body Splash", "Feminino", "200ml · Body Splash", "Oriental Gourmand", "Body Brand Collection · Inspiração Angel Mugler (frutas vermelhas, algodão-doce, caramelo, baunilha e patchouli)"],
  ["Body Splash Ferrari Black", 35, "Brand & Arabic", 0, "img/bs-ferrari-black.jpg", "Body Splash", "Masculino", "200ml · Body Splash", "Aromático Amadeirado", "Body Brand Collection · Inspiração Ferrari Black (maçã, ameixa, bergamota, canela, cedro e baunilha)"],
  ["Body Splash Phantom", 35, "Brand & Arabic", 0, "img/bs-phantom.jpg", "Body Splash", "Masculino", "200ml · Body Splash", "Aromático Cítrico Cremoso", "Body Brand Collection · Inspiração Phantom Paco Rabanne (limão siciliano, lavanda cremosa, baunilha e vetiver)"],
  ["Body Splash Erba Pura", 35, "Brand & Arabic", 0, "img/bs-erba-pura.jpg", "Body Splash", "Compartilhável", "200ml · Body Splash", "Frutal Cítrico Almiscarado", "Body Brand Collection · Inspiração Erba Pura (laranja siciliana, frutas mediterrâneas, almíscar branco e âmbar)"],

  /* === NOVOS FEMININOS (Miniaturas 25ml · Dream Brand 80ml · Body Splashes 250/300ml · Hidratantes) === */
  ["La Belle (Nº 324)", 85, "Brand Collection", 0, "img/mini-la-belle.jpg", "Miniaturas", "Feminino", "25ml · EDP", "Oriental Baunilha Frutal", "Brand Collection Nº 324 · Inspiração La Belle Jean Paul Gaultier (pêra suculenta, bergamota, vetiver, couro suave e fava de baunilha)"],
  ["Scandal Intense (Nº 446)", 85, "Brand Collection", 0, "img/mini-scandal-intense.jpg", "Miniaturas", "Feminino", "25ml · EDP", "Floral Frutal Intenso", "Brand Collection Nº 446 (Gossip Intense) · Inspiração Scandal Intense (framboesa, flor de laranjeira, tuberosa, jasmim sambac e nota leitosa adocicada)"],
  ["356 - J'adore White", 80, "Brand Collection", 0, "img/mini-jadore-white.jpg", "Miniaturas", "Feminino", "25ml · EDP", "Floral Branco Fresco", "Brand Collection Nº 356 (Jade White) · Inspiração J'adore Parfum d'Eau Dior (jasmim sambac, néroli, magnólia branca, rosa damascena e madressilva)"],
  ["105 - Lady Million", 80, "Brand Collection", 0, "img/mini-lady-million-105.jpg", "Miniaturas", "Feminino", "25ml · EDP", "Floral Frutal Ambarado", "Brand Collection Nº 105 · Inspiração Lady Million Paco Rabanne (framboesa, néroli, limão, flor de laranjeira, jasmim, mel branco, patchouli e âmbar)"],
  ["177 - Chloé", 90, "Dream Brand", 0, "img/mini-chloe-177.jpg", "Miniaturas", "Feminino", "25ml · Parfum", "Floral Fresco Atalcado", "Dream Brand Collection Nº 177 (Khloe) · Inspiração Chloé Eau de Parfum (peônia, lichia, frésia, rosa, lírio-do-vale, magnólia, cedro e âmbar)"],
  ["Fakhar Rose (Miniatura)", 90, "Arabic Collection", 0, "img/mini-fakhar-rose.jpg", "Miniaturas", "Feminino", "25ml · EDP", "Floral Oriental Árabe", "Arabic Collection Nº A016 · Inspiração Fakhar Rose Lattafa (frutas luminosas, romã, lírio, tuberosa, jasmim, gardênia, peônia, baunilha e almíscar branco)"],
  ["087 - Olympéa (80ml)", 215, "Dream Brand", 0, "img/dream-olympea-087.jpg", "Perfumes", "Feminino", "80ml · Parfum", "Oriental Floral Salgado", "Dream Brand Collection Nº G-087 (Only Love) · Inspiração Olympéa Paco Rabanne (tangerina verde, jasmim aquático, flor de gengibre, baunilha salgada, sândalo e caxemira)"],
  ["Body Splash Fakhar Rose (300ml)", 120, "Isabelle La Belle", 0, "img/body-isabelle-fakhar-rose.jpg", "Body Splash", "Feminino", "300ml · Body Splash", "Floral Oriental Árabe", "Isabelle La Belle Perfumed Body Splash · Inspiração Fakhar Rose (romã, aldeídos, tuberosa, jasmim, gardênia, peônia, baunilha cremosa e almíscar)"],
  ["Body Splash Sabah Al Ward (300ml)", 120, "Isabelle La Belle", 0, "img/body-isabelle-sabah-al-ward.jpg", "Body Splash", "Feminino", "300ml · Body Splash", "Floral Ambarado Árabe", "Isabelle La Belle Perfumed Spray · Inspiração Sabah Al Ward (pimenta rosa, mandarina, flor de laranjeira, semente de cacau, baunilha, fava tonka e patchouli)"],
  ["Body Splash Yara Moi (300ml)", 120, "Isabelle La Belle", 0, "img/body-isabelle-yara-moi.jpg", "Body Splash", "Feminino", "300ml · Body Splash", "Floral Branco Gourmand", "Isabelle La Belle Perfumed Spray · Inspiração Yara Moi Lattafa (pêssego, jasmim, caramelo cremoso, âmbar, patchouli e sândalo)"],
  ["Body Splash Scandal (Tradicional)", 105, "Brand Collection", 0, "img/body-scandal-tradicional.jpg", "Body Splash", "Feminino", "250ml · Body Splash", "Chypre Floral Mel", "Brand Collection Body Splash Nº 136 · Inspiração Scandal Jean Paul Gaultier (laranja sanguínea, mandarina, mel dourado, gardênia, flor de laranjeira, pêssego e caramelo)"],
  ["Body Splash 212 VIP Rosé (Tradicional)", 105, "Brand Collection", 0, "img/body-212-vip-rose.jpg", "Body Splash", "Feminino", "250ml · Body Splash", "Floral Frutal Sofisticado", "Brand Collection Body Splash Nº 034 · Inspiração 212 VIP Rosé Carolina Herrera (champanhe rosé, pimenta rosa, flor de pêssego, rosa, almíscar branco e notas amadeiradas)"],
  ["Hidratante Perfumado Angel", 110, "Isabelle La Belle", 0, "img/hidratante-angel.jpg", "Hidratantes", "Feminino", "200ml · Loção Perfumada", "Oriental Gourmand", "Isabelle La Belle Parfum en Lait (Loção Hidratante Corporal Perfumada) · Inspiração Angel Mugler (algodão-doce, frutas vermelhas, mel, caramelo, baunilha, chocolate e patchouli)"],

  /* === NOVOS MASCULINOS (Miniaturas 25ml · Dream Brand 80/100ml · Body Splashes 200/300ml) === */
  ["321 - Scandal Pour Homme", 85, "Brand Collection", 0, "img/mini-scandal-pour-homme-321.jpg", "Miniaturas", "Masculino", "25ml · EDP", "Oriental Amadeirado", "Brand Collection Nº 321 (Gossip Man) · Inspiração Scandal Pour Homme Jean Paul Gaultier (sálvia esclareia, mandarina, caramelo, fava tonka e vetiver)"],
  ["325 - Le Male Le Parfum", 85, "Brand Collection", 0, "img/mini-le-male-le-parfum-325.jpg", "Miniaturas", "Masculino", "25ml · EDP", "Oriental Especiado", "Brand Collection Nº 325 (Le Manly Parfum) · Inspiração Le Male Le Parfum Jean Paul Gaultier (cardamomo, lavanda, íris, baunilha oriental e notas amadeiradas)"],
  ["323 - Le Male Elixir", 85, "Brand Collection", 0, "img/mini-le-male-elixir-323.jpg", "Miniaturas", "Masculino", "25ml · EDP", "Oriental Fougère Gourmand", "Brand Collection Nº 323 (Le Manly Elixir) · Inspiração Le Male Elixir Jean Paul Gaultier (lavanda, hortelã, baunilha, benjoim, mel dourado, fava tonka e tabaco)"],
  ["402 - Erba Pura", 85, "Brand Collection", 0, "img/mini-erba-pura-402.jpg", "Miniaturas", "Masculino", "25ml · EDP", "Frutal Cítrico Almiscarado", "Brand Collection Nº 402 · Inspiração Erba Pura Xerjoff (laranja siciliana, bergamota da Calábria, frutas mediterrâneas, almíscar branco, baunilha e âmbar)"],
  ["004 - CH Men", 85, "Brand Collection", 0, "img/mini-ch-men-004.jpg", "Miniaturas", "Masculino", "25ml · EDP", "Oriental Especiado Couro", "Brand Collection Nº 004 (Herrera Men) · Inspiração CH Men Carolina Herrera (bergamota, toranja, açafrão, noz-moscada, violeta, açúcar queimado, couro, baunilha e camurça)"],
  ["380 - Wanted By Night", 85, "Brand Collection", 0, "img/mini-wanted-by-night-380.jpg", "Miniaturas", "Masculino", "25ml · EDP", "Amadeirado Especiado", "Brand Collection Nº 380 · Inspiração Azzaro Wanted by Night (canela, mandarina, lavanda, cedro vermelho, incenso, cominho, tabaco e couro)"],
  ["214 - Invictus Victory", 85, "Brand Collection", 0, "img/mini-invictus-victory-214.jpg", "Miniaturas", "Masculino", "25ml · EDP", "Oriental Fresco Intenso", "Brand Collection Nº 214 (Vencedor) · Inspiração Invictus Victory Paco Rabanne (pimenta rosa, limão vibrante, olíbano, lavanda, baunilha, fava tonka e âmbar)"],
  ["G-109 - Sauvage (100ml)", 215, "Dream Brand", 0, "img/dream-sauvage-109.jpg", "Perfumes", "Masculino", "100ml · Parfum", "Fougère Aromático Especiado", "Dream Brand Collection Nº G-109 (Savage) · Inspiração Sauvage Dior (bergamota da Calábria, pimenta Sichuan, lavanda, pimenta rosa, vetiver, patchouli e ambroxan)"],
  ["G-008 - 212 VIP Men (80ml)", 215, "Dream Brand", 0, "img/dream-212-vip-men-008.jpg", "Perfumes", "Masculino", "80ml · Parfum", "Oriental Amadeirado", "Dream Brand Collection Nº G-008 (Top Man) · Inspiração 212 VIP Men Carolina Herrera (maracujá, lima, pimenta, gengibre, vodka gelada, hortelã, âmbar, couro e madeiras)"],
  ["Body Splash Vulcan Feu (300ml)", 120, "Isabelle La Belle", 0, "img/body-isabelle-vulcan-feu.jpg", "Body Splash", "Masculino", "300ml · Body Splash", "Frutal Amadeirado Tropical", "Isabelle La Belle Perfumed Spray · Inspiração Vulcan Feu / God of Fire (manga suculenta, gengibre, limão, frutos vermelhos, jasmim, cedro, âmbar e cumaru)"],
  ["Body Splash Asad Elixir (300ml)", 120, "Isabelle La Belle", 0, "img/body-isabelle-asad-elixir.jpg", "Body Splash", "Masculino", "300ml · Body Splash", "Oriental Especiado Intenso", "Isabelle La Belle Azhar Elixir Perfumed Body Splash · Inspiração Asad Lattafa (pimenta preta, abacaxi, tabaco, café, patchouli, baunilha, âmbar e madeiras secas)"],
  ["Body Splash Liquid Brun (300ml)", 120, "Isabelle La Belle", 0, "img/body-isabelle-liquid-brun.jpg", "Body Splash", "Masculino", "300ml · Body Splash", "Oriental Baunilha Especiado", "Isabelle La Belle Perfumed Spray · Inspiração Liquid Brun French Avenue (canela, flor de laranjeira, cardamomo, bergamota, baunilha Bourbon, pralinê, ambroxan e almíscar)"],
  ["Body Splash GOAT (200ml)", 90, "Barbour's Beauty", 0, "img/body-barbours-goat.jpg", "Body Splash", "Masculino", "200ml · Body Splash Intense", "Aromático Especiado Tabaco", "Barbour's Beauty GOAT by Matheus Ueta · Body Splash Intense (toranja vibrante, gengibre fresco, especiarias aromáticas e fundo quente de tabaco)"]
];

window.SZ_FALLBACK_PRODUCTS = RAW_FALLBACK.map(createFallbackItem);
