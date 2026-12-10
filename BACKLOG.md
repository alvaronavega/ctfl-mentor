# Backlog de Evolução - Mentor CTFL 4.0.1

## Design System & UI
- [x] **Migração de Design System para o padrão Meta Astryx** (`https://github.com/meta/astryx`):
  - Aplicados tokens arquiteturais escuros (`#090d16` / `#0f1623` / `#121b2b`), tipografia dedicada (`Plus Jakarta Sans`, `DM Sans`, `JetBrains Mono`), numerais tabulares e superfícies de elevação única.
  - Criada identidade visual própria em SVG (`BrandMark` + banner arquitetural `BrandBannerSVG`) para barra lateral e tela inicial.
  - Ajustada a responsividade com containers travados na altura da viewport (`h-dvh`) nas telas principais.

## Próximos Passos
- [ ] **Download automático de modelos de voz ao configurar**:
  - Ao selecionar Kokoro 82M ou Piper TTS em *Voz & Áudio* sem cache prévio, iniciar download automático em segundo plano com progresso visível.
