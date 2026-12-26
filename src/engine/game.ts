import type { SoundEngine } from '../audio/sound.ts';
import { renderEnemy, updateEnemy, type Enemy } from '../entities/enemy.ts';
import {
  renderEffects,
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
  resolveEnemySeparation,
  updateProjectilesAndCollisions,
  type CollisionCallbacks,
} from '../systems/collision.ts';
import { WaveSpawner } from '../systems/spawner.ts';
import type { MetaStorage } from '../systems/storage.ts';
import { pickRandomUpgrades, type UpgradeDef, type UpgradeId } from '../systems/upgrades.ts';
import { updateWeapons } from '../systems/weapons.ts';
import { Camera } from './camera.ts';
import type { CanvasViewport } from './canvas.ts';
import { InputController } from './input.ts';
import { clamp, WORLD_HALF_SIZE } from './math.ts';

export type GameState = 'MENU' | 'PLAYING' | 'LEVEL_UP' | 'PAUSED' | 'GAME_OVER';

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
  boss: { name: string; hp: number; maxHp: number } | null;
}

export interface RunSummary {
  timeSec: number;
  score: number;
  kills: number;
  fragmentsEarned: number;
  isNewRecord: boolean;
}

export interface GameHooks {
  onStateChange: (state: GameState, context?: { reason?: string }) => void;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onToast: (message: string) => void;
  onOpenUpgradePicker: (
    options: UpgradeDef[],
    source: 'level' | 'chest',
    ranks: Partial<Record<UpgradeId, number>>,
  ) => void;
  onGameOver: (summary: RunSummary) => void;
  onMuteChanged: (muted: boolean) => void;
}

interface StarSpeck {
  x: number;
  y: number;
  size: number;
  alpha: number;
  parallax: number;
  color: string;
}

export class GameEngine {
  private readonly viewport: CanvasViewport;
  private readonly storage: MetaStorage;
  private readonly sound: SoundEngine;
  private readonly hooks: GameHooks;

  private readonly camera = new Camera();
  private readonly input: InputController;
  private readonly player = new Player();
  private readonly spawner = new WaveSpawner();

  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private pickups: Pickup[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private rings: ShockwaveRing[] = [];
  private lightningArcs: LightningArc[] = [];

  private readonly stars: StarSpeck[] = [];

  private state: GameState = 'MENU';
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedSec = 0;
  private ambientSec = 0;
  private hitstopTimer = 0;
  private slowMoTimer = 0;
  private hudSyncTimer = 0;

  private upgradeRanks: Partial<Record<UpgradeId, number>> = {};
  private pendingUpgradeQueue: Array<'level' | 'chest'> = [];
  private activeUpgradeOptions: UpgradeDef[] = [];

  private readonly collisionCallbacks: CollisionCallbacks;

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
        // Subtle 0.3s tactical slow-motion when releasing finger
        this.slowMoTimer = 0.3;
      },
    });

    this.collisionCallbacks = {
      onHitSound: (isCrit) => this.sound.playHit(isCrit),
      onKillSound: () => this.sound.playEnemyKill(),
      onBossExplosion: () => {
        this.sound.playBossExplosion();
        this.hooks.onToast('CHEFE ELIMINADO · BAÚ LIBERADO!');
      },
      onXpPickup: () => this.sound.playXpPickup(),
      onFragmentPickup: () => this.sound.playFragmentPickup(),
      onChestPickup: () => {
        this.sound.playLevelUp();
        this.hooks.onToast('BAÚ DO CHEFE COLETADO!');
        this.pendingUpgradeQueue.push('chest');
      },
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

    this.generateStarfield();
    this.startLoop();
  }

  private generateStarfield(): void {
    const palette = ['#7aa4c4', '#4d6f8a', '#99fff0', '#586985'];
    for (let i = 0; i < 130; i++) {
      this.stars.push({
        x: (Math.random() - 0.5) * 2600,
        y: (Math.random() - 0.5) * 2600,
        size: 1 + Math.random() * 1.9,
        alpha: 0.14 + Math.random() * 0.42,
        parallax: 0.28 + Math.random() * 0.42,
        color: palette[i % palette.length],
      });
    }
  }

  public getState(): GameState {
    return this.state;
  }

  public getBuildSummary(): Array<{ name: string; rank: number }> {
    const all = pickRandomUpgrades({}, 99);
    const list: Array<{ name: string; rank: number }> = [];
    for (const def of all) {
      const rank = this.upgradeRanks[def.id] ?? 0;
      if (rank > 0) list.push({ name: def.name, rank });
    }
    return list;
  }

  public startRun(): void {
    this.sound.unlock();
    this.sound.playUiClick();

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

    this.player.reset(this.storage.getStartingStats());
    this.spawner.reset();
    this.camera.reset(0, 0);

    this.state = 'PLAYING';
    this.input.setEnabled(true);
    this.hooks.onStateChange(this.state);
    this.emitHud();
  }

  public pause(reason = 'Toque para retornar à arena'): void {
    if (this.state !== 'PLAYING') return;
    this.state = 'PAUSED';
    this.input.setEnabled(false);
    this.hooks.onStateChange(this.state, { reason });
  }

  public resume(): void {
    if (this.state !== 'PAUSED') return;
    this.sound.unlock();
    this.sound.playUiClick();
    this.state = 'PLAYING';
    this.input.setEnabled(true);
    this.lastTimestamp = performance.now();
    this.hooks.onStateChange(this.state);
  }

  public returnToMenu(): void {
    this.sound.playUiClick();
    this.state = 'MENU';
    this.input.setEnabled(false);
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.particles = [];
    this.floatingTexts = [];
    this.rings = [];
    this.lightningArcs = [];
    this.hooks.onStateChange(this.state);
  }

  public selectUpgrade(upgradeId: UpgradeId): void {
    if (this.state !== 'LEVEL_UP') return;
    const def = this.activeUpgradeOptions.find((u) => u.id === upgradeId);
    if (!def) return;

    this.sound.unlock();
    this.sound.playBuyUpgrade();

    def.apply(this.player);
    this.upgradeRanks[def.id] = (this.upgradeRanks[def.id] ?? 0) + 1;
    this.activeUpgradeOptions = [];

    if (this.pendingUpgradeQueue.length > 0) {
      this.openNextUpgradePicker();
      return;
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
    if (options.length === 0) {
      // All upgrades maxed: grant bonus heal + fragments
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 45);
      this.player.runFragments += 8;
      this.hooks.onToast('BUILD NO MÁXIMO · +45 HP & +8 FRAG');
      if (this.pendingUpgradeQueue.length > 0) {
        this.openNextUpgradePicker();
        return;
      }
      this.state = 'PLAYING';
      this.input.setEnabled(true);
      this.hooks.onStateChange(this.state);
      return;
    }

    this.activeUpgradeOptions = options;
    this.state = 'LEVEL_UP';
    this.input.setEnabled(false);
    this.hooks.onStateChange(this.state);
    this.hooks.onOpenUpgradePicker(options, source, this.upgradeRanks);
  }

  private handleGameOver(): void {
    if (this.state === 'GAME_OVER') return;
    this.state = 'GAME_OVER';
    this.input.setEnabled(false);

    // Bonus fragments for surviving and kills so even short runs reward progression
    const survivalBonus = Math.floor(this.elapsedSec / 18);
    const killBonus = Math.floor(this.player.kills / 12);
    const totalFragments = this.player.runFragments + survivalBonus + killBonus;

    const finalScore = Math.round(
      this.player.score + this.elapsedSec * 5 + this.player.level * 25,
    );

    const isNewRecord = this.storage.recordRun({
      timeSec: this.elapsedSec,
      score: finalScore,
      kills: this.player.kills,
      fragmentsEarned: totalFragments,
    });

    this.hooks.onStateChange(this.state);
    this.hooks.onGameOver({
      timeSec: this.elapsedSec,
      score: finalScore,
      kills: this.player.kills,
      fragmentsEarned: totalFragments,
      isNewRecord,
    });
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
    // Freeze-frame hitstop while camera shake continues vibrating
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

    // Optional 0.3s subtle slow-mo on finger lift
    let timeScale = 1;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - realDt);
      const t = 1 - this.slowMoTimer / 0.3;
      timeScale = 0.4 + 0.6 * (t * t);
    }

    const dt = realDt * timeScale;
    this.elapsedSec += dt;

    const move = this.input.getMoveVector();
    this.player.update(move.x, move.y, dt);

    // Spawn enemies and 60s bosses
    this.spawner.update(
      this.elapsedSec,
      dt,
      this.player.x,
      this.player.y,
      this.enemies,
      this.viewport.width,
      this.viewport.height,
      (boss) => {
        this.sound.playBossSpawn();
        this.camera.addShake(11, 0.38);
        this.hooks.onToast(`⚠ ${boss.name ?? 'CHEFE'} APARECEU`);
      },
    );

    // Update enemy AI
    for (const enemy of this.enemies) {
      updateEnemy(enemy, this.player.x, this.player.y, dt, {
        onDashWarn: () => this.sound.playDashWarn(),
        onBossAttack: (attack) => {
          for (let i = 0; i < attack.count; i++) {
            const a = attack.angleOffset + (i * Math.PI * 2) / attack.count;
            this.projectiles.push({
              x: attack.x + Math.cos(a) * 32,
              y: attack.y + Math.sin(a) * 32,
              prevX: attack.x,
              prevY: attack.y,
              vx: Math.cos(a) * attack.speed,
              vy: Math.sin(a) * attack.speed,
              radius: 6.5,
              damage: attack.damage,
              isEnemy: true,
              life: 4.5,
              pierceLeft: 0,
              hitIds: new Set<number>(),
              color: '#ff3355',
            });
          }
          this.camera.addShake(4.5, 0.16);
        },
      });
    }

    resolveEnemySeparation(this.enemies, dt);

    // Auto-weapons
    updateWeapons(
      this.player,
      this.enemies,
      this.projectiles,
      this.rings,
      this.lightningArcs,
      dt,
      {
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
            this.elapsedSec,
            this.collisionCallbacks,
          );
        },
        onShootSound: () => this.sound.playShoot(),
        onLightningSound: () => this.sound.playLightning(),
        onNovaSound: () => this.sound.playNova(),
        onCameraShake: (intensity, duration) => this.camera.addShake(intensity, duration),
      },
    );

    // Projectiles, contact damage, pickups, XP level-ups
    updateProjectilesAndCollisions(
      this.player,
      this.enemies,
      this.projectiles,
      this.pickups,
      this.particles,
      this.floatingTexts,
      this.rings,
      this.elapsedSec,
      dt,
      this.collisionCallbacks,
    );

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

    // Open queued level-up / chest modal cleanly
    if (this.state === 'PLAYING' && this.pendingUpgradeQueue.length > 0) {
      this.openNextUpgradePicker();
      return;
    }

    this.hudSyncTimer += realDt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private emitHud(): void {
    const activeBoss = this.enemies.find((e) => e.type === 'boss') ?? null;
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

    // Void background fill
    ctx.fillStyle = '#07070c';
    ctx.fillRect(0, 0, w, h);

    // Subtle deep radial vignette
    const vignette = ctx.createRadialGradient(w * 0.5, h * 0.45, 30, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
    vignette.addColorStop(0, 'rgba(12, 22, 36, 0.42)');
    vignette.addColorStop(1, 'rgba(5, 6, 10, 0)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    const camOffsetX = this.camera.getOffsetX(w);
    const camOffsetY = this.camera.getOffsetY(h);

    // Parallax star/dust layer so 360° motion reads instantaneously
    this.renderParallaxBackground(ctx, w, h);

    if (this.state === 'MENU') {
      this.renderMenuAmbient(ctx, w, h);
      return;
    }

    ctx.save();
    ctx.translate(-camOffsetX, -camOffsetY);

    // Subtle world sector cross markers and arena boundary
    this.renderWorldMarkersAndBoundary(ctx, camOffsetX, camOffsetY, w, h);

    // Pickups
    for (const item of this.pickups) {
      if (this.isVisible(item.x, item.y, camOffsetX, camOffsetY, w, h, 36)) {
        renderPickup(ctx, item);
      }
    }

    // Enemies
    for (const enemy of this.enemies) {
      if (this.isVisible(enemy.x, enemy.y, camOffsetX, camOffsetY, w, h, 80)) {
        renderEnemy(ctx, enemy, this.elapsedSec);
      }
    }

    // Player
    if (this.player.hp > 0) {
      this.player.render(ctx);
    }

    // Projectiles
    for (const p of this.projectiles) {
      if (this.isVisible(p.x, p.y, camOffsetX, camOffsetY, w, h, 30)) {
        renderProjectile(ctx, p);
      }
    }

    // VFX (rings, lightning arcs, additive particles, damage numbers)
    renderEffects(ctx, this.particles, this.floatingTexts, this.rings, this.lightningArcs);

    ctx.restore();

    // Off-screen pointer for uncollected Boss Upgrade Chests or Boss
    this.renderOffscreenIndicators(ctx, camOffsetX, camOffsetY, w, h);

    // Subtle slow-motion edge indicator when finger lifted
    if (this.slowMoTimer > 0 && this.state === 'PLAYING') {
      const a = (this.slowMoTimer / 0.3) * 0.16;
      ctx.save();
      ctx.strokeStyle = `rgba(0, 240, 255, ${a})`;
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.restore();
    }

    // Floating virtual joystick overlay
    if (this.state === 'PLAYING') {
      this.input.render(ctx);
    }
  }

  private renderParallaxBackground(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
  ): void {
    const camX = this.state === 'MENU' ? Math.sin(this.ambientSec * 0.25) * 160 : this.camera.x;
    const camY = this.state === 'MENU' ? Math.cos(this.ambientSec * 0.2) * 140 : this.camera.y;

    ctx.save();
    for (const star of this.stars) {
      let sx = ((star.x - camX * star.parallax) % w + w) % w;
      let sy = ((star.y - camY * star.parallax) % h + h) % h;
      ctx.globalAlpha = star.alpha;
      ctx.fillStyle = star.color;
      ctx.fillRect(sx, sy, star.size, star.size);
    }
    ctx.restore();
  }

  private renderMenuAmbient(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const cx = w * 0.5;
    const cy = h * 0.34;
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate(this.ambientSec * (0.28 + i * 0.12) * (i % 2 === 0 ? 1 : -1));
      ctx.strokeStyle =
        i === 0
          ? 'rgba(0, 240, 255, 0.16)'
          : i === 1
            ? 'rgba(34, 255, 168, 0.11)'
            : 'rgba(255, 184, 0, 0.09)';
      ctx.lineWidth = 2;
      ctx.setLineDash([42, 34]);
      ctx.beginPath();
      ctx.arc(0, 0, 88 + i * 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  private renderWorldMarkersAndBoundary(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number,
    w: number,
    h: number,
  ): void {
    // Minimal world-space coordinate crosses every 180 units (no heavy grid lines)
    const step = 180;
    const startX = Math.floor(camX / step) * step;
    const endX = camX + w + step;
    const startY = Math.floor(camY / step) * step;
    const endY = camY + h + step;

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = startX; x <= endX; x += step) {
      if (Math.abs(x) > WORLD_HALF_SIZE) continue;
      for (let y = startY; y <= endY; y += step) {
        if (Math.abs(y) > WORLD_HALF_SIZE) continue;
        ctx.moveTo(x - 5, y);
        ctx.lineTo(x + 5, y);
        ctx.moveTo(x, y - 5);
        ctx.lineTo(x, y + 5);
      }
    }
    ctx.stroke();

    // Arena energy border
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.42)';
    ctx.lineWidth = 3;
    ctx.strokeRect(
      -WORLD_HALF_SIZE,
      -WORLD_HALF_SIZE,
      WORLD_HALF_SIZE * 2,
      WORLD_HALF_SIZE * 2,
    );
    ctx.strokeStyle = 'rgba(255, 51, 85, 0.12)';
    ctx.lineWidth = 18;
    ctx.strokeRect(
      -WORLD_HALF_SIZE - 9,
      -WORLD_HALF_SIZE - 9,
      (WORLD_HALF_SIZE + 9) * 2,
      (WORLD_HALF_SIZE + 9) * 2,
    );
    ctx.restore();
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

    for (const item of this.pickups) {
      if (item.kind === 'chest') {
        targets.push({ x: item.x, y: item.y, color: '#ffe066' });
      }
    }
    for (const e of this.enemies) {
      if (e.type === 'boss') {
        targets.push({ x: e.x, y: e.y, color: '#ff3355' });
      }
    }

    for (const t of targets) {
      const sx = t.x - camX;
      const sy = t.y - camY;
      if (sx > 18 && sx < w - 18 && sy > 90 && sy < h - 18) continue;

      const angle = Math.atan2(sy - h * 0.5, sx - w * 0.5);
      const ix = clamp(sx, pad, w - pad);
      const iy = clamp(sy, 108, h - pad);

      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(angle);
      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.moveTo(10, 0);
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
