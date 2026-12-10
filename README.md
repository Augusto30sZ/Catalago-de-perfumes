# SZ Perfumes & Presentes – Catálogo Interativo & Admin

Vitrine digital interativa da **SZ Perfumes & Presentes** conectada ao **Supabase** e com fechamento direto de pedidos pelo WhatsApp.

## Estrutura do Projeto

```text
sz-perfumes/
├── index.html            # Estrutura HTML da vitrine (loja)
├── admin.html            # Estrutura HTML do painel do lojista
├── css/
│   ├── loja.css          # Estilos, temas claro/escuro e animações da vitrine
│   └── admin.css         # Estilos do painel administrativo
├── js/
│   ├── config.js         # Configurações centrais (Supabase, WhatsApp e regra do combo)
│   ├── catalogo-dados.js # Metadados de marcas/categorias e catálogo base offline
│   ├── loja.js           # Busca, filtros, combo interativo, sacola e checkout WhatsApp
│   └── admin.js          # Login, métricas, CRUD de produtos, pedidos e contas a receber
└── img/                  # Fotos locais otimizadas dos frascos
```

## Destaques
- **Separação Visual por Marca & Linha:** Perfumes Árabes Originais (*Lattafa*, *Rasasi*, *Al Wataniah*), Perfumes Nacionais (*Natura*, *O Boticário*, *Eudora*), *Miniaturas 25ml* e *Body Splash 200ml*.
- **Combo Interativo na Sacola:** cálculo automático do combo de Body Splash (`3 por R$ 100,00`) e botão de progresso com atalho direto para os disponíveis.
- **Painel Admin (`admin.html`):** cadastro/edição de produtos, upload de fotos para o Supabase Storage, controle de estoque/ofertas com 1 toque, histórico de pedidos e módulo completo de **Contas a Receber (💰 A Receber)** com abatimentos parciais, barra de progresso, estorno de lançamentos e alerta de vencidos.
