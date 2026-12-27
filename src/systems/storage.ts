import type { ArchiveId } from './lore.ts';

export type PermanentUpgradeId =
  | 'maxHp'
  | 'damage'
  | 'speed'
  | 'xpGain'
  | 'dashCooldown';

export type ShipId = 'vanguard' | 'specter' | 'titan';

export interface ShipDef {
  id: ShipId;
  name: string;
  tagline: string;
  originText: string;
  unlockCost: number;
  startingWeapon: 'multishot' | 'lightning' | 'orbitals';
  hpBonus: number;
  damageMult: number;
  speedMult: number;
  xpMult: number;
  critBonus: number;
  dashCooldownMult: number;
  startsWithShield: boolean;
  areaMult: number;
  passiveText: string;
}

export const SHIP_DEFS: ShipDef[] = [
  {
    id: 'vanguard',
    name: 'Vanguard',
    tagline: 'Prisma Múltiplo',
    originText: 'Batedor padrão da Malha de Aethel, equilibrado para projeção remota.',
    unlockCost: 0,
    startingWeapon: 'multishot',
    hpBonus: 0,
    damageMult: 1.1,
    speedMult: 1.0,
    xpMult: 1.1,
    critBonus: 0,
    dashCooldownMult: 1.0,
    startsWithShield: false,
    areaMult: 1.0,
    passiveText: '+10% Dano · +10% XP',
  },
  {
    id: 'specter',
    name: 'Specter',
    tagline: 'Raio em Cadeia',
    originText: 'Sonda furtiva de reconhecimento abissal com bobina de fase acelerada.',
    unlockCost: 65,
    startingWeapon: 'lightning',
    hpBonus: -10,
    damageMult: 1.04,
    speedMult: 1.14,
    xpMult: 1.0,
    critBonus: 0.15,
    dashCooldownMult: 0.8,
    startsWithShield: false,
    areaMult: 1.0,
    passiveText: '+15% Crít · +14% Vel · -20% Fase',
  },
  {
    id: 'titan',
    name: 'Titan',
    tagline: 'Lâminas + Escudo',
    originText: 'Chassi pesado de contenção construído para suportar forjas estelares.',
    unlockCost: 90,
    startingWeapon: 'orbitals',
    hpBonus: 35,
    damageMult: 1.05,
    speedMult: 0.96,
    xpMult: 1.0,
    critBonus: 0,
    dashCooldownMult: 1.0,
    startsWithShield: true,
    areaMult: 1.2,
    passiveText: '+35 HP · Escudo · +20% Área',
  },
];

export type TipId =
  | 'destructible_prop'
  | 'energy_zone'
  | 'weapon_evolution'
  | 'first_boss';

export interface MetaSaveData {
  fragments: number;
  bestTimeSec: number;
  bestScore: number;
  bestKills: number;
  muted: boolean;
  permanentUpgrades: Record<PermanentUpgradeId, number>;
  selectedShip: ShipId;
  unlockedShips: ShipId[];
  ascensionLevel: number;
  bossesDefeated: number;
  tutorialCompleted: boolean;
  seenTips: Partial<Record<TipId, boolean>>;
  unlockedArchives: ArchiveId[];
}

export interface PermanentUpgradeDef {
  id: PermanentUpgradeId;
  name: string;
  unitLabel: string;
  perLevelDesc: string;
  maxLevel: number;
}

export const PERMANENT_UPGRADE_COSTS = [
  10, 22, 38, 58, 85, 120, 165, 220, 290, 380,
];

export const PERMANENT_UPGRADES: PermanentUpgradeDef[] = [
  {
    id: 'maxHp',
    name: 'Chassi Reforçado',
    unitLabel: '+20 HP',
    perLevelDesc: 'Blindagem estrutural de projeção',
    maxLevel: 10,
  },
  {
    id: 'damage',
    name: 'Matriz Bélica',
    unitLabel: '+12%',
    perLevelDesc: 'Potência do sistema da A.R.I.A.',
    maxLevel: 10,
  },
  {
    id: 'speed',
    name: 'Vetores de Evasão',
    unitLabel: '+6%',
    perLevelDesc: 'Resposta motora na turbulência',
    maxLevel: 10,
  },
  {
    id: 'xpGain',
    name: 'Coletor de Dados',
    unitLabel: '+12%',
    perLevelDesc: 'Absorve mais Estilhaços de Dados',
    maxLevel: 10,
  },
  {
    id: 'dashCooldown',
    name: 'Bobina de Fase',
    unitLabel: '-7% CD',
    perLevelDesc: 'Recarga menor do Salto de Fase',
    maxLevel: 10,
  },
];

const STORAGE_KEY = 'vortex_meta_v1';

function createDefaultSave(): MetaSaveData {
  return {
    fragments: 0,
    bestTimeSec: 0,
    bestScore: 0,
    bestKills: 0,
    muted: false,
    permanentUpgrades: {
      maxHp: 0,
      damage: 0,
      speed: 0,
      xpGain: 0,
      dashCooldown: 0,
    },
    selectedShip: 'vanguard',
    unlockedShips: ['vanguard'],
    ascensionLevel: 0,
    bossesDefeated: 0,
    tutorialCompleted: false,
    seenTips: {},
    unlockedArchives: ['log_sanctuary'],
  };
}

export function getShipDef(id: ShipId): ShipDef {
  return SHIP_DEFS.find((s) => s.id === id) ?? SHIP_DEFS[0];
}

export class MetaStorage {
  private data: MetaSaveData;

  constructor() {
    this.data = this.load();
  }

  private load(): MetaSaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw) as Partial<MetaSaveData>;
      const fallback = createDefaultSave();

      const validShips: ShipId[] = ['vanguard', 'specter', 'titan'];
      const unlocked: ShipId[] = Array.isArray(parsed.unlockedShips)
        ? parsed.unlockedShips.filter((s): s is ShipId => validShips.includes(s as ShipId))
        : ['vanguard'];
      if (!unlocked.includes('vanguard')) unlocked.unshift('vanguard');

      const sel: ShipId =
        parsed.selectedShip && unlocked.includes(parsed.selectedShip)
          ? parsed.selectedShip
          : 'vanguard';

      const bestTimeSec = Number.isFinite(parsed.bestTimeSec) ? Math.max(0, Math.floor(parsed.bestTimeSec!)) : 0;
      const bestKills = Number.isFinite(parsed.bestKills) ? Math.max(0, Math.floor(parsed.bestKills!)) : 0;

      // Returning players with progress skip forced basic training (can replay via Settings)
      const tutorialCompleted =
        typeof parsed.tutorialCompleted === 'boolean'
          ? parsed.tutorialCompleted
          : bestTimeSec > 0 || bestKills > 0;

      const validTips: TipId[] = [
        'destructible_prop',
        'energy_zone',
        'weapon_evolution',
        'first_boss',
      ];
      const seenTips: Partial<Record<TipId, boolean>> = {};
      if (parsed.seenTips && typeof parsed.seenTips === 'object') {
        for (const id of validTips) {
          if (parsed.seenTips[id] === true) seenTips[id] = true;
        }
      }

      const validArchives: ArchiveId[] = [
        'log_sanctuary',
        'log_abyssal',
        'log_capsules',
        'log_arconte',
        'log_solar',
        'log_resonance',
        'log_hangar',
        'log_corrupted',
      ];
      const unlockedArchives: ArchiveId[] = Array.isArray(parsed.unlockedArchives)
        ? parsed.unlockedArchives.filter((a): a is ArchiveId =>
            validArchives.includes(a as ArchiveId),
          )
        : [];
      const addArch = (id: ArchiveId): void => {
        if (!unlockedArchives.includes(id)) unlockedArchives.push(id);
      };
      addArch('log_sanctuary');
      if (bestTimeSec > 0 || bestKills > 0) addArch('log_abyssal');
      if (bestTimeSec >= 120) addArch('log_solar');
      if (bestTimeSec >= 240) addArch('log_corrupted');
      const bossesDefeated = Number.isFinite(parsed.bossesDefeated)
        ? Math.max(0, Math.floor(parsed.bossesDefeated!))
        : 0;
      if (bossesDefeated >= 1) addArch('log_arconte');
      if (unlocked.length > 1) addArch('log_hangar');

      return {
        fragments: Number.isFinite(parsed.fragments) ? Math.max(0, Math.floor(parsed.fragments!)) : 0,
        bestTimeSec,
        bestScore: Number.isFinite(parsed.bestScore) ? Math.max(0, Math.floor(parsed.bestScore!)) : 0,
        bestKills,
        muted: Boolean(parsed.muted),
        permanentUpgrades: {
          maxHp: this.clampLevel(parsed.permanentUpgrades?.maxHp ?? fallback.permanentUpgrades.maxHp),
          damage: this.clampLevel(parsed.permanentUpgrades?.damage ?? fallback.permanentUpgrades.damage),
          speed: this.clampLevel(parsed.permanentUpgrades?.speed ?? fallback.permanentUpgrades.speed),
          xpGain: this.clampLevel(parsed.permanentUpgrades?.xpGain ?? fallback.permanentUpgrades.xpGain),
          dashCooldown: this.clampLevel(
            parsed.permanentUpgrades?.dashCooldown ?? fallback.permanentUpgrades.dashCooldown,
          ),
        },
        selectedShip: sel,
        unlockedShips: Array.from(new Set(unlocked)),
        ascensionLevel: Number.isFinite(parsed.ascensionLevel)
          ? Math.max(0, Math.floor(parsed.ascensionLevel!))
          : 0,
        bossesDefeated,
        tutorialCompleted,
        seenTips,
        unlockedArchives,
      };
    } catch {
      return createDefaultSave();
    }
  }

  private clampLevel(v: unknown): number {
    if (typeof v !== 'number' || !Number.isFinite(v)) return 0;
    return Math.max(0, Math.min(PERMANENT_UPGRADE_COSTS.length, Math.floor(v)));
  }

  private save(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore quota/privacy errors
    }
  }

  public getData(): MetaSaveData {
    return this.data;
  }

  public setMuted(muted: boolean): void {
    this.data.muted = muted;
    this.save();
  }

  public addFragments(amount: number): void {
    if (amount <= 0) return;
    this.data.fragments += Math.floor(amount);
    this.save();
  }

  public isTutorialCompleted(): boolean {
    return this.data.tutorialCompleted;
  }

  public completeTutorial(): void {
    if (this.data.tutorialCompleted) return;
    this.data.tutorialCompleted = true;
    this.save();
  }

  public hasSeenTip(id: TipId): boolean {
    return Boolean(this.data.seenTips[id]);
  }

  public markTipSeen(id: TipId): void {
    if (this.data.seenTips[id]) return;
    this.data.seenTips[id] = true;
    this.save();
  }

  public resetTutorial(): void {
    this.data.tutorialCompleted = false;
    this.data.seenTips = {};
    this.save();
  }

  public getFragmentMultiplier(): number {
    return 1 + this.data.ascensionLevel * 0.25;
  }

  public getUpgradeCost(id: PermanentUpgradeId): number | null {
    const level = this.data.permanentUpgrades[id];
    if (level >= PERMANENT_UPGRADE_COSTS.length) return null;
    return PERMANENT_UPGRADE_COSTS[level];
  }

  public buyUpgrade(id: PermanentUpgradeId): boolean {
    const cost = this.getUpgradeCost(id);
    if (cost === null || this.data.fragments < cost) return false;
    this.data.fragments -= cost;
    this.data.permanentUpgrades[id] += 1;
    this.save();
    return true;
  }

  public isShipUnlocked(id: ShipId): boolean {
    return this.data.unlockedShips.includes(id);
  }

  public isArchiveUnlocked(id: ArchiveId): boolean {
    return this.data.unlockedArchives.includes(id);
  }

  public unlockArchive(id: ArchiveId): boolean {
    if (this.data.unlockedArchives.includes(id)) return false;
    this.data.unlockedArchives.push(id);
    this.save();
    return true;
  }

  public selectOrBuyShip(id: ShipId): { changed: boolean; bought: boolean } {
    if (this.isShipUnlocked(id)) {
      if (this.data.selectedShip === id) return { changed: false, bought: false };
      this.data.selectedShip = id;
      this.save();
      return { changed: true, bought: false };
    }
    const def = getShipDef(id);
    if (this.data.fragments < def.unlockCost) return { changed: false, bought: false };
    this.data.fragments -= def.unlockCost;
    this.data.unlockedShips.push(id);
    this.data.selectedShip = id;
    if (!this.data.unlockedArchives.includes('log_hangar')) {
      this.data.unlockedArchives.push('log_hangar');
    }
    this.save();
    return { changed: true, bought: true };
  }

  public getTotalUpgradeLevels(): number {
    const u = this.data.permanentUpgrades;
    return u.maxHp + u.damage + u.speed + u.xpGain + u.dashCooldown;
  }

  public getAscensionCost(): number {
    return 120 + this.data.ascensionLevel * 100;
  }

  public canAscend(): boolean {
    return (
      this.getTotalUpgradeLevels() >= 5 &&
      this.data.fragments >= this.getAscensionCost()
    );
  }

  public ascend(): boolean {
    if (!this.canAscend()) return false;
    this.data.fragments -= this.getAscensionCost();
    this.data.ascensionLevel += 1;
    this.data.permanentUpgrades = {
      maxHp: 0,
      damage: 0,
      speed: 0,
      xpGain: 0,
      dashCooldown: 0,
    };
    this.save();
    return true;
  }

  public recordRun(params: {
    timeSec: number;
    score: number;
    kills: number;
    fragmentsEarned: number;
    bossesDefeatedInRun?: number;
  }): boolean {
    let newRecord = false;
    const roundedTime = Math.floor(params.timeSec);
    const roundedScore = Math.floor(params.score);

    if (roundedTime > this.data.bestTimeSec) {
      this.data.bestTimeSec = roundedTime;
      newRecord = true;
    }
    if (roundedScore > this.data.bestScore) {
      this.data.bestScore = roundedScore;
      newRecord = true;
    }
    if (params.kills > this.data.bestKills) {
      this.data.bestKills = params.kills;
      newRecord = true;
    }
    if (params.bossesDefeatedInRun && params.bossesDefeatedInRun > 0) {
      this.data.bossesDefeated += params.bossesDefeatedInRun;
    }

    this.data.fragments += Math.max(0, Math.floor(params.fragmentsEarned));
    this.save();
    return newRecord;
  }

  public getStartingStats(): {
    ship: ShipDef;
    maxHp: number;
    damage: number;
    moveSpeed: number;
    xpMultiplier: number;
    critBonus: number;
    dashMaxCooldown: number;
    areaMultiplier: number;
    startsWithShield: boolean;
    fragmentMultiplier: number;
  } {
    const u = this.data.permanentUpgrades;
    const ship = getShipDef(this.data.selectedShip);
    const asc = this.data.ascensionLevel;
    const ascDamage = 1 + asc * 0.15;
    const ascHp = 1 + asc * 0.15;

    const baseHp = (100 + u.maxHp * 20 + ship.hpBonus) * ascHp;
    const baseDamage = 20 * (1 + u.damage * 0.12) * ship.damageMult * ascDamage;
    const moveSpeed = 235 * (1 + u.speed * 0.06) * ship.speedMult;
    const xpMultiplier = (1 + u.xpGain * 0.12) * ship.xpMult;
    const shopDashMult = Math.max(0.36, 1 - u.dashCooldown * 0.07);
    const dashMaxCooldown = Math.max(1.4, 4.5 * shopDashMult * ship.dashCooldownMult);

    return {
      ship,
      maxHp: Math.round(Math.max(70, baseHp)),
      damage: baseDamage,
      moveSpeed,
      xpMultiplier,
      critBonus: ship.critBonus,
      dashMaxCooldown,
      areaMultiplier: ship.areaMult,
      startsWithShield: ship.startsWithShield,
      fragmentMultiplier: this.getFragmentMultiplier(),
    };
  }
}
