# VORTEX

Arcade Roguelite minimalista de **1 dedo**, projetado para jogar na vertical (9:16) no celular e pronto para publicação no **GitHub Pages** como **PWA** instalável.

## Destaques

- **Renderização 60 FPS em HTML5 Canvas 2D** com suporte a `devicePixelRatio` (telas Retina/AMOLED).
- **Controles Mobile-First:** joystick virtual flutuante ao tocar e arrastar em qualquer ponto da tela, leve slow-motion de 0.3s ao soltar o dedo e pausa automática ao perder o foco da aba.
- **Suporte Desktop:** mouse (clicar e arrastar) ou teclado (`WASD` / Setas, `P`/`Esc` pausa, `M` mudo).
- **Áudio Procedural (Web Audio API):** síntese em tempo real de tiros, acertos, críticos, coleta de XP com pitch crescente em combo, level-up, dano e explosão de chefes — zero arquivos MP3 externos.
- **5 Arquétipos de Inimigos + Mini-Splitters:** Swarmer, Tank, Dasher (com telégrafo em linha vermelha), Splitter (divide em 3) e Chefes a cada 60 segundos que derrubam Baú de Upgrade garantido.
- **10 Habilidades Roguelite acumuláveis** (Prisma Múltiplo, Sobrecarga de Pulso, Lâminas Orbitais, Raio em Cadeia, Pulso Supernova, Vetor Magnético, Égide Regenerativa, Lente Letal, Lança Cinética e Calibre Pesado).
- **Meta-progressão (`localStorage`):** recordes de tempo/pontos/abates e loja de upgrades permanentes com **Fragmentos**.
- **PWA Completo:** `manifest.json`, Service Worker offline via `vite-plugin-pwa`, ícones PNG/SVG gerados automaticamente via script Node.js.

## Desenvolvimento Local

```bash
npm install
npm run dev
```

Build de produção:

```bash
npm run build
npm run preview
```

## Publicação no GitHub Pages

O repositório já inclui `.github/workflows/deploy.yml` e `base: './'` no `vite.config.ts`:

1. Envie o código para o seu repositório na branch `main`.
2. No GitHub, acesse **Settings → Pages → Build and deployment → Source** e selecione **GitHub Actions**.

A cada push na branch `main`, o workflow fará o build e o deploy automático da pasta `dist/`.
