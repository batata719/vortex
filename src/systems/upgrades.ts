import type { Player } from '../entities/player.ts';

export type UpgradeId =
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

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  symbol: string;
  accent: string;
  maxRank: number;
  getDescription: (nextRank: number) => string;
  apply: (player: Player) => void;
}

export const UPGRADE_POOL: UpgradeDef[] = [
  {
    id: 'multishot',
    name: 'Prisma Múltiplo',
    symbol: '✦',
    accent: '#00f0ff',
    maxRank: 5,
    getDescription: () => '+1 projétil simultâneo em leque',
    apply: (p) => {
      p.projectileCount += 1;
    },
  },
  {
    id: 'firerate',
    name: 'Sobrecarga de Pulso',
    symbol: '»',
    accent: '#22ffa8',
    maxRank: 6,
    getDescription: () => '+22% cadência de tiro automático',
    apply: (p) => {
      p.fireRate *= 1.22;
    },
  },
  {
    id: 'orbitals',
    name: 'Lâminas Orbitais',
    symbol: '◈',
    accent: '#22ffa8',
    maxRank: 6,
    getDescription: (nextRank) =>
      nextRank === 1
        ? 'Invoca 2 lâminas giratórias ao redor'
        : '+1 lâmina orbital e +15% dano',
    apply: (p) => {
      if (p.orbitalCount === 0) {
        p.orbitalCount = 2;
      } else {
        p.orbitalCount += 1;
        p.orbitalDamageMult += 0.15;
      }
      p.orbitalRadius = Math.min(92, p.orbitalRadius + 3);
    },
  },
  {
    id: 'lightning',
    name: 'Raio em Cadeia',
    symbol: 'ϟ',
    accent: '#00f0ff',
    maxRank: 5,
    getDescription: (nextRank) =>
      nextRank === 1
        ? 'Dispara arco elétrico em até 3 inimigos'
        : '+1 salto elétrico e mais dano',
    apply: (p) => {
      p.lightningLevel += 1;
      p.lightningTimer = Math.min(p.lightningTimer, 0.35);
    },
  },
  {
    id: 'nova',
    name: 'Pulso Supernova',
    symbol: '◎',
    accent: '#ff7a1a',
    maxRank: 5,
    getDescription: (nextRank) =>
      nextRank === 1
        ? 'Explosão periódica em área com recuo'
        : '+25% raio/dano e recarga menor',
    apply: (p) => {
      p.novaLevel += 1;
      p.novaTimer = Math.min(p.novaTimer, 0.45);
    },
  },
  {
    id: 'magnet_speed',
    name: 'Vetor Magnético',
    symbol: '⇄',
    accent: '#22ffa8',
    maxRank: 5,
    getDescription: () => '+10% velocidade e +38% alcance do imã',
    apply: (p) => {
      p.moveSpeed *= 1.1;
      p.pickupRadius = Math.min(290, p.pickupRadius * 1.38);
    },
  },
  {
    id: 'aegis_regen',
    name: 'Égide Regenerativa',
    symbol: '⛨',
    accent: '#00f0ff',
    maxRank: 5,
    getDescription: (nextRank) =>
      nextRank === 1
        ? 'Escudo recarregável + 2 HP/s'
        : '+25 vida máxima, cura e +1.8 HP/s',
    apply: (p) => {
      const firstUnlock = p.shieldMax === 0;
      if (firstUnlock) {
        p.shieldMax = 1;
        p.shield = 1;
      } else {
        p.shieldRegenDelay = Math.max(2.6, p.shieldRegenDelay - 0.65);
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
    symbol: '⌖',
    accent: '#ffb800',
    maxRank: 5,
    getDescription: () => '+12% chance crítica e +0.35x dano',
    apply: (p) => {
      p.critChance = Math.min(0.8, p.critChance + 0.12);
      p.critMultiplier += 0.35;
    },
  },
  {
    id: 'pierce_power',
    name: 'Lança Cinética',
    symbol: '➤',
    accent: '#00f0ff',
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
    symbol: '⬡',
    accent: '#ffb800',
    maxRank: 6,
    getDescription: () => '+28% dano base e maior empurrão',
    apply: (p) => {
      p.baseDamage *= 1.28;
      p.knockbackForce += 38;
    },
  },
];

export function pickRandomUpgrades(
  ranks: Partial<Record<UpgradeId, number>>,
  count = 3,
): UpgradeDef[] {
  const available = UPGRADE_POOL.filter((def) => (ranks[def.id] ?? 0) < def.maxRank);
  const pool = [...available];
  const chosen: UpgradeDef[] = [];

  while (chosen.length < count && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    chosen.push(pool[idx]);
    pool.splice(idx, 1);
  }

  return chosen;
}
