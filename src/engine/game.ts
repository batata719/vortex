import type { AriaMood } from '../art/ariaSvg.ts';
import { SpriteAtlas } from '../art/atlas.ts';
import { BiomeRenderer } from '../art/biomes.ts';
import type { SoundEngine } from '../audio/sound.ts';
import { createEnemy, renderEnemy, updateEnemy, type Enemy } from '../entities/enemy.ts';
import {
  renderEffects,
  spawnBurst,
  updateEffects,
  type FloatingText,
  type LightningArc,
  type Particle,
  type ShockwaveRing,
} from '../entities/particle.ts';
import { renderPickup, type Pickup } from '../entities/pickup.ts';
import { Player } from '../entities/player.ts';
import { renderProjectile, type Projectile } from '../entities/projectile.ts';
import {
  applyDamageToEnemy,
  damagePlayer,
  resolveEnemySeparation,
  updateProjectilesAndCollisions,
  type CollisionCallbacks,
} from '../systems/collision.ts';
import { WorldEventSystem, type EventCallbacks } from '../systems/events.ts';
import { ARIA_LINES, BIOME_ARIA_LINES, getBossAriaLines } from '../systems/lore.ts';
import { WaveSpawner } from '../systems/spawner.ts';
import type { MetaStorage, TipId } from '../systems/storage.ts';
import {
  getUpgradeDef,
  pickRandomUpgrades,
  type UpgradeDef,
  type UpgradeId,
} from '../systems/upgrades.ts';
import { updateWeapons } from '../systems/weapons.ts';
import { Camera } from './camera.ts';
import type { CanvasViewport } from './canvas.ts';
import { InputController } from './input.ts';
import { clamp, distSq, WORLD_HALF_SIZE } from './math.ts';

export type GameState =
  | 'MENU'
  | 'PLAYING'
  | 'LEVEL_UP'
  | 'PAUSED'
  | 'TIP'
  | 'VICTORY'
  | 'GAME_OVER';

export type TrainingStep =
  | 'none'
  | 'neural_sync'
  | 'move_shoot'
  | 'collect_xp'
  | 'dash_dodge';

export interface TutorialPrompt {
  step: number;
  total: number;
  text: string;
  mood?: AriaMood;
}

export interface ContextualTipPayload {
  id: TipId;
  title: string;
  text: string;
  iconKey: 'crystal' | 'energy_zone' | 'evolution' | 'boss';
  mood: AriaMood;
}

export interface AriaTransmissionPayload {
  text: string;
  mood: AriaMood;
  durationMs?: number;
}

export interface LayerBannerPayload {
  layerLabel: string;
  name: string;
  accent: string;
}

export interface HudSnapshot {
  level: number;
  xp: number;
  xpToNext: number;
  hp: number;
  maxHp: number;
  hasShield: boolean;
  elapsedSec: number;
  kills: number;
  runFragments: number;
  biomeName: string;
  biomeAccent: string;
  corruptionLevel: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  dashHighlight: boolean;
  frenzyRemaining: number;
  activeEventLabel: string | null;
  boss: { name: string; hp: number; maxHp: number } | null;
}

export interface RunSummary {
  timeSec: number;
  score: number;
  kills: number;
  fragmentsEarned: number;
  isNewRecord: boolean;
  victory?: boolean;
}

export interface BossIntroInfo {
  name: string;
  subtitle: string;
  tier: number;
}

export interface GameHooks {
  onStateChange: (state: GameState, context?: { reason?: string }) => void;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onToast: (message: string) => void;
  onAriaTransmission: (payload: AriaTransmissionPayload | null) => void;
  onLayerBanner: (payload: LayerBannerPayload) => void;
  onNeuralSync: (active: boolean, text?: string) => void;
  onBossIntro: (info: BossIntroInfo) => void;
  onTutorialUpdate: (prompt: TutorialPrompt | null) => void;
  onOpenTip: (tip: ContextualTipPayload) => void;
  onOpenUpgradePicker: (
    options: UpgradeDef[],
    source: 'level' | 'chest',
    ranks: Partial<Record<UpgradeId, number>>,
    flags: { isTutorialLevelUp: boolean; showEvolutionTip: boolean },
  ) => void;
  onVictory: (summary: RunSummary) => void;
  onGameOver: (summary: RunSummary) => void;
  onMuteChanged: (muted: boolean) => void;
}

interface TrainingHazard {
  x: number;
  y: number;
  radius: number;
  pulse: number;
}

export class GameEngine {
  private readonly viewport: CanvasViewport;
  private readonly storage: MetaStorage;
  private readonly sound: SoundEngine;
  private readonly hooks: GameHooks;

  private readonly atlas = new SpriteAtlas();
  private readonly biomes = new BiomeRenderer();
  private readonly camera = new Camera();
  private readonly input: InputController;
  private readonly player = new Player();
  private readonly spawner = new WaveSpawner();
  private readonly events = new WorldEventSystem();

  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private pickups: Pickup[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private rings: ShockwaveRing[] = [];
  private lightningArcs: LightningArc[] = [];

  private state: GameState = 'MENU';
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedSec = 0;
  private ambientSec = 0;
  private hitstopTimer = 0;
  private slowMoTimer = 0;
  private hudSyncTimer = 0;

  private infiniteMode = false;
  private corruptionLevel = 0;
  private infiniteStartedAt = 0;
  private mainBossDefeated = false;
  private bossesDefeatedInRun = 0;

  // Interactive Launch Calibration state
  private trainingStep: TrainingStep = 'none';
  private neuralSyncTimer = 0;
  private trainingMovedDist = 0;
  private trainingHazard: TrainingHazard | null = null;
  private bossTipDelayTimer = 0;

  private readonly showcaseMode: boolean;
  private showcaseBossPending = false;

  private upgradeRanks: Partial<Record<UpgradeId, number>> = {};
  private pendingUpgradeQueue: Array<'level' | 'chest'> = [];
  private activeUpgradeOptions: UpgradeDef[] = [];

  private readonly collisionCallbacks: CollisionCallbacks;
  private readonly eventCallbacks: EventCallbacks;

  constructor(
    viewport: CanvasViewport,
    storage: MetaStorage,
    sound: SoundEngine,
    hooks: GameHooks,
  ) {
    this.viewport = viewport;
    this.storage = storage;
    this.sound = sound;
    this.hooks = hooks;

    this.showcaseMode =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('showcase') === '2';

    this.input = new InputController(viewport, {
      onFirstGesture: () => this.sound.unlock(),
      onPauseRequest: () => {
        if (this.state === 'PLAYING') {
          this.pause('Pausado manualmente');
        } else if (this.state === 'PAUSED') {
          this.resume();
        }
      },
      onAutoPause: () => {
        if (this.state === 'PLAYING') {
          this.pause('Pausado automaticamente ao sair da aba');
        }
      },
      onToggleMute: () => {
        const muted = this.sound.toggleMute();
        this.storage.setMuted(muted);
        this.hooks.onMuteChanged(muted);
      },
      onPointerReleaseSlowMo: () => {
        if (this.trainingStep === 'none') {
          this.slowMoTimer = 0.3;
        }
      },
      onDashRequest: () => {
        this.triggerDash();
      },
    });

    this.collisionCallbacks = {
      onHitSound: (isCrit) => this.sound.playHit(isCrit),
      onKillSound: () => this.sound.playEnemyKill(),
      onBossExplosion: (boss) => {
        this.bossesDefeatedInRun += 1;
        this.storage.unlockArchive('log_arconte');
        const bossLines = getBossAriaLines(boss.bossTier);
        this.sound.playBossExplosion();
        this.sound.playAriaComms(bossLines.defeat.mood);
        if (boss.isMainBoss && !this.mainBossDefeated && !this.infiniteMode) {
          this.mainBossDefeated = true;
          this.storage.unlockArchive('log_corrupted');
          this.hooks.onToast('NÚCLEO DO VÓRTICE CONTIDO!');
          this.hooks.onAriaTransmission({ ...bossLines.defeat, durationMs: 4600 });
          this.openVictoryScreen();
        } else {
          this.hooks.onToast('ECO CHEFE SILENCIADO · SUPRIMENTOS!');
          this.hooks.onAriaTransmission({ ...bossLines.defeat, durationMs: 4200 });
        }
      },
      onXpPickup: () => this.sound.playXpPickup(),
      onFragmentPickup: () => this.sound.playFragmentPickup(),
      onChestPickup: () => {
        this.sound.playLevelUp();
        this.hooks.onToast('PACOTE DE SUPRIMENTOS COLETADO!');
        this.pendingUpgradeQueue.push('chest');
      },
      onPowerupPickup: (label) => {
        this.sound.playPowerup();
        this.hooks.onToast(label);
      },
      onScreenBomb: () => this.triggerScreenBlast(),
      onPlayerHurt: (shieldAbsorbed) => {
        if (shieldAbsorbed) this.sound.playShieldBreak();
        else this.sound.playPlayerHurt();
      },
      onPlayerDeath: () => this.handleGameOver(),
      onLevelUp: () => {
        this.sound.playLevelUp();
        this.pendingUpgradeQueue.push('level');
      },
      onCameraShake: (intensity, duration) => this.camera.addShake(intensity, duration),
      onHitstop: (durationSec) => {
        this.hitstopTimer = Math.max(this.hitstopTimer, durationSec);
      },
    };

    this.eventCallbacks = {
      onDamageEnemy: (enemy, rawDamage, kx, ky, kp) => {
        applyDamageToEnemy(
          enemy,
          rawDamage,
          kx,
          ky,
          kp,
          this.player,
          this.enemies,
          this.pickups,
          this.particles,
          this.floatingTexts,
          this.rings,
          this.events,
          this.elapsedSec,
          this.corruptionLevel,
          this.collisionCallbacks,
        );
      },
      onDamagePlayer: (damage) => {
        damagePlayer(
          this.player,
          damage,
          this.particles,
          this.rings,
          this.collisionCallbacks,
        );
      },
      onEventAlert: (label) => {
        this.sound.playEventAlert();
        this.hooks.onToast(label);
        if (label.includes('SINAL SINCRONIZADO')) {
          this.storage.unlockArchive('log_capsules');
          this.hooks.onAriaTransmission({ ...ARIA_LINES.beaconReady, durationMs: 4200 });
          this.sound.playAriaComms(ARIA_LINES.beaconReady.mood);
        }
      },
      onPropBreak: () => {
        this.sound.playPropBreak();
        this.storage.unlockArchive('log_capsules');
      },
      onCameraShake: (intensity, duration) => this.camera.addShake(intensity, duration),
      onNovaSound: () => this.sound.playNova(),
    };

    void this.atlas.init();
    this.startLoop();
  }

  public getState(): GameState {
    return this.state;
  }

  public isTrainingActive(): boolean {
    return this.trainingStep !== 'none';
  }

  public triggerDash(): void {
    if (this.state !== 'PLAYING') return;
    const move = this.input.getMoveVector();
    if (!this.player.triggerDash(move.x, move.y)) return;

    this.sound.playDash();
    this.camera.addShake(5.5, 0.16);
    spawnBurst(this.particles, this.player.x, this.player.y, '#00f0ff', 16, 70, 220);
    this.rings.push({
      x: this.player.x,
      y: this.player.y,
      radius: 12,
      maxRadius: 155,
      color: '#00f0ff',
      life: 0.32,
      maxLife: 0.32,
      lineWidth: 6,
    });

    const empSq = 170 * 170;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (p.isEnemy && distSq(p.x, p.y, this.player.x, this.player.y) <= empSq) {
        spawnBurst(this.particles, p.x, p.y, '#00f0ff', 3, 20, 80);
        this.projectiles.splice(i, 1);
      }
    }
    for (const e of this.enemies) {
      if (distSq(e.x, e.y, this.player.x, this.player.y) <= empSq) {
        const dx = e.x - this.player.x;
        const dy = e.y - this.player.y;
        const len = Math.hypot(dx, dy) || 1;
        e.knockVx += (dx / len) * 280 * (1 - e.knockResist);
        e.knockVy += (dy / len) * 280 * (1 - e.knockResist);
      }
    }

    // Complete Step 3 of interactive Launch Calibration on Phase Jump!
    if (this.trainingStep === 'dash_dodge') {
      this.finishTraining('Calibração completa · Mergulho ativo!');
    }
  }

  public skipTutorial(): void {
    if (this.trainingStep === 'none') return;
    this.sound.playSoftTap();
    this.finishTraining('Calibração pulada · Boa descida!');
  }

  private finishTraining(toastMessage: string): void {
    this.trainingStep = 'none';
    this.neuralSyncTimer = 0;
    this.trainingHazard = null;
    this.trainingMovedDist = 0;
    this.storage.completeTutorial();
    this.hooks.onNeuralSync(false);
    this.hooks.onTutorialUpdate(null);

    // Begin clean real match
    this.enemies = [];
    this.projectiles = [];
    this.elapsedSec = 0;
    this.bossTipDelayTimer = 0;
    this.player.hp = this.player.maxHp;
    if (this.player.shieldMax > 0) this.player.shield = this.player.shieldMax;
    this.spawner.reset();
    this.events.reset();

    this.storage.unlockArchive('log_abyssal');
    this.hooks.onLayerBanner({
      layerLabel: BIOME_ARIA_LINES.abyssal.layerLabel,
      name: 'SETOR ABISSAL',
      accent: '#00f0ff',
    });
    this.hooks.onAriaTransmission({ ...ARIA_LINES.calibDone, durationMs: 4400 });
    this.sound.playEvolution();
    this.sound.playAriaComms(ARIA_LINES.calibDone.mood);
    this.hooks.onToast(toastMessage);
    this.emitHud();
  }

  public dismissTip(): void {
    if (this.state !== 'TIP') return;
    this.sound.unlock();
    this.sound.playSoftTap();
    this.state = 'PLAYING';
    this.input.setEnabled(true);
    this.lastTimestamp = performance.now();
    this.hooks.onStateChange(this.state);
    this.emitHud();
  }

  public triggerScreenBlast(): void {
    this.sound.playNova();
    this.camera.addShake(15, 0.42);
    this.rings.push({
      x: this.player.x,
      y: this.player.y,
      radius: 20,
      maxRadius: 520,
      color: '#ffe066',
      life: 0.55,
      maxLife: 0.55,
      lineWidth: 12,
    });

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      if (this.projectiles[i].isEnemy) this.projectiles.splice(i, 1);
    }

    const blastDamage = this.player.getEffectiveDamage() * 8;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      applyDamageToEnemy(
        e,
        e.type === 'boss' ? blastDamage * 0.45 : Math.max(blastDamage, e.maxHp),
        0,
        0,
        240,
        this.player,
        this.enemies,
        this.pickups,
        this.particles,
        this.floatingTexts,
        this.rings,
        this.events,
        this.elapsedSec,
        this.corruptionLevel,
        this.collisionCallbacks,
        true,
      );
    }
  }

  public getBuildSummary(): Array<{ name: string; rank: number; rarity: string }> {
    const list: Array<{ name: string; rank: number; rarity: string }> = [];
    for (const [key, rank] of Object.entries(this.upgradeRanks)) {
      if (!rank || rank <= 0) continue;
      const def = getUpgradeDef(key as UpgradeId);
      if (def) list.push({ name: def.name, rank, rarity: def.rarity });
    }
    return list;
  }

  public startRun(forceTutorial = false): void {
    this.sound.unlock();
    this.sound.playSoftTap();

    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.particles = [];
    this.floatingTexts = [];
    this.rings = [];
    this.lightningArcs = [];
    this.upgradeRanks = {};
    this.pendingUpgradeQueue = [];
    this.activeUpgradeOptions = [];

    this.elapsedSec = 0;
    this.hitstopTimer = 0;
    this.slowMoTimer = 0;
    this.hudSyncTimer = 0;
    this.infiniteMode = false;
    this.corruptionLevel = 0;
    this.infiniteStartedAt = 0;
    this.mainBossDefeated = false;
    this.bossesDefeatedInRun = 0;
    this.bossTipDelayTimer = 0;
    this.neuralSyncTimer = 0;
    this.trainingHazard = null;
    this.trainingMovedDist = 0;
    this.showcaseBossPending = this.showcaseMode;

    this.hooks.onNeuralSync(false);
    this.hooks.onAriaTransmission(null);

    const startStats = this.storage.getStartingStats();
    this.player.reset(startStats);
    this.spawner.reset();
    this.events.reset();
    this.biomes.reset();
    this.camera.reset(0, 0);

    const sigDef = getUpgradeDef(startStats.ship.startingWeapon);
    if (sigDef) {
      sigDef.apply(this.player, { triggerScreenBlast: () => this.triggerScreenBlast() });
      this.upgradeRanks[sigDef.id] = 1;
    }

    if (this.showcaseMode) {
      this.trainingStep = 'none';
      this.hooks.onTutorialUpdate(null);
      this.player.level = 6;
      this.upgradeRanks.multishot = 5;
      this.player.projectileCount = 5;
      this.upgradeRanks.firerate = 1;
      this.player.fireRate *= 1.22;
      this.events.spawnShowcaseScene(0, 0);
      this.pendingUpgradeQueue.push('level');
    } else if (forceTutorial || !this.storage.isTutorialCompleted()) {
      this.beginTraining();
    } else {
      this.trainingStep = 'none';
      this.hooks.onTutorialUpdate(null);
      this.storage.unlockArchive('log_abyssal');
      this.hooks.onLayerBanner({
        layerLabel: BIOME_ARIA_LINES.abyssal.layerLabel,
        name: 'SETOR ABISSAL',
        accent: '#00f0ff',
      });
      this.hooks.onAriaTransmission({ ...BIOME_ARIA_LINES.abyssal.line, durationMs: 4400 });
      this.sound.playAriaComms(BIOME_ARIA_LINES.abyssal.line.mood);
    }

    this.state = 'PLAYING';
    this.input.setEnabled(true);
    this.hooks.onStateChange(this.state);
    this.emitHud();

    if (this.showcaseMode) {
      this.openNextUpgradePicker();
    }
  }

  private beginTraining(): void {
    this.trainingStep = 'neural_sync';
    this.neuralSyncTimer = 2.0;
    this.trainingMovedDist = 0;
    this.trainingHazard = null;
    // Guarantee clean level-up from the 2 calibration drones' Estilhaços
    this.player.xp = 0;
    this.player.xpToNext = 18;

    this.hooks.onTutorialUpdate(null);
    this.hooks.onNeuralSync(true, ARIA_LINES.syncOpening.text);
    this.sound.playAriaComms(ARIA_LINES.syncOpening.mood);
  }

  private spawnCalibrationDrones(): void {
    this.trainingStep = 'move_shoot';
    this.neuralSyncTimer = 0;
    this.hooks.onNeuralSync(false);

    const d1 = createEnemy('swarmer', this.player.x - 120, this.player.y - 145, 1);
    d1.speed = 38;
    d1.hp = 24;
    d1.maxHp = 24;
    d1.damage = 4;
    d1.xpValue = 12;
    d1.fragmentChance = 0.5;

    const d2 = createEnemy('swarmer', this.player.x + 120, this.player.y - 145, 1);
    d2.speed = 38;
    d2.hp = 24;
    d2.maxHp = 24;
    d2.damage = 4;
    d2.xpValue = 12;
    d2.fragmentChance = 0.5;

    this.enemies.push(d1, d2);

    this.hooks.onTutorialUpdate({
      step: 1,
      total: 3,
      text: ARIA_LINES.calibStep1.text,
      mood: ARIA_LINES.calibStep1.mood,
    });
    this.sound.playAriaComms(ARIA_LINES.calibStep1.mood);
  }

  public enterInfiniteMode(): void {
    if (this.state !== 'VICTORY') return;
    this.sound.unlock();
    this.sound.playEvolution();
    this.infiniteMode = true;
    this.corruptionLevel = 1;
    this.infiniteStartedAt = this.elapsedSec;
    this.player.hp = this.player.maxHp;
    if (this.player.shieldMax > 0) this.player.shield = this.player.shieldMax;
    this.state = 'PLAYING';
    this.input.setEnabled(true);
    this.lastTimestamp = performance.now();
    this.hooks.onStateChange(this.state);
    this.hooks.onToast('MODO INFINITO · CORRUPÇÃO NV 1');
    this.hooks.onAriaTransmission({
      text: 'Modo Infinito ativo. Os limitadores de segurança foram desligados!',
      mood: 'alert',
      durationMs: 4500,
    });
    this.sound.playAriaComms('alert');
    this.emitHud();
  }

  public claimVictoryAndExit(): void {
    this.persistRun(true);
    this.returnToMenu();
  }

  public pause(reason = 'Toque para retornar à anomalia'): void {
    if (this.state !== 'PLAYING') return;
    this.state = 'PAUSED';
    this.input.setEnabled(false);
    this.hooks.onStateChange(this.state, { reason });
  }

  public resume(): void {
    if (this.state !== 'PAUSED') return;
    this.sound.unlock();
    this.sound.playSoftTap();
    this.state = 'PLAYING';
    this.input.setEnabled(true);
    this.lastTimestamp = performance.now();
    this.hooks.onStateChange(this.state);
  }

  public returnToMenu(): void {
    this.sound.playSoftTap();
    this.state = 'MENU';
    this.trainingStep = 'none';
    this.neuralSyncTimer = 0;
    this.trainingHazard = null;
    this.hooks.onNeuralSync(false);
    this.hooks.onAriaTransmission(null);
    this.hooks.onTutorialUpdate(null);
    this.input.setEnabled(false);
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.particles = [];
    this.floatingTexts = [];
    this.rings = [];
    this.lightningArcs = [];
    this.events.reset();
    this.hooks.onStateChange(this.state);
  }

  public selectUpgrade(upgradeId: UpgradeId): void {
    if (this.state !== 'LEVEL_UP') return;
    const def = this.activeUpgradeOptions.find((u) => u.id === upgradeId);
    if (!def) return;

    this.sound.unlock();
    if (def.rarity === 'evolution') {
      this.storage.unlockArchive('log_resonance');
      this.sound.playEvolution();
      this.camera.addShake(11, 0.35);
      this.hooks.onToast(`RESSONÂNCIA: ${def.name.toUpperCase()}!`);
      this.hooks.onAriaTransmission({ ...ARIA_LINES.resonanceCreated, durationMs: 4600 });
      this.sound.playAriaComms(ARIA_LINES.resonanceCreated.mood);
      this.rings.push({
        x: this.player.x,
        y: this.player.y,
        radius: 14,
        maxRadius: 210,
        color: '#ffe066',
        life: 0.5,
        maxLife: 0.5,
        lineWidth: 9,
      });
    } else if (def.rarity === 'overclock') {
      this.sound.playBuyUpgrade();
      this.hooks.onAriaTransmission({ ...ARIA_LINES.overclockApplied, durationMs: 3800 });
      this.sound.playAriaComms(ARIA_LINES.overclockApplied.mood);
    } else {
      this.sound.playBuyUpgrade();
    }

    def.apply(this.player, { triggerScreenBlast: () => this.triggerScreenBlast() });
    this.upgradeRanks[def.id] = (this.upgradeRanks[def.id] ?? 0) + 1;
    this.activeUpgradeOptions = [];

    if (this.pendingUpgradeQueue.length > 0) {
      this.openNextUpgradePicker();
      return;
    }

    // Advance from Calibration Level-Up (Step 2) straight into Phase Jump Lesson (Step 3)
    if (this.trainingStep === 'collect_xp') {
      this.trainingStep = 'dash_dodge';
      this.player.dashCooldown = 0;
      this.trainingHazard = {
        x: this.player.x,
        y: this.player.y,
        radius: 96,
        pulse: 0,
      };
      this.hooks.onTutorialUpdate({
        step: 3,
        total: 3,
        text: ARIA_LINES.calibStep3.text,
        mood: ARIA_LINES.calibStep3.mood,
      });
      this.sound.playAriaComms(ARIA_LINES.calibStep3.mood);
    }

    this.state = 'PLAYING';
    this.input.setEnabled(true);
    this.lastTimestamp = performance.now();
    this.hooks.onStateChange(this.state);
    this.emitHud();
  }

  private openNextUpgradePicker(): void {
    const source = this.pendingUpgradeQueue.shift();
    if (!source) return;
    const options = pickRandomUpgrades(this.upgradeRanks, 3);
    this.activeUpgradeOptions = options;

    const hasEvo = options.some((o) => o.rarity === 'evolution');
    let showEvolutionTip = false;
    if (hasEvo && !this.showcaseMode && !this.storage.hasSeenTip('weapon_evolution')) {
      this.storage.markTipSeen('weapon_evolution');
      showEvolutionTip = true;
    }

    this.state = 'LEVEL_UP';
    this.input.setEnabled(false);
    this.hooks.onStateChange(this.state);
    this.hooks.onOpenUpgradePicker(options, source, this.upgradeRanks, {
      isTutorialLevelUp: this.trainingStep === 'collect_xp',
      showEvolutionTip,
    });
  }

  private openContextualTip(tip: ContextualTipPayload): void {
    if (this.state !== 'PLAYING' || this.showcaseMode || this.trainingStep !== 'none') return;
    if (this.storage.hasSeenTip(tip.id)) return;
    this.storage.markTipSeen(tip.id);
    this.sound.playTipChime();
    this.sound.playAriaComms(tip.mood);
    this.state = 'TIP';
    this.input.setEnabled(false);
    this.hooks.onStateChange(this.state);
    this.hooks.onOpenTip(tip);
  }

  private checkContextualTips(dt: number): void {
    if (this.trainingStep !== 'none' || this.showcaseMode || this.state !== 'PLAYING') return;

    // 1. Destructible Lost Capsule/Crystal seen on screen
    if (!this.storage.hasSeenTip('destructible_prop') && this.events.props.length > 0) {
      const camX = this.camera.getOffsetX(this.viewport.width);
      const camY = this.camera.getOffsetY(this.viewport.height);
      const visibleProp = this.events.props.find((p) =>
        this.isVisible(p.x, p.y, camX, camY, this.viewport.width, this.viewport.height, -12),
      );
      if (visibleProp) {
        this.openContextualTip({
          id: 'destructible_prop',
          title: 'Cápsula Perdida',
          text: 'Expedições antigas deixaram módulos de emergência aqui. Quebre para coletar!',
          iconKey: 'crystal',
          mood: 'calm',
        });
        return;
      }
    }

    // 2. First Synchronization Beacon
    if (!this.storage.hasSeenTip('energy_zone') && this.events.energyZone) {
      this.openContextualTip({
        id: 'energy_zone',
        title: 'Farol de Sincronização',
        text: 'Mantenha a nave dentro do círculo por 5s para religar o sinal e liberar suprimentos.',
        iconKey: 'energy_zone',
        mood: 'alert',
      });
      return;
    }

    // 3. First Boss (after intro banner fades)
    if (this.bossTipDelayTimer > 0) {
      this.bossTipDelayTimer -= dt;
      if (this.bossTipDelayTimer <= 0 && !this.storage.hasSeenTip('first_boss')) {
        this.openContextualTip({
          id: 'first_boss',
          title: 'Eco de Classe Chefe',
          text: 'Cuidado com os padrões vermelhos! Use o Salto de Fase para atravessar o impacto.',
          iconKey: 'boss',
          mood: 'danger',
        });
      }
    }
  }

  private openVictoryScreen(): void {
    this.state = 'VICTORY';
    this.input.setEnabled(false);
    const summary = this.buildRunSummary(false);
    this.hooks.onStateChange(this.state);
    this.hooks.onVictory({ ...summary, victory: true });
  }

  private buildRunSummary(save: boolean): RunSummary {
    const survivalBonus = Math.floor(this.elapsedSec / 18);
    const killBonus = Math.floor(this.player.kills / 12);
    const totalFragments = Math.round(
      (this.player.runFragments + survivalBonus + killBonus) *
        (this.infiniteMode ? 1 + this.corruptionLevel * 0.15 : 1),
    );
    const finalScore = Math.round(
      this.player.score + this.elapsedSec * 5 + this.player.level * 25,
    );

    const isNewRecord =
      save && !this.showcaseMode
        ? this.storage.recordRun({
            timeSec: this.elapsedSec,
            score: finalScore,
            kills: this.player.kills,
            fragmentsEarned: totalFragments,
            bossesDefeatedInRun: this.bossesDefeatedInRun,
          })
        : false;

    return {
      timeSec: this.elapsedSec,
      score: finalScore,
      kills: this.player.kills,
      fragmentsEarned: totalFragments,
      isNewRecord,
    };
  }

  private persistRun(victory: boolean): RunSummary {
    const summary = this.buildRunSummary(true);
    return { ...summary, victory };
  }

  private handleGameOver(): void {
    if (this.state === 'GAME_OVER') return;
    this.state = 'GAME_OVER';
    this.trainingStep = 'none';
    this.neuralSyncTimer = 0;
    this.trainingHazard = null;
    this.hooks.onNeuralSync(false);
    this.hooks.onAriaTransmission(null);
    this.hooks.onTutorialUpdate(null);
    this.input.setEnabled(false);
    const summary = this.persistRun(false);
    this.hooks.onStateChange(this.state);
    this.hooks.onGameOver(summary);
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number): void => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
      this.lastTimestamp = now;

      this.ambientSec += rawDt;

      if (this.state === 'PLAYING') {
        this.updatePlaying(rawDt);
      }

      this.render();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private updatePlaying(realDt: number): void {
    if (this.trainingStep === 'neural_sync') {
      this.neuralSyncTimer -= realDt;
      this.camera.update(
        this.player.x,
        this.player.y,
        realDt,
        this.viewport.width,
        this.viewport.height,
        realDt,
      );
      if (this.neuralSyncTimer <= 0) {
        this.spawnCalibrationDrones();
      }
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= realDt;
      this.camera.update(
        this.player.x,
        this.player.y,
        0,
        this.viewport.width,
        this.viewport.height,
        realDt,
      );
      return;
    }

    let timeScale = 1;
    if (this.trainingStep === 'dash_dodge') {
      timeScale = 0.42;
      if (this.trainingHazard) {
        this.trainingHazard.pulse += realDt * 6;
      }
    } else if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - realDt);
      const t = 1 - this.slowMoTimer / 0.3;
      timeScale = 0.4 + 0.6 * (t * t);
    }

    const dt = realDt * timeScale;
    const isTraining = this.trainingStep !== 'none';

    if (!isTraining) {
      this.elapsedSec += dt;
    }

    if (this.infiniteMode) {
      const nextCorr = 1 + Math.floor((this.elapsedSec - this.infiniteStartedAt) / 45);
      if (nextCorr > this.corruptionLevel) {
        this.corruptionLevel = nextCorr;
        this.sound.playEventAlert();
        this.hooks.onToast(`CORRUPÇÃO SUBIU PARA NV ${this.corruptionLevel}!`);
      }
    }

    const biomeChange = this.biomes.update(this.elapsedSec, this.infiniteMode, dt);
    if (biomeChange && !isTraining) {
      const bInfo = BIOME_ARIA_LINES[biomeChange.id];
      if (biomeChange.id === 'solar') this.storage.unlockArchive('log_solar');
      else if (biomeChange.id === 'corrupted') this.storage.unlockArchive('log_corrupted');
      else this.storage.unlockArchive('log_abyssal');

      this.hooks.onLayerBanner({
        layerLabel: bInfo.layerLabel,
        name: biomeChange.name,
        accent: biomeChange.accent,
      });
      this.hooks.onAriaTransmission({ ...bInfo.line, durationMs: 4600 });
      this.sound.playAriaComms(bInfo.line.mood);
    }

    const move = this.input.getMoveVector();
    const prevX = this.player.x;
    const prevY = this.player.y;
    this.player.update(move.x, move.y, dt);
    if (this.trainingStep === 'move_shoot') {
      this.trainingMovedDist += Math.hypot(this.player.x - prevX, this.player.y - prevY);
    }

    // Only spawn real waves/events when NOT inside Mini-Training
    if (!isTraining) {
      if (this.showcaseBossPending && this.elapsedSec >= 3.2) {
        this.showcaseBossPending = false;
        this.spawner.spawnBossNow(
          this.player.x,
          this.player.y,
          this.enemies,
          this.viewport.width,
          this.viewport.height,
          (boss) => this.handleBossSpawned(boss),
          3,
        );
      }

      this.spawner.update(
        this.elapsedSec,
        dt,
        this.player.x,
        this.player.y,
        this.enemies,
        this.viewport.width,
        this.viewport.height,
        this.infiniteMode,
        this.corruptionLevel,
        (boss) => this.handleBossSpawned(boss),
      );
    }

    for (const enemy of this.enemies) {
      updateEnemy(enemy, this.player.x, this.player.y, dt, {
        onDashWarn: () => this.sound.playDashWarn(),
        onBossAttack: (attack) => {
          for (let i = 0; i < attack.count; i++) {
            const a = attack.angleOffset + (i * Math.PI * 2) / attack.count;
            this.projectiles.push({
              x: attack.x + Math.cos(a) * 34,
              y: attack.y + Math.sin(a) * 34,
              prevX: attack.x,
              prevY: attack.y,
              vx: Math.cos(a) * attack.speed,
              vy: Math.sin(a) * attack.speed,
              radius: 6.5,
              damage: attack.damage,
              isEnemy: true,
              life: 4.6,
              pierceLeft: 0,
              hitIds: new Set<number>(),
              color: '#ff1e56',
            });
          }
          this.camera.addShake(4.5, 0.16);
        },
      });
    }

    resolveEnemySeparation(this.enemies, dt);

    if (!isTraining) {
      this.events.update(
        this.player,
        this.enemies,
        this.pickups,
        this.particles,
        this.rings,
        this.elapsedSec,
        dt,
        this.eventCallbacks,
      );
    }

    updateWeapons(
      this.player,
      this.enemies,
      this.events.props,
      this.events.fireZones,
      this.projectiles,
      this.rings,
      this.lightningArcs,
      dt,
      {
        onDamageEnemy: (enemy, rawDamage, kx, ky, kp, forceCrit) => {
          applyDamageToEnemy(
            enemy,
            rawDamage,
            kx,
            ky,
            kp,
            this.player,
            this.enemies,
            this.pickups,
            this.particles,
            this.floatingTexts,
            this.rings,
            this.events,
            this.elapsedSec,
            this.corruptionLevel,
            this.collisionCallbacks,
            forceCrit,
          );
        },
        onHealPlayer: (amount) => {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + amount);
        },
        onShootSound: () => this.sound.playShoot(),
        onLightningSound: () => this.sound.playLightning(),
        onThunderSound: () => this.sound.playThunder(),
        onNovaSound: () => this.sound.playNova(),
        onCameraShake: (intensity, duration) => this.camera.addShake(intensity, duration),
      },
    );

    updateProjectilesAndCollisions(
      this.player,
      this.enemies,
      this.projectiles,
      this.pickups,
      this.particles,
      this.floatingTexts,
      this.rings,
      this.events,
      this.eventCallbacks,
      this.elapsedSec,
      this.corruptionLevel,
      dt,
      this.collisionCallbacks,
    );

    // Training Step transitions
    if (this.trainingStep === 'move_shoot') {
      if (this.trainingMovedDist >= 28 && this.enemies.length === 0) {
        this.trainingStep = 'collect_xp';
        this.hooks.onTutorialUpdate({
          step: 2,
          total: 3,
          text: ARIA_LINES.calibStep2.text,
          mood: ARIA_LINES.calibStep2.mood,
        });
        this.sound.playAriaComms(ARIA_LINES.calibStep2.mood);
      }
    }

    if (
      this.trainingStep === 'collect_xp' &&
      this.pendingUpgradeQueue.length === 0 &&
      this.pickups.filter((p) => p.kind === 'xp').length === 0
    ) {
      const needed = Math.max(12, Math.ceil(this.player.xpToNext - this.player.xp));
      this.pickups.push({
        kind: 'xp',
        x: this.player.x,
        y: this.player.y - 90,
        vx: 0,
        vy: 0,
        value: needed,
        magnetized: false,
        age: 0,
        life: 999,
      });
    }

    updateEffects(
      this.particles,
      this.floatingTexts,
      this.rings,
      this.lightningArcs,
      dt,
    );

    this.camera.update(
      this.player.x,
      this.player.y,
      dt,
      this.viewport.width,
      this.viewport.height,
      realDt,
    );

    if (this.state === 'PLAYING' && this.pendingUpgradeQueue.length > 0) {
      this.openNextUpgradePicker();
      return;
    }

    // Trigger one-time contextual tips during real gameplay
    this.checkContextualTips(realDt);

    this.hudSyncTimer += realDt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private handleBossSpawned(boss: Enemy): void {
    const lines = getBossAriaLines(boss.bossTier);
    this.sound.playBossSpawn();
    this.sound.playAriaComms(lines.spawn.mood);
    this.camera.addShake(11, 0.4);
    this.hooks.onBossIntro({
      name: boss.name ?? 'CHEFE',
      subtitle: boss.subtitle ?? 'Ameaça Detectada',
      tier: boss.bossTier,
    });
    this.hooks.onAriaTransmission({ ...lines.spawn, durationMs: 4800 });
    if (!this.showcaseMode && !this.storage.hasSeenTip('first_boss')) {
      this.bossTipDelayTimer = 2.4;
    }
  }

  private emitHud(): void {
    const activeBoss = this.enemies.find((e) => e.type === 'boss') ?? null;
    const biome = this.biomes.getCurrentBiome(this.elapsedSec, this.infiniteMode);
    this.hooks.onHudUpdate({
      level: this.player.level,
      xp: this.player.xp,
      xpToNext: this.player.xpToNext,
      hp: Math.ceil(this.player.hp),
      maxHp: Math.round(this.player.maxHp),
      hasShield: this.player.shield > 0,
      elapsedSec: this.elapsedSec,
      kills: this.player.kills,
      runFragments: this.player.runFragments,
      biomeName: this.trainingStep !== 'none' ? 'CALIBRAÇÃO' : biome.name,
      biomeAccent: this.trainingStep !== 'none' ? '#00e8ff' : biome.accent,
      corruptionLevel: this.corruptionLevel,
      dashCooldown: this.player.dashCooldown,
      dashMaxCooldown: this.player.dashMaxCooldown,
      dashHighlight: this.trainingStep === 'dash_dodge',
      frenzyRemaining: this.player.frenzyTimer,
      activeEventLabel: this.events.getActiveEventLabel(),
      boss: activeBoss
        ? {
            name: activeBoss.name ?? 'CHEFE',
            hp: Math.max(0, Math.ceil(activeBoss.hp)),
            maxHp: Math.ceil(activeBoss.maxHp),
          }
        : null,
    });
  }

  private render(): void {
    const ctx = this.viewport.ctx;
    const w = this.viewport.width;
    const h = this.viewport.height;

    const camOffsetX = this.camera.getOffsetX(w);
    const camOffsetY = this.camera.getOffsetY(h);

    this.biomes.render(
      ctx,
      this.camera.x,
      this.camera.y,
      w,
      h,
      this.ambientSec,
      this.state === 'MENU',
    );

    if (this.state === 'MENU') {
      this.renderSanctuaryScene(ctx, w, h);
      return;
    }

    const biome = this.biomes.getCurrentBiome(this.elapsedSec, this.infiniteMode);

    ctx.save();
    ctx.translate(-camOffsetX, -camOffsetY);

    ctx.strokeStyle = biome.borderColor;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(
      -WORLD_HALF_SIZE,
      -WORLD_HALF_SIZE,
      WORLD_HALF_SIZE * 2,
      WORLD_HALF_SIZE * 2,
    );
    ctx.strokeStyle = 'rgba(255, 30, 86, 0.14)';
    ctx.lineWidth = 20;
    ctx.strokeRect(
      -WORLD_HALF_SIZE - 10,
      -WORLD_HALF_SIZE - 10,
      (WORLD_HALF_SIZE + 10) * 2,
      (WORLD_HALF_SIZE + 10) * 2,
    );

    this.events.render(ctx, this.atlas, this.elapsedSec);

    // Training non-lethal red zone telegraph (Step 3 Dash lesson)
    if (this.trainingHazard) {
      const th = this.trainingHazard;
      const pulse = 0.5 + 0.5 * Math.sin(th.pulse);
      ctx.save();
      ctx.strokeStyle = '#ff1e56';
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(th.x, th.y, th.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = `rgba(255, 30, 86, ${0.14 + pulse * 0.22})`;
      ctx.fill();
      ctx.restore();
    }

    // Soft guiding arrows toward XP crystals in Training Step 2
    if (this.trainingStep === 'collect_xp') {
      for (const item of this.pickups) {
        if (item.kind !== 'xp') continue;
        const dx = item.x - this.player.x;
        const dy = item.y - this.player.y;
        const d = Math.hypot(dx, dy);
        if (d > 28) {
          const ang = Math.atan2(dy, dx);
          const ax = this.player.x + Math.cos(ang) * 44;
          const ay = this.player.y + Math.sin(ang) * 44;
          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(ang);
          ctx.fillStyle = '#22ffa8';
          ctx.beginPath();
          ctx.moveTo(10, 0);
          ctx.lineTo(-6, -6);
          ctx.lineTo(-3, 0);
          ctx.lineTo(-6, 6);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }

    for (const item of this.pickups) {
      if (this.isVisible(item.x, item.y, camOffsetX, camOffsetY, w, h, 42)) {
        renderPickup(ctx, item, this.atlas);
      }
    }

    for (const enemy of this.enemies) {
      if (this.isVisible(enemy.x, enemy.y, camOffsetX, camOffsetY, w, h, 96)) {
        renderEnemy(ctx, enemy, this.atlas, this.elapsedSec);
      }
    }

    if (this.player.hp > 0) {
      this.player.render(ctx, this.atlas);
    }

    if (this.trainingStep === 'neural_sync') {
      const progress = clamp(1 - this.neuralSyncTimer / 2.0, 0, 1);
      ctx.save();
      for (let i = 0; i < 2; i++) {
        const wave = (progress * 1.4 + i * 0.5) % 1;
        const r = 24 + wave * 96;
        ctx.strokeStyle = `rgba(0, 232, 255, ${(1 - wave) * 0.65})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(this.player.x, this.player.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const p of this.projectiles) {
      if (this.isVisible(p.x, p.y, camOffsetX, camOffsetY, w, h, 36)) {
        renderProjectile(ctx, p);
      }
    }

    renderEffects(ctx, this.particles, this.floatingTexts, this.rings, this.lightningArcs);

    ctx.restore();

    // Animated Touch-and-Drag Gesture Hint in Training Step 1
    if (this.trainingStep === 'move_shoot' && this.trainingMovedDist < 28 && !this.input.isTouchActive()) {
      const gx = w * 0.5 + Math.sin(this.ambientSec * 2.4) * 46;
      const gy = h * 0.72;
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.28)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - 46, gy);
      ctx.lineTo(w * 0.5 + 46, gy);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(0, 240, 255, 0.22)';
      ctx.beginPath();
      ctx.arc(gx, gy, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(gx, gy, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    this.renderOffscreenIndicators(ctx, camOffsetX, camOffsetY, w, h);

    if (this.slowMoTimer > 0 && this.state === 'PLAYING') {
      const a = (this.slowMoTimer / 0.3) * 0.16;
      ctx.save();
      ctx.strokeStyle = `rgba(0, 240, 255, ${a})`;
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.restore();
    }

    if (this.state === 'PLAYING') {
      this.input.render(ctx);
    }
  }

  private renderSanctuaryScene(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const cx = w * 0.5;
    const cy = h * 0.42;
    const bob = Math.sin(this.ambientSec * 1.45) * 8;
    const shipId = this.storage.getData().selectedShip;

    const accentRgb =
      shipId === 'titan'
        ? '255, 184, 0'
        : shipId === 'specter'
          ? '34, 255, 168'
          : '0, 240, 255';

    // Warm-calm radial sanctuary aura
    const aura = ctx.createRadialGradient(cx, cy + bob, 14, cx, cy + bob, 170);
    aura.addColorStop(0, `rgba(${accentRgb}, 0.22)`);
    aura.addColorStop(0.45, `rgba(${accentRgb}, 0.08)`);
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy + bob, 170, 0, Math.PI * 2);
    ctx.fill();

    // Gentle rotating docking rings
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 2; i++) {
      ctx.save();
      ctx.rotate(this.ambientSec * (i === 0 ? 0.18 : -0.12));
      ctx.strokeStyle = i === 0 ? `rgba(${accentRgb}, 0.22)` : 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = i === 0 ? 1.8 : 1.2;
      ctx.setLineDash(i === 0 ? [34, 22] : [12, 18]);
      ctx.beginPath();
      ctx.arc(0, 0, i === 0 ? 86 : 122, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Idle gentle thruster shimmer beneath the floating ship
    const shimmerLen = 20 + Math.sin(this.ambientSec * 9) * 5;
    const plumeGrad = ctx.createLinearGradient(cx, cy + bob + 30, cx, cy + bob + 30 + shimmerLen);
    plumeGrad.addColorStop(0, `rgba(${accentRgb}, 0.65)`);
    plumeGrad.addColorStop(1, `rgba(${accentRgb}, 0)`);
    ctx.fillStyle = plumeGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy + bob + 28);
    ctx.lineTo(cx, cy + bob + 34 + shimmerLen);
    ctx.lineTo(cx + 10, cy + bob + 28);
    ctx.closePath();
    ctx.fill();

    // Showcase the currently selected ship floating gracefully in the Sanctuary
    const angle = -Math.PI / 2 + Math.sin(this.ambientSec * 0.85) * 0.06;
    this.atlas.draw(ctx, `ship_${shipId}`, cx, cy + bob, 112, 112, angle, false, 1);
  }

  private renderOffscreenIndicators(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number,
    w: number,
    h: number,
  ): void {
    const pad = 26;
    const targets: Array<{ x: number; y: number; color: string }> = [];

    if (this.events.energyZone) {
      targets.push({
        x: this.events.energyZone.x,
        y: this.events.energyZone.y,
        color: '#22ffa8',
      });
    }
    for (const item of this.pickups) {
      if (item.kind === 'chest') {
        targets.push({ x: item.x, y: item.y, color: '#ffe066' });
      }
    }
    for (const e of this.enemies) {
      if (e.type === 'boss') {
        targets.push({ x: e.x, y: e.y, color: '#ff1e56' });
      }
    }

    for (const t of targets) {
      const sx = t.x - camX;
      const sy = t.y - camY;
      if (sx > 18 && sx < w - 18 && sy > 110 && sy < h - 18) continue;

      const angle = Math.atan2(sy - h * 0.5, sx - w * 0.5);
      const ix = clamp(sx, pad, w - pad);
      const iy = clamp(sy, 128, h - pad);

      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(angle);
      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-7, -6);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-7, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  private isVisible(
    wx: number,
    wy: number,
    camX: number,
    camY: number,
    w: number,
    h: number,
    margin: number,
  ): boolean {
    return (
      wx >= camX - margin &&
      wx <= camX + w + margin &&
      wy >= camY - margin &&
      wy <= camY + h + margin
    );
  }

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.input.destroy();
  }
}
