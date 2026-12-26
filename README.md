# VORTEX 2.0

Arcade Roguelite ilustrado de **1 dedo**, projetado para jogar na vertical (9:16) no celular e publicado no **GitHub Pages** como **PWA** instalável.

## Novidades do Update 2.0

- **Ilustrações SVG Pré-Renderizadas em Offscreen Canvas (`SpriteAtlas`)**: 60fps estáveis com arte Sci-Fi Arcano / Cyber-Neon para naves, inimigos animados (*Swarmer* drone-inseto, *Tank* blindado que racha com dano, *Dasher* predador com aura de carga, *Splitter* cristalino), chefes multi-partes com retrato animado (**Boss Banner** de 2.2s) e cartas de upgrade com raridade visual (*Comum*, *Raro*, *Épico*, *Evolução* e *Overclock*).
- **Biomas Vivos com Parallax**: transição suave entre **Setor Abissal** (0–2min), **Forja Solar** (2–4min) e **Vazio Corrompido** (4min+ / Modo Infinito).
- **Evoluções de Armas (Sinergias)**:
  - *Prisma Múltiplo Nv.5 + Sobrecarga de Pulso* → **Tempestade de Plasma**
  - *Lâminas Orbitais Nv.5 + Vetor Magnético* → **Vórtice Serrilhado** (rastro de fogo)
  - *Raio em Cadeia Nv.5 + Lente Letal* → **Juízo Elétrico** (trovões celestes com stun)
  - *Pulso Supernova Nv.5 + Égide Regenerativa* → **Nova Sanguínea** (dreno de vida)
- **Níveis Infinitos (Overclock)** e **Modo Infinito com Nível de Corrupção** + inimigos **Elite** (*Vampírico*, *Explosivo*, *Veloz*).
- **Dash / Pulso EMP** (toque duplo rápido, botão `DASH` no canto inferior direito ou `Espaço`/`Shift`).
- **Eventos Dinâmicos de Mapa**: Zona de Energia (carregue 5s para Baú garantido), Chuva de Meteoros, Lasers Varredores e Cerco em Formação.
- **Objetos Destrutíveis**: cristais e cápsulas que derrubam **Ímã Global**, **Bomba Limpa-Tela**, **Cura** ou **Frenesi 2x (8s)**.
- **Hangar de Naves + Ascensão**: 3 naves ilustradas (*Vanguard*, *Specter*, *Titan*), 5 upgrades permanentes até Nv.10 e sistema de **Ascensão (Prestígio)** compatível com o `localStorage` anterior (`vortex_meta_v1`).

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

## Deploy no GitHub Pages

O workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) publica automaticamente a cada push na branch `main`. O Service Worker (`vortex-pwa-v2.0.0`) força limpeza de caches antigos e atualização automática no celular.
