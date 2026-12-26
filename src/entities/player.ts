import type { SpriteAtlas } from '../art/atlas.ts';
import { clamp, WORLD_HALF_SIZE } from '../engine/math.ts';
import type { ShipDef, ShipId } from '../systems/storage.ts';

export interface PlayerTrailPoint {
  x: number;
  y: number;
  angle: number;
  alpha: number;
  dash: boolean;
}

export class Player {
  public shipId: ShipId = 'vanguard';
  public x = 0;
  public y = 0;
  public vx = 0;
  public vy = 0;
  public angle = -Math.PI / 2;
  public bankTilt = 0;
  public radius = 15;

  // Health & shield
  public maxHp = 100;
  public hp = 100;
  public shieldMax = 0;
  public shield = 0;
  public shieldRegenCooldown = 0;
  public shieldRegenDelay = 5.5;
  public regenPerSec = 0;
  public invulnTimer = 0;
  public hitFlashTimer = 0;

  // Movement & economy
  public moveSpeed = 235;
  public pickupRadius = 98;
  public xpMultiplier = 1;
  public areaMultiplier = 1;
  public fragmentMultiplier = 1;

  // Active Phase Dash + EMP
  public dashMaxCooldown = 4.5;
  public dashCooldown = 0;
  public dashTimer = 0;
  public dashDirX = 0;
  public dashDirY = -1;

  // Frenzy buff (2x damage for 8s)
  public frenzyTimer = 0;

  // Combat stats
  public baseDamage = 20;
  public fireRate = 2.6;
  public projectileCount = 1;
  public projectilePierce = 0;
  public projectileSpeed = 680;
  public knockbackForce = 165;
  public critChance = 0.08;
  public critMultiplier = 1.85;

  // Active skills
  public orbitalCount = 0;
  public orbitalAngle = 0;
  public orbitalRadius = 70;
  public orbitalDamageMult = 0.78;
  public fireTrailTick = 0;

  public lightningLevel = 0;
  public lightningTimer = 1.6;

  public novaLevel = 0;
  public novaTimer = 3.8;

  // Weapon Evolutions
  public evoPlasmaStorm = false;
  public evoSerratedVortex = false;
  public evoElectricJudgment = false;
  public evoBloodNova = false;

  public fireCooldown = 0;

  // Progression
  public level = 1;
  public xp = 0;
  public xpToNext = 18;
  public kills = 0;
  public runFragments = 0;
  public score = 0;

  public readonly trail: PlayerTrailPoint[] = [];
  private trailAccum = 0;
  public pulsePhase = 0;

  public reset(stats: {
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
  }): void {
    this.shipId = stats.ship.id;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.angle = -Math.PI / 2;
    this.bankTilt = 0;

    this.maxHp = stats.maxHp;
    this.hp = stats.maxHp;
    this.shieldMax = stats.startsWithShield ? 1 : 0;
    this.shield = this.shieldMax;
    this.shieldRegenCooldown = 0;
    this.shieldRegenDelay = 5.5;
    this.regenPerSec = 0;
    this.invulnTimer = 0;
    this.hitFlashTimer = 0;

    this.moveSpeed = stats.moveSpeed;
    this.pickupRadius = 98;
    this.xpMultiplier = stats.xpMultiplier;
    this.areaMultiplier = stats.areaMultiplier;
    this.fragmentMultiplier = stats.fragmentMultiplier;

    this.dashMaxCooldown = stats.dashMaxCooldown;
    this.dashCooldown = 0;
    this.dashTimer = 0;
    this.dashDirX = 0;
    this.dashDirY = -1;

    this.frenzyTimer = 0;

    this.baseDamage = stats.damage;
    this.fireRate = 2.6;
    this.projectileCount = 1;
    this.projectilePierce = 0;
    this.projectileSpeed = 680;
    this.knockbackForce = 165;
    this.critChance = 0.08 + stats.critBonus;
    this.critMultiplier = 1.85;

    this.orbitalCount = 0;
    this.orbitalAngle = 0;
    this.orbitalRadius = 70;
    this.orbitalDamageMult = 0.78;
    this.fireTrailTick = 0;

    this.lightningLevel = 0;
    this.lightningTimer = 1.5;

    this.novaLevel = 0;
    this.novaTimer = 3.6;

    this.evoPlasmaStorm = false;
    this.evoSerratedVortex = false;
    this.evoElectricJudgment = false;
    this.evoBloodNova = false;

    this.fireCooldown = 0.1;

    this.level = 1;
    this.xp = 0;
    this.xpToNext = 18;
    this.kills = 0;
    this.runFragments = 0;
    this.score = 0;

    this.trail.length = 0;
    this.trailAccum = 0;
    this.pulsePhase = 0;
  }

  public getEffectiveDamage(): number {
    return this.frenzyTimer > 0 ? this.baseDamage * 2 : this.baseDamage;
  }

  public canDash(): boolean {
    return this.dashCooldown <= 0 && this.dashTimer <= 0 && this.hp > 0;
  }

  public triggerDash(moveX: number, moveY: number): boolean {
    if (!this.canDash()) return false;
    const len = Math.hypot(moveX, moveY);
    if (len > 0.1) {
      this.dashDirX = moveX / len;
      this.dashDirY = moveY / len;
    } else {
      this.dashDirX = Math.cos(this.angle);
      this.dashDirY = Math.sin(this.angle);
    }
    this.angle = Math.atan2(this.dashDirY, this.dashDirX);
    this.dashTimer = 0.3;
    this.dashCooldown = this.dashMaxCooldown;
    this.invulnTimer = Math.max(this.invulnTimer, 0.42);
    return true;
  }

  public update(moveX: number, moveY: number, dt: number): void {
    this.pulsePhase += dt * 5;

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.frenzyTimer > 0) this.frenzyTimer = Math.max(0, this.frenzyTimer - dt);

    // HP regen
    if (this.regenPerSec > 0 && this.hp > 0 && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + this.regenPerSec * dt);
    }

    // Rechargeable Aegis shield
    if (this.shieldMax > 0 && this.shield < this.shieldMax) {
      if (this.shieldRegenCooldown > 0) {
        this.shieldRegenCooldown -= dt;
      } else {
        this.shield = this.shieldMax;
      }
    }

    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      const dashSpeed = Math.max(620, this.moveSpeed * 2.85);
      this.vx = this.dashDirX * dashSpeed;
      this.vy = this.dashDirY * dashSpeed;
    } else {
      const targetVx = moveX * this.moveSpeed;
      const targetVy = moveY * this.moveSpeed;
      const accel = 1 - Math.exp(-16 * dt);
      this.vx += (targetVx - this.vx) * accel;
      this.vy += (targetVy - this.vy) * accel;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const bound = WORLD_HALF_SIZE - this.radius - 14;
    this.x = clamp(this.x, -bound, bound);
    this.y = clamp(this.y, -bound, bound);

    const speed = Math.hypot(this.vx, this.vy);
    let targetTilt = 0;
    if (speed > 18 && this.dashTimer <= 0) {
      const targetAngle = Math.atan2(this.vy, this.vx);
      let diff = targetAngle - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      targetTilt = clamp(diff * 0.55, -0.26, 0.26);
      this.angle += diff * (1 - Math.exp(-14 * dt));
    }
    this.bankTilt += (targetTilt - this.bankTilt) * (1 - Math.exp(-12 * dt));

    // Motion afterimage trail
    this.trailAccum += dt;
    const minInterval = this.dashTimer > 0 ? 0.016 : 0.028;
    if (this.trailAccum >= minInterval && speed > 45) {
      this.trailAccum = 0;
      this.trail.push({
        x: this.x,
        y: this.y,
        angle: this.angle,
        alpha: this.dashTimer > 0 ? 0.72 : 0.36,
        dash: this.dashTimer > 0,
      });
      if (this.trail.length > 11) this.trail.shift();
    }
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].alpha -= dt * (this.trail[i].dash ? 2.6 : 2.9);
      if (this.trail[i].alpha <= 0) this.trail.splice(i, 1);
    }

    // Rotate orbital blades
    if (this.orbitalCount > 0) {
      const spinSpeed = this.evoSerratedVortex
        ? 4.1
        : 3.1 + Math.min(this.orbitalCount, 6) * 0.25;
      this.orbitalAngle += spinSpeed * dt;
    }
  }

  public getOrbitalPositions(): Array<{ x: number; y: number; angle: number }> {
    const positions: Array<{ x: number; y: number; angle: number }> = [];
    if (this.orbitalCount <= 0) return positions;
    for (let i = 0; i < this.orbitalCount; i++) {
      const a = this.orbitalAngle + (i * Math.PI * 2) / this.orbitalCount;
      positions.push({
        x: this.x + Math.cos(a) * this.orbitalRadius,
        y: this.y + Math.sin(a) * this.orbitalRadius,
        angle: a,
      });
    }
    return positions;
  }

  public render(ctx: CanvasRenderingContext2D, atlas: SpriteAtlas): void {
    const spriteKey = `ship_${this.shipId}`;
    const speed = Math.hypot(this.vx, this.vy);

    ctx.save();

    // Subtle magnet field hint ring
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.pickupRadius, 0, Math.PI * 2);
    ctx.strokeStyle = this.frenzyTimer > 0 ? 'rgba(255, 224, 102, 0.14)' : 'rgba(0, 240, 255, 0.055)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Afterimage trail
    for (const pt of this.trail) {
      atlas.draw(
        ctx,
        spriteKey,
        pt.x,
        pt.y,
        pt.dash ? 46 : 38,
        pt.dash ? 46 : 38,
        pt.angle,
        pt.dash,
        pt.alpha * (pt.dash ? 0.55 : 0.28),
      );
    }

    // Orbital blades (illustrated sawblades when evolved!)
    if (this.orbitalCount > 0) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.orbitalRadius, 0, Math.PI * 2);
      ctx.strokeStyle = this.evoSerratedVortex
        ? 'rgba(255, 122, 26, 0.24)'
        : 'rgba(34, 255, 168, 0.16)';
      ctx.lineWidth = this.evoSerratedVortex ? 2.5 : 1.5;
      ctx.stroke();

      const bladeKey = this.evoSerratedVortex ? 'orbital_blade_evo' : 'orbital_blade';
      const bladeSize = this.evoSerratedVortex ? 48 : 32;
      const positions = this.getOrbitalPositions();
      for (const b of positions) {
        atlas.draw(
          ctx,
          bladeKey,
          b.x,
          b.y,
          bladeSize,
          bladeSize,
          this.pulsePhase * 2.4 + b.angle,
          false,
          1,
        );
      }
    }

    // Dynamic Frenzy Aura
    if (this.frenzyTimer > 0) {
      const fPulse = 1 + Math.sin(this.pulsePhase * 3) * 0.1;
      const fGlow = ctx.createRadialGradient(this.x, this.y, 4, this.x, this.y, 44 * fPulse);
      fGlow.addColorStop(0, 'rgba(255, 224, 102, 0.45)');
      fGlow.addColorStop(1, 'rgba(255, 51, 85, 0)');
      ctx.fillStyle = fGlow;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 44 * fPulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Animated thruster flame plume behind ship
    if (speed > 20 || this.dashTimer > 0) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      const flicker = 0.8 + Math.random() * 0.45;
      const plumeLen = (this.dashTimer > 0 ? 34 : 16 + Math.min(10, speed * 0.03)) * flicker;
      const plumeColor =
        this.frenzyTimer > 0
          ? '#ffe066'
          : this.shipId === 'titan'
            ? '#ff9933'
            : this.shipId === 'specter'
              ? '#22ffa8'
              : '#00f0ff';

      const drawPlume = (offsetY: number): void => {
        ctx.fillStyle = plumeColor;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.moveTo(-14, offsetY - 3.5);
        ctx.lineTo(-14 - plumeLen, offsetY);
        ctx.lineTo(-14, offsetY + 3.5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(-14, offsetY - 1.8);
        ctx.lineTo(-14 - plumeLen * 0.55, offsetY);
        ctx.lineTo(-14, offsetY + 1.8);
        ctx.closePath();
        ctx.fill();
      };

      drawPlume(-5.5);
      drawPlume(5.5);
      ctx.restore();
    }

    // Subtle ground glow under ship
    const glowColor =
      this.hitFlashTimer > 0
        ? 'rgba(255, 255, 255, 0.72)'
        : this.shipId === 'titan'
          ? 'rgba(255, 184, 0, 0.34)'
          : this.shipId === 'specter'
            ? 'rgba(34, 255, 168, 0.34)'
            : 'rgba(0, 240, 255, 0.38)';
    const glow = ctx.createRadialGradient(this.x, this.y, 2, this.x, this.y, 38);
    glow.addColorStop(0, glowColor);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 38, 0, Math.PI * 2);
    ctx.fill();

    // Illustrated Ship Sprite with smooth banking tilt
    const blinking = this.invulnTimer > 0 && this.dashTimer <= 0 && Math.floor(this.invulnTimer * 18) % 2 === 0;
    const scaleY = 1 - Math.abs(this.bankTilt) * 0.42;
    const shipSize = this.shipId === 'titan' ? 54 : 50;
    const drew = atlas.draw(
      ctx,
      spriteKey,
      this.x,
      this.y,
      shipSize,
      shipSize,
      this.angle,
      this.hitFlashTimer > 0,
      blinking ? 0.5 : 1,
      scaleY,
    );

    if (!drew) {
      // Fallback chevron if atlas hasn't finished decoding
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      ctx.fillStyle = this.hitFlashTimer > 0 ? '#ffffff' : '#00f0ff';
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-12, -12);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-12, 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Pulsing central arcane reactor core glint
    const corePulse = 3 + Math.sin(this.pulsePhase * 2) * 1.1;
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(this.x, this.y, corePulse * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Ornate rotating Aegis Shield halo
    if (this.shield > 0) {
      const pulse = 1 + Math.sin(this.pulsePhase) * 0.05;
      atlas.draw(
        ctx,
        'ship_shield_halo',
        this.x,
        this.y,
        (this.radius * 2 + 24) * pulse,
        (this.radius * 2 + 24) * pulse,
        this.pulsePhase * 0.45,
        false,
        0.92,
      );
    }

    ctx.restore();
  }
}
