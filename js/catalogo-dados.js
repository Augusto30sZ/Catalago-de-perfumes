/* ==========================================================================
   SZ Perfumes & Presentes — Metadados de Vitrine & Catálogo Base (Offline)
   ========================================================================== */

window.SZ_BRAND_META = {
  "Lattafa":        { order: 1, color: "#c9a35e", kicker: "🕌 Perfumaria Árabe Original · Importado", title: "Lattafa Perfumes" },
  "Rasasi":         { order: 2, color: "#c9a35e", kicker: "🕌 Perfumaria Árabe Original · Importado", title: "Rasasi Perfumes" },
  "Al Wataniah":    { order: 3, color: "#c9a35e", kicker: "🕌 Perfumaria Árabe Original · Importado", title: "Al Wataniah" },
  "Armaf":          { order: 4, color: "#c9a35e", kicker: "🕌 Perfumaria Árabe Original · Importado", title: "Armaf Perfumes" },
  "Natura":         { order: 5, color: "#d96b27", kicker: "🌿 Perfumaria Nacional Oficial", title: "Natura" },
  "O Boticário":    { order: 6, color: "#1f7a54", kicker: "💚 Perfumaria Nacional Oficial", title: "O Boticário" },
  "Eudora":         { order: 7, color: "#7a358a", kicker: "💜 Perfumaria Nacional Oficial", title: "Eudora" },
  "Miniaturas":     { order: 8, color: "#b08d57", kicker: "💎 Frascos de Bolso · 25ml", title: "Miniaturas — Brand & Arabic Collection" },
  "Brand & Arabic": { order: 9, color: "#c44569", kicker: "🌸 Linha Corporal 200ml · Combo 3 por R$ 100,00", title: "Body Splash — Brand & Arabic Collection" }
};

window.SZ_CATEGORIES = [
  { id: "Todos",       label: "✨ Todos",             always: true },
  { id: "Árabes",      label: "🕌 Perfumes Árabes" },
  { id: "Perfumes",    label: "🧴 Perfumes Nacionais" },
  { id: "Miniaturas",  label: "💎 Miniaturas" },
  { id: "Body Splash", label: "🌸 Body Splash" },
  { id: "Ofertas",     label: "🔥 Ofertas" },
  { id: "Favoritos",   label: "❤️ Favoritos",         always: true }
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

  /* === RASASI (Árabes Originais) === */
  ["Hawas Black", 299.9, "Rasasi", 0, "img/hawas-black.jpg", "Árabes", "Masculino", "100ml · EDP", "Chypre Amadeirado Frutal", "Abacaxi, bergamota, toranja, cedro, patchouli, âmbar e musgo de carvalho"],

  /* === AL WATANIAH (Árabes Originais) === */
  ["Sabah Al Ward Delilah", 260, "Al Wataniah", 0, "img/sabah-al-ward-delilah.jpg", "Árabes", "Feminino", "100ml · EDP", "Floral Frutal Gourmand", "Bergamota, lichia, frutas vermelhas, flores brancas, marshmallow, baunilha cremosa e almíscar"],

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
  ["Body Splash Erba Pura", 35, "Brand & Arabic", 0, "img/bs-erba-pura.jpg", "Body Splash", "Compartilhável", "200ml · Body Splash", "Frutal Cítrico Almiscarado", "Body Brand Collection · Inspiração Erba Pura (laranja siciliana, frutas mediterrâneas, almíscar branco e âmbar)"]
];

window.SZ_FALLBACK_PRODUCTS = RAW_FALLBACK.map(createFallbackItem);
