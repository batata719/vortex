import type { Player } from '../entities/player.ts';

export type BaseUpgradeId =
  | 'multishot'
  | 'firerate'
  | 'orbitals'
  | 'lightning'
  | 'nova'
  | 'magnet_speed'
  | 'aegis_regen'
  | 'crit_matrix'
  | 'pierce_power'
  | 'heavy_caliber';

export type EvolutionId =
  | 'evo_plasma_storm'
  | 'evo_serrated_vortex'
  | 'evo_electric_judgment'
  | 'evo_blood_nova';

export type OverclockId =
  | 'oc_damage'
  | 'oc_haste'
  | 'oc_mend_blast'
  | 'oc_fortune';

export type UpgradeId = BaseUpgradeId | EvolutionId | OverclockId;

export type CardRarity = 'common' | 'rare' | 'epic' | 'evolution' | 'overclock';

export interface UpgradeContext {
  triggerScreenBlast: () => void;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  rarity: CardRarity;
  maxRank: number;
  synergyHint?: string;
  getDescription: (nextRank: number) => string;
  apply: (player: Player, ctx: UpgradeContext) => void;
}

export const UPGRADE_POOL: UpgradeDef[] = [
  {
    id: 'multishot',
    name: 'Prisma Múltiplo',
    rarity: 'rare',
    maxRank: 5,
    synergyHint: 'Evolui c/ Sobrecarga de Pulso',
    getDescription: () => '+1 projétil simultâneo em leque',
    apply: (p) => {
      p.projectileCount += 1;
    },
  },
  {
    id: 'firerate',
    name: 'Sobrecarga de Pulso',
    rarity: 'common',
    maxRank: 6,
    synergyHint: 'Sinergia: Prisma Múltiplo',
    getDescription: () => '+22% cadência de tiro automático',
    apply: (p) => {
      p.fireRate *= 1.22;
    },
  },
  {
    id: 'orbitals',
    name: 'Lâminas Orbitais',
    rarity: 'rare',
    maxRank: 5,
    synergyHint: 'Evolui c/ Vetor Magnético',
    getDescription: (nextRank) =>
      nextRank === 1
        ? 'Invoca 2 lâminas giratórias ao redor'
        : '+1 lâmina orbital e +18% dano',
    apply: (p) => {
      if (p.orbitalCount === 0) {
        p.orbitalCount = 2;
      } else {
        p.orbitalCount += 1;
        p.orbitalDamageMult += 0.18;
      }
      p.orbitalRadius = Math.min(96, p.orbitalRadius + 3);
    },
  },
  {
    id: 'lightning',
    name: 'Raio em Cadeia',
    rarity: 'epic',
    maxRank: 5,
    synergyHint: 'Evolui c/ Lente Letal',
    getDescription: (nextRank) =>
      nextRank === 1
        ? 'Arco elétrico salta em até 3 inimigos'
        : '+1 salto elétrico e mais dano',
    apply: (p) => {
      p.lightningLevel += 1;
      p.lightningTimer = Math.min(p.lightningTimer, 0.35);
    },
  },
  {
    id: 'nova',
    name: 'Pulso Supernova',
    rarity: 'epic',
    maxRank: 5,
    synergyHint: 'Evolui c/ Égide Regenerativa',
    getDescription: (nextRank) =>
      nextRank === 1
        ? 'Explosão periódica em área com recuo'
        : '+24% raio/dano e recarga menor',
    apply: (p) => {
      p.novaLevel += 1;
      p.novaTimer = Math.min(p.novaTimer, 0.45);
    },
  },
  {
    id: 'magnet_speed',
    name: 'Vetor Magnético',
    rarity: 'common',
    maxRank: 5,
    synergyHint: 'Sinergia: Lâminas Orbitais',
    getDescription: () => '+10% velocidade e +38% alcance do imã',
    apply: (p) => {
      p.moveSpeed *= 1.1;
      p.pickupRadius = Math.min(310, p.pickupRadius * 1.38);
    },
  },
  {
    id: 'aegis_regen',
    name: 'Égide Regenerativa',
    rarity: 'rare',
    maxRank: 5,
    synergyHint: 'Sinergia: Pulso Supernova',
    getDescription: (nextRank) =>
      nextRank === 1
        ? 'Escudo recarregável + 2 HP/s'
        : '+25 HP máx, cura e +1.8 HP/s',
    apply: (p) => {
      const firstUnlock = p.shieldMax === 0;
      if (firstUnlock) {
        p.shieldMax = 1;
        p.shield = 1;
      } else {
        p.shieldRegenDelay = Math.max(2.5, p.shieldRegenDelay - 0.65);
        p.shield = p.shieldMax;
      }
      p.maxHp += 25;
      p.hp = Math.min(p.maxHp, p.hp + 35);
      p.regenPerSec += firstUnlock ? 2.0 : 1.8;
    },
  },
  {
    id: 'crit_matrix',
    name: 'Lente Letal',
    rarity: 'rare',
    maxRank: 5,
    synergyHint: 'Sinergia: Raio em Cadeia',
    getDescription: () => '+12% chance crítica e +0.35x dano',
    apply: (p) => {
      p.critChance = Math.min(0.85, p.critChance + 0.12);
      p.critMultiplier += 0.35;
    },
  },
  {
    id: 'pierce_power',
    name: 'Lança Cinética',
    rarity: 'common',
    maxRank: 5,
    getDescription: () => '+1 perfuração e +14% dano',
    apply: (p) => {
      p.projectilePierce += 1;
      p.baseDamage *= 1.14;
    },
  },
  {
    id: 'heavy_caliber',
    name: 'Calibre Pesado',
    rarity: 'common',
    maxRank: 6,
    getDescription: () => '+28% dano base e maior empurrão',
    apply: (p) => {
      p.baseDamage *= 1.28;
      p.knockbackForce += 38;
    },
  },
];

interface EvolutionRecipe {
  def: UpgradeDef;
  primary: BaseUpgradeId;
  partner: BaseUpgradeId;
}

export const EVOLUTION_RECIPES: EvolutionRecipe[] = [
  {
    primary: 'multishot',
    partner: 'firerate',
    def: {
      id: 'evo_plasma_storm',
      name: 'Tempestade de Plasma',
      rarity: 'evolution',
      maxRank: 1,
      synergyHint: 'RESSONÂNCIA: Prisma + Sobrecarga',
      getDescription: () =>
        'Protótipo instável: rajada contínua e perfurante de plasma',
      apply: (p) => {
        p.evoPlasmaStorm = true;
        p.fireRate *= 1.48;
        p.projectilePierce = Math.max(p.projectilePierce + 3, 4);
        p.baseDamage *= 1.22;
      },
    },
  },
  {
    primary: 'orbitals',
    partner: 'magnet_speed',
    def: {
      id: 'evo_serrated_vortex',
      name: 'Vórtice Serrilhado',
      rarity: 'evolution',
      maxRank: 1,
      synergyHint: 'RESSONÂNCIA: Lâminas + Vetor',
      getDescription: () =>
        'Protótipo instável: serras gigantes deixam rastro de plasma',
      apply: (p) => {
        p.evoSerratedVortex = true;
        p.orbitalCount = Math.max(p.orbitalCount, 5);
        p.orbitalDamageMult *= 1.55;
        p.orbitalRadius = Math.max(p.orbitalRadius, 92);
      },
    },
  },
  {
    primary: 'lightning',
    partner: 'crit_matrix',
    def: {
      id: 'evo_electric_judgment',
      name: 'Juízo Elétrico',
      rarity: 'evolution',
      maxRank: 1,
      synergyHint: 'RESSONÂNCIA: Raio + Lente Letal',
      getDescription: () =>
        'Protótipo instável: trovões celestes em área com crítico e stun',
      apply: (p) => {
        p.evoElectricJudgment = true;
        p.critChance = Math.min(0.9, p.critChance + 0.1);
        p.lightningTimer = Math.min(p.lightningTimer, 0.3);
      },
    },
  },
  {
    primary: 'nova',
    partner: 'aegis_regen',
    def: {
      id: 'evo_blood_nova',
      name: 'Nova Sanguínea',
      rarity: 'evolution',
      maxRank: 1,
      synergyHint: 'RESSONÂNCIA: Supernova + Égide',
      getDescription: () =>
        'Protótipo instável: explosões que drenam energia dos Ecos',
      apply: (p) => {
        p.evoBloodNova = true;
        p.shieldMax = Math.max(p.shieldMax, 1);
        p.shield = p.shieldMax;
        p.novaTimer = Math.min(p.novaTimer, 0.4);
      },
    },
  },
];

export const OVERCLOCK_POOL: UpgradeDef[] = [
  {
    id: 'oc_damage',
    name: 'Overclock Bélico',
    rarity: 'overclock',
    maxRank: 999,
    synergyHint: 'LIMITADOR DESATIVADO',
    getDescription: () => '+18% potência nas armas autônomas da A.R.I.A.',
    apply: (p) => {
      p.baseDamage *= 1.18;
    },
  },
  {
    id: 'oc_haste',
    name: 'Overclock de Ciclo',
    rarity: 'overclock',
    maxRank: 999,
    synergyHint: 'LIMITADOR DESATIVADO',
    getDescription: () => '+15% cadência e -10% recarga do Salto de Fase',
    apply: (p) => {
      p.fireRate *= 1.15;
      p.dashMaxCooldown = Math.max(1.1, p.dashMaxCooldown * 0.9);
    },
  },
  {
    id: 'oc_mend_blast',
    name: 'Sobrecarga Vital',
    rarity: 'overclock',
    maxRank: 999,
    synergyHint: 'LIMITADOR DESATIVADO',
    getDescription: () => 'Restaura 100% do chassi, escudo e limpa rupturas',
    apply: (p, ctx) => {
      p.hp = p.maxHp;
      if (p.shieldMax > 0) p.shield = p.shieldMax;
      ctx.triggerScreenBlast();
    },
  },
  {
    id: 'oc_fortune',
    name: 'Extração Quântica',
    rarity: 'overclock',
    maxRank: 999,
    synergyHint: 'LIMITADOR DESATIVADO',
    getDescription: () => '+15 Fragmentos de Núcleo e +20% alcance do coletor',
    apply: (p) => {
      p.runFragments += 15;
      p.pickupRadius = Math.min(380, p.pickupRadius * 1.2);
    },
  },
];

const ALL_DEFS_MAP = new Map<UpgradeId, UpgradeDef>();
for (const d of UPGRADE_POOL) ALL_DEFS_MAP.set(d.id, d);
for (const r of EVOLUTION_RECIPES) ALL_DEFS_MAP.set(r.def.id, r.def);
for (const o of OVERCLOCK_POOL) ALL_DEFS_MAP.set(o.id, o);

export function getUpgradeDef(id: UpgradeId): UpgradeDef | undefined {
  return ALL_DEFS_MAP.get(id);
}

export function getAvailableEvolutions(
  ranks: Partial<Record<UpgradeId, number>>,
): UpgradeDef[] {
  const ready: UpgradeDef[] = [];
  for (const recipe of EVOLUTION_RECIPES) {
    const alreadyOwned = (ranks[recipe.def.id] ?? 0) > 0;
    if (alreadyOwned) continue;
    const primaryRank = ranks[recipe.primary] ?? 0;
    const partnerRank = ranks[recipe.partner] ?? 0;
    if (primaryRank >= 5 && partnerRank >= 1) {
      ready.push(recipe.def);
    }
  }
  return ready;
}

export function pickRandomUpgrades(
  ranks: Partial<Record<UpgradeId, number>>,
  count = 3,
): UpgradeDef[] {
  const chosen: UpgradeDef[] = [];

  // Prioritize unlocked Weapon Evolutions first!
  const readyEvolutions = getAvailableEvolutions(ranks);
  for (const evo of readyEvolutions) {
    if (chosen.length >= count) break;
    chosen.push(evo);
  }

  // Fill remaining slots with available regular upgrades
  const regularPool = UPGRADE_POOL.filter(
    (def) => (ranks[def.id] ?? 0) < def.maxRank,
  );
  const shuffledRegular = [...regularPool];
  while (chosen.length < count && shuffledRegular.length > 0) {
    const idx = Math.floor(Math.random() * shuffledRegular.length);
    chosen.push(shuffledRegular[idx]);
    shuffledRegular.splice(idx, 1);
  }

  // Infinite Overclock cards fill any remaining slots so level-ups never run dry
  const overclockCopy = [...OVERCLOCK_POOL];
  while (chosen.length < count && overclockCopy.length > 0) {
    const idx = Math.floor(Math.random() * overclockCopy.length);
    chosen.push(overclockCopy[idx]);
    overclockCopy.splice(idx, 1);
  }

  return chosen;
}
