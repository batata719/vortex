import type { SpriteAtlas } from '../art/atlas.ts';
import { createEnemy, type Enemy } from '../entities/enemy.ts';
import { spawnBurst, type Particle, type ShockwaveRing } from '../entities/particle.ts';
import type { Pickup, PickupKind } from '../entities/pickup.ts';
import type { Player } from '../entities/player.ts';
import { clamp, distSq, randRange, WORLD_HALF_SIZE } from '../engine/math.ts';

export type PropKind = 'crystal' | 'capsule';

export interface WorldProp {
  id: number;
  kind: PropKind;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  hitFlashTimer: number;
  bobPhase: number;
}

export interface EnergyZone {
  x: number;
  y: number;
  radius: number;
  charge: number;
  chargeRequired: number;
  life: number;
  maxLife: number;
}

export interface MeteorHazard {
  x: number;
  y: number;
  radius: number;
  timer: number;
  duration: number;
  damage: number;
}

export interface SweepingLaser {
  originX: number;
  originY: number;
  angle: number;
  angularSpeed: number;
  length: number;
  warnTimer: number;
  life: number;
  damageTimer: number;
}

export interface FireZone {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  damage: number;
  tickTimer: number;
}

export interface DelayedBlast {
  x: number;
  y: number;
  radius: number;
  timer: number;
  duration: number;
  damage: number;
}

export interface EventCallbacks {
  onDamageEnemy: (enemy: Enemy, rawDamage: number, kx: number, ky: number, kp: number) => void;
  onDamagePlayer: (damage: number) => void;
  onEventAlert: (label: string) => void;
  onPropBreak: () => void;
  onCameraShake: (intensity: number, duration: number) => void;
  onNovaSound: () => void;
}

let nextPropId = 1;

export class WorldEventSystem {
  public props: WorldProp[] = [];
  public energyZone: EnergyZone | null = null;
  public meteors: MeteorHazard[] = [];
  public lasers: SweepingLaser[] = [];
  public fireZones: FireZone[] = [];
  public delayedBlasts: DelayedBlast[] = [];

  private propSpawnTimer = 8.0;
  private eventCooldown = 48;
  private meteorWavesLeft = 0;
  private meteorSpawnTimer = 0;
  private eventCursor = 0;

  public reset(): void {
    this.props = [];
    this.energyZone = null;
    this.meteors = [];
    this.lasers = [];
    this.fireZones = [];
    this.delayedBlasts = [];
    this.propSpawnTimer = 8.0;
    this.eventCooldown = 48;
    this.meteorWavesLeft = 0;
    this.meteorSpawnTimer = 0;
    this.eventCursor = 0;
  }

  public getActiveEventLabel(): string | null {
    if (this.energyZone) {
      const pct = Math.min(100, Math.round((this.energyZone.charge / this.energyZone.chargeRequired) * 100));
      return `FAROL DE SINCRONIZAÇÃO · ${pct}%`;
    }
    if (this.meteorWavesLeft > 0 || this.meteors.length > 0) {
      return 'RUPTURA: CHUVA DE COLAPSO';
    }
    if (this.lasers.length > 0) {
      return 'RUPTURA: FEIXES DE COLAPSO';
    }
    return null;
  }

  public spawnShowcaseScene(playerX: number, playerY: number): void {
    this.energyZone = {
      x: clamp(playerX + 110, -WORLD_HALF_SIZE + 140, WORLD_HALF_SIZE - 140),
      y: clamp(playerY - 120, -WORLD_HALF_SIZE + 140, WORLD_HALF_SIZE - 140),
      radius: 108,
      charge: 1.5,
      chargeRequired: 5,
      life: 28,
      maxLife: 28,
    };
    this.spawnPropNear(playerX - 115, playerY - 90, 'crystal');
    this.spawnPropNear(playerX + 95, playerY + 95, 'capsule');
  }

  public spawnPropNear(x: number, y: number, forcedKind?: PropKind): void {
    const kind: PropKind = forcedKind ?? (Math.random() < 0.62 ? 'crystal' : 'capsule');
    const limit = WORLD_HALF_SIZE - 90;
    this.props.push({
      id: nextPropId++,
      kind,
      x: clamp(x, -limit, limit),
      y: clamp(y, -limit, limit),
      radius: 20,
      hp: kind === 'crystal' ? 35 : 52,
      maxHp: kind === 'crystal' ? 35 : 52,
      hitFlashTimer: 0,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  public damageProp(
    prop: WorldProp,
    damage: number,
    pickups: Pickup[],
    particles: Particle[],
    callbacks: EventCallbacks,
  ): boolean {
    if (prop.hp <= 0) return false;
    prop.hp -= damage;
    prop.hitFlashTimer = 0.09;
    if (prop.hp > 0) {
      spawnBurst(particles, prop.x, prop.y, prop.kind === 'crystal' ? '#00f0ff' : '#ffe066', 4, 40, 120);
      return false;
    }

    callbacks.onPropBreak();
    callbacks.onCameraShake(4.2, 0.14);
    spawnBurst(
      particles,
      prop.x,
      prop.y,
      prop.kind === 'crystal' ? '#00f0ff' : '#ffb800',
      18,
      70,
      230,
      2,
      4.5,
    );

    const dropRoll = Math.random();
    const kind: PickupKind =
      dropRoll < 0.27
        ? 'global_magnet'
        : dropRoll < 0.52
          ? 'screen_bomb'
          : dropRoll < 0.77
            ? 'heal_core'
            : 'frenzy';

    pickups.push({
      kind,
      x: prop.x,
      y: prop.y,
      vx: 0,
      vy: 0,
      value: 1,
      magnetized: false,
      age: 0,
      life: 45,
    });
    return true;
  }

  public queueDelayedBlast(x: number, y: number, radius: number, damage: number): void {
    this.delayedBlasts.push({
      x,
      y,
      radius,
      timer: 0.78,
      duration: 0.78,
      damage,
    });
  }

  public update(
    player: Player,
    enemies: Enemy[],
    pickups: Pickup[],
    particles: Particle[],
    rings: ShockwaveRing[],
    elapsedSec: number,
    dt: number,
    callbacks: EventCallbacks,
  ): void {
    // 1. Destructible props spawning & flash decay (gentler cap before 60s)
    const maxProps = elapsedSec < 60 ? 3 : 5;
    this.propSpawnTimer -= dt;
    if (this.propSpawnTimer <= 0 && this.props.length < maxProps) {
      const count = this.props.length === 0 && elapsedSec >= 60 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = randRange(130, 260);
        this.spawnPropNear(player.x + Math.cos(a) * d, player.y + Math.sin(a) * d);
      }
      this.propSpawnTimer = 15;
    }

    for (let i = this.props.length - 1; i >= 0; i--) {
      const p = this.props[i];
      p.bobPhase += dt * 3;
      if (p.hitFlashTimer > 0) p.hitFlashTimer = Math.max(0, p.hitFlashTimer - dt);
      if (p.hp <= 0) this.props.splice(i, 1);
    }

    // 2. Dynamic map events every 48–58s (first at 48s, always starting with Energy Zone)
    this.eventCooldown -= dt;
    if (this.eventCooldown <= 0 && !this.energyZone && this.lasers.length === 0 && this.meteorWavesLeft === 0) {
      this.triggerNextEvent(player, enemies, elapsedSec, callbacks);
      this.eventCooldown = randRange(48, 58);
    }

    // 3. Energy Zone charge logic
    if (this.energyZone) {
      const ez = this.energyZone;
      ez.life -= dt;
      const inside = distSq(player.x, player.y, ez.x, ez.y) <= ez.radius * ez.radius;
      if (inside) {
        ez.charge += dt;
        if (Math.random() < 0.35) {
          spawnBurst(particles, ez.x + randRange(-ez.radius * 0.5, ez.radius * 0.5), ez.y + randRange(-ez.radius * 0.5, ez.radius * 0.5), '#22ffa8', 1, 20, 70);
        }
        if (ez.charge >= ez.chargeRequired) {
          // Massive arcane detonation + guaranteed Upgrade Chest!
          callbacks.onNovaSound();
          callbacks.onCameraShake(14, 0.36);
          callbacks.onEventAlert('SINAL SINCRONIZADO · SUPRIMENTOS LIBERADOS!');
          rings.push({
            x: ez.x,
            y: ez.y,
            radius: 14,
            maxRadius: 290,
            color: '#22ffa8',
            life: 0.55,
            maxLife: 0.55,
            lineWidth: 10,
          });
          for (const e of enemies) {
            if (distSq(e.x, e.y, ez.x, ez.y) <= 290 * 290) {
              const dx = e.x - ez.x;
              const dy = e.y - ez.y;
              const len = Math.hypot(dx, dy) || 1;
              callbacks.onDamageEnemy(e, player.getEffectiveDamage() * 4.5, dx / len, dy / len, 420);
            }
          }
          pickups.push({
            kind: 'chest',
            x: ez.x,
            y: ez.y,
            vx: 0,
            vy: 0,
            value: 1,
            magnetized: false,
            age: 0,
            life: 120,
          });
          for (let i = 0; i < 3; i++) {
            const a = (i * Math.PI * 2) / 3;
            pickups.push({
              kind: 'fragment',
              x: ez.x + Math.cos(a) * 28,
              y: ez.y + Math.sin(a) * 28,
              vx: Math.cos(a) * 70,
              vy: Math.sin(a) * 70,
              value: 2,
              magnetized: false,
              age: 0,
              life: 60,
            });
          }
          this.energyZone = null;
        }
      }
      if (this.energyZone && ez.life <= 0) {
        this.energyZone = null;
      }
    }

    // 4. Meteor shower spawning & impact
    if (this.meteorWavesLeft > 0) {
      this.meteorSpawnTimer -= dt;
      if (this.meteorSpawnTimer <= 0) {
        this.meteorWavesLeft -= 1;
        this.meteorSpawnTimer = 0.72;
        const limit = WORLD_HALF_SIZE - 80;
        const mx = clamp(player.x + randRange(-210, 210), -limit, limit);
        const my = clamp(player.y + randRange(-240, 240), -limit, limit);
        this.meteors.push({
          x: mx,
          y: my,
          radius: 62,
          timer: 1.05,
          duration: 1.05,
          damage: 24,
        });
      }
    }

    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.timer -= dt;
      if (m.timer <= 0) {
        this.meteors.splice(i, 1);
        callbacks.onCameraShake(7.5, 0.22);
        callbacks.onNovaSound();
        spawnBurst(particles, m.x, m.y, '#ff7a1a', 20, 60, 240, 2.5, 5);
        rings.push({
          x: m.x,
          y: m.y,
          radius: 8,
          maxRadius: m.radius * 1.15,
          color: '#ff7a1a',
          life: 0.34,
          maxLife: 0.34,
          lineWidth: 6,
        });
        const rSq = m.radius * m.radius;
        if (distSq(player.x, player.y, m.x, m.y) <= rSq) {
          callbacks.onDamagePlayer(m.damage);
        }
        // Also devastates enemies lured inside!
        for (const e of enemies) {
          if (distSq(e.x, e.y, m.x, m.y) <= rSq) {
            const dx = e.x - m.x;
            const dy = e.y - m.y;
            const len = Math.hypot(dx, dy) || 1;
            callbacks.onDamageEnemy(e, player.getEffectiveDamage() * 4.2, dx / len, dy / len, 320);
          }
        }
      }
    }

    // 5. Sweeping Laser beams (warn -> sweep damaging enemies + player)
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const l = this.lasers[i];
      if (l.warnTimer > 0) {
        l.warnTimer -= dt;
        continue;
      }
      l.life -= dt;
      l.angle += l.angularSpeed * dt;
      l.damageTimer -= dt;
      if (l.life <= 0) {
        this.lasers.splice(i, 1);
        continue;
      }

      if (l.damageTimer <= 0) {
        l.damageTimer = 0.2;
        const dirX = Math.cos(l.angle);
        const dirY = Math.sin(l.angle);
        const dPlayer = pointToLineDist(player.x, player.y, l.originX, l.originY, dirX, dirY, l.length);
        if (dPlayer < player.radius + 7) {
          callbacks.onDamagePlayer(18);
        }
        for (const e of enemies) {
          if (pointToLineDist(e.x, e.y, l.originX, l.originY, dirX, dirY, l.length) < e.radius + 9) {
            callbacks.onDamageEnemy(e, player.getEffectiveDamage() * 1.4, -dirY, dirX, 90);
          }
        }
      }
    }

    // 6. Fire Zones (left behind by Vórtice Serrilhado evolution)
    for (let i = this.fireZones.length - 1; i >= 0; i--) {
      const f = this.fireZones[i];
      f.life -= dt;
      f.tickTimer -= dt;
      if (f.life <= 0) {
        this.fireZones.splice(i, 1);
        continue;
      }
      if (f.tickTimer <= 0) {
        f.tickTimer = 0.28;
        const rSq = f.radius * f.radius;
        for (const e of enemies) {
          if (distSq(e.x, e.y, f.x, f.y) <= rSq) {
            callbacks.onDamageEnemy(e, f.damage, 0, 0, 20);
          }
        }
      }
    }

    // 7. Delayed Explosive Elite Blasts
    for (let i = this.delayedBlasts.length - 1; i >= 0; i--) {
      const b = this.delayedBlasts[i];
      b.timer -= dt;
      if (b.timer <= 0) {
        this.delayedBlasts.splice(i, 1);
        callbacks.onCameraShake(6.5, 0.2);
        spawnBurst(particles, b.x, b.y, '#ffb800', 18, 60, 210);
        rings.push({
          x: b.x,
          y: b.y,
          radius: 8,
          maxRadius: b.radius,
          color: '#ffb800',
          life: 0.3,
          maxLife: 0.3,
          lineWidth: 5,
        });
        if (distSq(player.x, player.y, b.x, b.y) <= b.radius * b.radius) {
          callbacks.onDamagePlayer(b.damage);
        }
      }
    }
  }

  private triggerNextEvent(
    player: Player,
    enemies: Enemy[],
    elapsedSec: number,
    callbacks: EventCallbacks,
  ): void {
    const choice = this.eventCursor % 4;
    this.eventCursor += 1;

    if (choice === 0) {
      const a = Math.random() * Math.PI * 2;
      const limit = WORLD_HALF_SIZE - 160;
      this.energyZone = {
        x: clamp(player.x + Math.cos(a) * 165, -limit, limit),
        y: clamp(player.y + Math.sin(a) * 165, -limit, limit),
        radius: 108,
        charge: 0,
        chargeRequired: 5,
        life: 24,
        maxLife: 24,
      };
      callbacks.onEventAlert('FAROL DE SINCRONIZAÇÃO ATIVO!');
    } else if (choice === 1) {
      this.meteorWavesLeft = 9;
      this.meteorSpawnTimer = 0.25;
      callbacks.onEventAlert('RUPTURA: CHUVA DE COLAPSO!');
    } else if (choice === 2) {
      // Sweeping twin plasma lasers
      const baseAngle = Math.random() * Math.PI * 2;
      this.lasers.push(
        {
          originX: player.x,
          originY: player.y,
          angle: baseAngle,
          angularSpeed: 0.62,
          length: 520,
          warnTimer: 1.2,
          life: 5.5,
          damageTimer: 0.1,
        },
        {
          originX: player.x,
          originY: player.y,
          angle: baseAngle + Math.PI,
          angularSpeed: 0.62,
          length: 520,
          warnTimer: 1.2,
          life: 5.5,
          damageTimer: 0.1,
        },
      );
      callbacks.onEventAlert('RUPTURA: FEIXES DE COLAPSO!');
    } else {
      // Formation Swarm ring around the player forcing dash/positioning
      const count = 14;
      const radius = 250;
      const diff = 1 + elapsedSec / 75;
      const limit = WORLD_HALF_SIZE - 45;
      for (let i = 0; i < count; i++) {
        const a = (i * Math.PI * 2) / count;
        enemies.push(
          createEnemy(
            'swarmer',
            clamp(player.x + Math.cos(a) * radius, -limit, limit),
            clamp(player.y + Math.sin(a) * radius, -limit, limit),
            diff,
          ),
        );
      }
      callbacks.onEventAlert('CONVERGÊNCIA DE ECOS · USE SALTO DE FASE!');
    }
  }

  public render(ctx: CanvasRenderingContext2D, atlas: SpriteAtlas, timeSec: number): void {
    // Player fire trails (solar gold + cyan plasma — distinct from red enemy hazards!)
    for (const f of this.fireZones) {
      const a = Math.max(0, f.life / f.maxLife);
      const grad = ctx.createRadialGradient(f.x, f.y, 2, f.x, f.y, f.radius);
      grad.addColorStop(0, `rgba(255, 224, 102, ${0.42 * a})`);
      grad.addColorStop(0.6, `rgba(0, 224, 255, ${0.24 * a})`);
      grad.addColorStop(1, 'rgba(0, 224, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Energy Zone arcane capture circle
    if (this.energyZone) {
      const ez = this.energyZone;
      const pct = Math.min(1, ez.charge / ez.chargeRequired);
      ctx.save();
      ctx.translate(ez.x, ez.y);

      const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, ez.radius);
      grad.addColorStop(0, `rgba(34, 255, 168, ${0.14 + pct * 0.22})`);
      grad.addColorStop(1, 'rgba(0, 240, 255, 0.04)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, ez.radius, 0, Math.PI * 2);
      ctx.fill();

      // Rotating rune outer ring
      ctx.save();
      ctx.rotate(timeSec * 0.9);
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([20, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, ez.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Charge progress arc
      ctx.strokeStyle = '#22ffa8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, ez.radius - 8, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#e8fff5';
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pct > 0 ? `${Math.round(pct * 100)}%` : 'FAROL', 0, 0);
      ctx.restore();
    }

    // Meteor ground telegraphs (vibrant crimson-rose danger)
    for (const m of this.meteors) {
      const progress = 1 - m.timer / m.duration;
      ctx.save();
      ctx.strokeStyle = '#ff1e56';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 30, 86, ${0.14 + progress * 0.34})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius * progress, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Explosive Elite delayed blast rings (vibrant crimson-rose danger)
    for (const b of this.delayedBlasts) {
      const progress = 1 - b.timer / b.duration;
      ctx.save();
      ctx.strokeStyle = '#ff3b6b';
      ctx.lineWidth = 2.8;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = `rgba(255, 30, 86, ${0.14 + progress * 0.34})`;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * progress, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Sweeping Lasers (vibrant crimson-rose danger)
    for (const l of this.lasers) {
      const ex = l.originX + Math.cos(l.angle) * l.length;
      const ey = l.originY + Math.sin(l.angle) * l.length;
      ctx.save();
      if (l.warnTimer > 0) {
        ctx.strokeStyle = `rgba(255, 30, 86, ${0.42 + 0.4 * Math.sin(timeSec * 30)})`;
        ctx.lineWidth = 3;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.moveTo(l.originX, l.originY);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(255, 42, 85, 0.55)';
        ctx.lineWidth = 18;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(l.originX, l.originY);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        ctx.strokeStyle = '#fff0f3';
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.fillStyle = '#ff2a55';
      ctx.beginPath();
      ctx.arc(l.originX, l.originY, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Destructible World Props
    for (const p of this.props) {
      const bob = Math.sin(p.bobPhase) * 3;
      const cracked = p.hp <= p.maxHp * 0.55;
      const key =
        p.kind === 'crystal'
          ? cracked
            ? 'prop_crystal_cracked'
            : 'prop_crystal'
          : cracked
            ? 'prop_capsule_cracked'
            : 'prop_capsule';
      atlas.draw(ctx, key, p.x, p.y + bob, 48, 48, 0, p.hitFlashTimer > 0, 1);
    }
  }
}

function pointToLineDist(
  px: number,
  py: number,
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  length: number,
): number {
  const vx = px - ox;
  const vy = py - oy;
  const t = clamp(vx * dx + vy * dy, 0, length);
  const cx = ox + dx * t;
  const cy = oy + dy * t;
  return Math.hypot(px - cx, py - cy);
}
