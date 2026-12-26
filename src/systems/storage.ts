export type PermanentUpgradeId = 'maxHp' | 'damage' | 'speed' | 'xpGain';

export interface MetaSaveData {
  fragments: number;
  bestTimeSec: number;
  bestScore: number;
  bestKills: number;
  muted: boolean;
  permanentUpgrades: Record<PermanentUpgradeId, number>;
}

export interface PermanentUpgradeDef {
  id: PermanentUpgradeId;
  name: string;
  unitLabel: string;
  perLevelDesc: string;
  maxLevel: number;
}

export const PERMANENT_UPGRADE_COSTS = [10, 22, 38, 58, 85, 120, 165, 220];

export const PERMANENT_UPGRADES: PermanentUpgradeDef[] = [
  {
    id: 'maxHp',
    name: 'Vida Máxima',
    unitLabel: '+20 HP',
    perLevelDesc: 'Aumenta a resistência inicial',
    maxLevel: 8,
  },
  {
    id: 'damage',
    name: 'Dano Base',
    unitLabel: '+12%',
    perLevelDesc: 'Amplifica todas as armas',
    maxLevel: 8,
  },
  {
    id: 'speed',
    name: 'Velocidade',
    unitLabel: '+6%',
    perLevelDesc: 'Desvie com mais agilidade',
    maxLevel: 8,
  },
  {
    id: 'xpGain',
    name: 'Ganho de XP',
    unitLabel: '+12%',
    perLevelDesc: 'Suba de nível mais rápido',
    maxLevel: 8,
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
    },
  };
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
      return {
        fragments: Number.isFinite(parsed.fragments) ? Math.max(0, Math.floor(parsed.fragments!)) : 0,
        bestTimeSec: Number.isFinite(parsed.bestTimeSec) ? Math.max(0, Math.floor(parsed.bestTimeSec!)) : 0,
        bestScore: Number.isFinite(parsed.bestScore) ? Math.max(0, Math.floor(parsed.bestScore!)) : 0,
        bestKills: Number.isFinite(parsed.bestKills) ? Math.max(0, Math.floor(parsed.bestKills!)) : 0,
        muted: Boolean(parsed.muted),
        permanentUpgrades: {
          maxHp: this.clampLevel(parsed.permanentUpgrades?.maxHp ?? fallback.permanentUpgrades.maxHp),
          damage: this.clampLevel(parsed.permanentUpgrades?.damage ?? fallback.permanentUpgrades.damage),
          speed: this.clampLevel(parsed.permanentUpgrades?.speed ?? fallback.permanentUpgrades.speed),
          xpGain: this.clampLevel(parsed.permanentUpgrades?.xpGain ?? fallback.permanentUpgrades.xpGain),
        },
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
      // Ignore quota/privacy mode errors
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

  public recordRun(params: {
    timeSec: number;
    score: number;
    kills: number;
    fragmentsEarned: number;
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

    this.data.fragments += Math.max(0, Math.floor(params.fragmentsEarned));
    this.save();
    return newRecord;
  }

  public getStartingStats(): {
    maxHp: number;
    damage: number;
    moveSpeed: number;
    xpMultiplier: number;
  } {
    const u = this.data.permanentUpgrades;
    return {
      maxHp: 100 + u.maxHp * 20,
      damage: 20 * (1 + u.damage * 0.12),
      moveSpeed: 235 * (1 + u.speed * 0.06),
      xpMultiplier: 1 + u.xpGain * 0.12,
    };
  }
}
