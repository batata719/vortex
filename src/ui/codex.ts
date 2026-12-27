import { getUpgradeIllustrationSvg } from '../art/cardsSvg.ts';
import { SPRITE_SVGS } from '../art/spritesSvg.ts';

interface EvolutionRecipeView {
  primaryId: string;
  primaryName: string;
  partnerId: string;
  partnerName: string;
  evoId: string;
  evoName: string;
  summary: string;
}

const EVOLUTION_VIEW: EvolutionRecipeView[] = [
  {
    primaryId: 'multishot',
    primaryName: 'Prisma Múltiplo',
    partnerId: 'firerate',
    partnerName: 'Sobrecarga',
    evoId: 'evo_plasma_storm',
    evoName: 'Tempestade de Plasma',
    summary: 'Rajada contínua e perfurante de alta cadência.',
  },
  {
    primaryId: 'orbitals',
    primaryName: 'Lâminas Orbitais',
    partnerId: 'magnet_speed',
    partnerName: 'Vetor Magnético',
    evoId: 'evo_serrated_vortex',
    evoName: 'Vórtice Serrilhado',
    summary: 'Serras gigantes que deixam rastros de plasma.',
  },
  {
    primaryId: 'lightning',
    primaryName: 'Raio em Cadeia',
    partnerId: 'crit_matrix',
    partnerName: 'Lente Letal',
    evoId: 'evo_electric_judgment',
    evoName: 'Juízo Elétrico',
    summary: 'Trovões celestes em área com dano crítico e stun.',
  },
  {
    primaryId: 'nova',
    primaryName: 'Pulso Supernova',
    partnerId: 'aegis_regen',
    partnerName: 'Égide',
    evoId: 'evo_blood_nova',
    evoName: 'Nova Sanguínea',
    summary: 'Explosões colossais que drenam vida dos inimigos.',
  },
];

const ENERGY_ZONE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
  <circle cx="32" cy="32" r="24" fill="rgba(34,255,168,0.14)" stroke="#00f0ff" stroke-width="3" stroke-dasharray="10 6"/>
  <circle cx="32" cy="32" r="17" fill="none" stroke="#22ffa8" stroke-width="3.5" stroke-dasharray="72 40"/>
  <polygon points="32,19 42,32 32,45 22,32" fill="#22ffa8"/>
</svg>`;

const DANGER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
  <circle cx="32" cy="32" r="24" fill="rgba(255,30,86,0.2)" stroke="#ff1e56" stroke-width="3.5"/>
  <path d="M32,18 V35" stroke="#fff0f5" stroke-width="5" stroke-linecap="round"/>
  <circle cx="32" cy="44" r="3.5" fill="#fff0f5"/>
</svg>`;

interface CodexLegendItem {
  name: string;
  desc: string;
  svg: string;
  accent?: string;
}

const WORLD_ITEMS: CodexLegendItem[] = [
  {
    name: 'Cristal / Cápsula',
    desc: 'Quebre no cenário para liberar itens especiais.',
    svg: SPRITE_SVGS.prop_crystal,
  },
  {
    name: 'Ímã Global',
    desc: 'Puxa todo o XP e Fragmentos espalhados no mapa.',
    svg: SPRITE_SVGS.powerup_magnet,
  },
  {
    name: 'Bomba Limpa-Tela',
    desc: 'Remove projéteis inimigos e causa explosão massiva.',
    svg: SPRITE_SVGS.powerup_bomb,
  },
  {
    name: 'Núcleo de Cura',
    desc: 'Recupera +45% da Vida Máxima imediatamente.',
    svg: SPRITE_SVGS.powerup_heal,
  },
  {
    name: 'Frenesi 2x',
    desc: 'Dobra o dano de todas as armas por 8 segundos.',
    svg: SPRITE_SVGS.powerup_frenzy,
  },
  {
    name: 'Zona de Energia',
    desc: 'Fique dentro por 5s para gerar um Baú garantido.',
    svg: ENERGY_ZONE_SVG,
    accent: '#22ffa8',
  },
  {
    name: 'Perigos Vermelhos',
    desc: 'Tiros, meteoros e lasers vermelhos sempre indicam perigo.',
    svg: DANGER_SVG,
    accent: '#ff3b6b',
  },
];

export function renderCodexEvolutions(container: HTMLElement): void {
  container.innerHTML = '';
  for (const row of EVOLUTION_VIEW) {
    const card = document.createElement('div');
    card.className = 'recipe-card';

    const chain = document.createElement('div');
    chain.className = 'recipe-chain';

    const left = makeMiniIcon(getUpgradeIllustrationSvg(row.primaryId), `${row.primaryName} Nv.5`);
    const plus = document.createElement('span');
    plus.className = 'recipe-op';
    plus.textContent = '+';

    const mid = makeMiniIcon(getUpgradeIllustrationSvg(row.partnerId), row.partnerName);
    const eq = document.createElement('span');
    eq.className = 'recipe-op';
    eq.textContent = '=';

    const result = makeMiniIcon(getUpgradeIllustrationSvg(row.evoId), row.evoName, true);

    chain.append(left, plus, mid, eq, result);

    const copy = document.createElement('div');
    copy.className = 'recipe-copy';
    const title = document.createElement('strong');
    title.className = 'recipe-title';
    title.textContent = row.evoName;
    const desc = document.createElement('p');
    desc.className = 'recipe-desc';
    desc.textContent = `${row.primaryName} Nv.5 + ${row.partnerName} · ${row.summary}`;
    copy.append(title, desc);

    card.append(chain, copy);
    container.appendChild(card);
  }
}

export function renderCodexWorld(container: HTMLElement): void {
  container.innerHTML = '';
  for (const item of WORLD_ITEMS) {
    const row = document.createElement('div');
    row.className = 'legend-row';

    const art = document.createElement('div');
    art.className = 'legend-icon';
    art.innerHTML = item.svg;

    const copy = document.createElement('div');
    copy.className = 'legend-copy';
    const name = document.createElement('strong');
    name.className = 'legend-name';
    if (item.accent) name.style.color = item.accent;
    name.textContent = item.name;
    const desc = document.createElement('span');
    desc.className = 'legend-desc';
    desc.textContent = item.desc;
    copy.append(name, desc);

    row.append(art, copy);
    container.appendChild(row);
  }
}

function makeMiniIcon(svg: string, title: string, isEvo = false): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = isEvo ? 'recipe-icon is-evo' : 'recipe-icon';
  wrap.title = title;
  wrap.innerHTML = svg;
  return wrap;
}

export function getTipIconSvg(
  key: 'crystal' | 'energy_zone' | 'evolution' | 'boss',
): string {
  if (key === 'crystal') return SPRITE_SVGS.prop_crystal;
  if (key === 'energy_zone') return ENERGY_ZONE_SVG;
  if (key === 'evolution') return getUpgradeIllustrationSvg('evo_plasma_storm');
  return DANGER_SVG;
}
