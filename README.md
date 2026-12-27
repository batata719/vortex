# VORTEX 2.2

Arcade Roguelite ilustrado de **1 dedo**, projetado para jogar na vertical (9:16) no celular e publicado no **GitHub Pages** como **PWA** instalável.

## Novidades do Update 2.2 (História & Imersão)

- **Universo da Malha de Aethel**: o **Santuário** (menu inicial) é a estação orbital segura na borda do **Vórtice**. Cada mecânica possui justificativa narrativa: **Estilhaços de Dados**, impressão quântica de módulos, **Ressonância Crítica** (evoluções), **Salto de Fase**, **Faróis de Sincronização**, **Cápsulas Perdidas**, **Rupturas de Colapso** e recuperação da caixa-preta com **Fragmentos de Núcleo**.
- **Companheira de Bordo A.R.I.A.**: IA holográfica com retrato SVG expressivo em 3 tons (`calm` ciano, `alert` âmbar, `danger` carmesim) que envia transmissões curtas de rádio no topo da tela sem bloquear o combate.
- **Calibração de Lançamento**: introdução de 2s de *Sincronização Neural* seguida pelas 3 etapas interativas da A.R.I.A. (botão *Pular* e *Rever Tutorial* preservados) e dicas contextuais únicas.
- **Camadas & Chefes com Identidade**: banners não-bloqueantes de transição de camada (**Setor Abissal**, **Forja Solar**, **Vazio Corrompido**) e alertas de aparição/derrota para *ARCONTE-01*, *HELIO-CORE*, *NÚCLEO DO VÓRTICE* e *ECO PRIMORDIAL*.
- **Aba Arquivos no Codex de Aethel**: 8 registros de lore desbloqueáveis automaticamente (`ARQ-01` a `ARQ-08`), com migração retroativa para saves existentes em `vortex_meta_v1`.

## Novidades do Update 2.1 (UX, Tutorial & Clareza)

- **Menu Inicial Acolhedor (Santuário / Hangar Vivo)**: nave selecionada flutuando suavemente no centro em céu estrelado calmo, botão `JOGAR` pulsante na zona do polegar, gavetas animadas (`Naves`, `Loja`, `Guia` e `Configurações` com opção **Rever Tutorial**).
- **Tutorial Interativo em 2 Camadas (`tutorialCompleted` + `seenTips`)**:
  - **Mini-Treino Interativo** (~25s, com botão *Pular*): ensina movimento/tiro automático, coleta de Estilhaços/Level-Up e desvio com Salto de Fase em *slow-motion*.
  - **Dicas Contextuais Únicas**: cartões curtos na primeira vez que você encontra Cápsulas Perdidas, Farol de Sincronização, primeira Ressonância Crítica e primeiro Chefe.
- **Codex de Aethel**: acessível pelo menu inicial e pela Pausa, com receitas visuais de Ressonância, legenda de Anomalia e aba **Arquivos**.
- **Clareza Visual & Ritmo Progressivo**: primeiros 45s focados em Ecos básicos, cenário escurecido durante o combate, perigos inimigos padronizados em **vermelho-magenta vibrante** (distintos de ciano/dourado do jogador) e números de dano agrupados.

## Novidades do Update 2.0

- **Ilustrações SVG Pré-Renderizadas em Offscreen Canvas (`SpriteAtlas`)**: 60fps estáveis com arte Sci-Fi Arcano / Cyber-Neon para naves, inimigos animados (*Swarmer*, *Tank*, *Dasher*, *Splitter*), chefes multi-partes com retrato animado (**Boss Banner** de 2.2s) e cartas de upgrade com raridade visual (*Comum*, *Raro*, *Épico*, *Ressonância* e *Overclock*).
- **Biomas Vivos com Parallax**: transição suave entre **Setor Abissal** (0–2min), **Forja Solar** (2–4min) e **Vazio Corrompido** (4min+ / Modo Infinito).
- **Ressonâncias Críticas (Evoluções)**:
  - *Prisma Múltiplo Nv.5 + Sobrecarga de Pulso* → **Tempestade de Plasma**
  - *Lâminas Orbitais Nv.5 + Vetor Magnético* → **Vórtice Serrilhado** (rastro de fogo)
  - *Raio em Cadeia Nv.5 + Lente Letal* → **Juízo Elétrico** (trovões celestes com stun)
  - *Pulso Supernova Nv.5 + Égide Regenerativa* → **Nova Sanguínea** (dreno de vida)
- **Níveis Infinitos (Overclock)** e **Modo Infinito com Nível de Corrupção** + Ecos **Elite** (*Vampírico*, *Explosivo*, *Veloz*).
- **Salto de Fase / Pulso EMP** (toque duplo rápido, botão `FASE` no canto inferior direito ou `Espaço`/`Shift`).
- **Eventos Dinâmicos de Mapa**: Farol de Sincronização (5s para pacote de suprimentos), Chuva de Colapso, Feixes de Colapso e Convergência de Ecos.
- **Cápsulas Perdidas**: derrubam **Ímã Quântico**, **Pulso de Expurgo**, **Nanorreparo** ou **Sobrecarga Neural (2x por 8s)**.
- **Hangar & Forja do Santuário**: 3 naves ilustradas (*Vanguard*, *Specter*, *Titan*), 5 melhorias permanentes até Nv.10 e sistema de **Ascensão (Prestígio)** compatível com o `localStorage` anterior (`vortex_meta_v1`).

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

O workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) publica automaticamente a cada push na branch `main`. O Service Worker (`vortex-pwa-v2.2.0`) força limpeza de caches antigos e atualização automática no celular.
