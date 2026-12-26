import { clamp, WORLD_HALF_SIZE } from '../engine/math.ts';

export interface PlayerTrailPoint {
  x: number;
  y: number;
  angle: number;
  alpha: number;
}

export class Player {
  public x = 0;
  public y = 0;
  public vx = 0;
  public vy = 0;
  public angle = -Math.PI / 2;
  public radius = 14;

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
  public pickupRadius = 96;
  public xpMultiplier = 1;

  // Combat stats
  public baseDamage = 20;
  public fireRate = 2.6; // shots per second
  public projectileCount = 1;
  public projectilePierce = 0;
  public projectileSpeed = 660;
  public knockbackForce = 165;
  public critChance = 0.08;
  public critMultiplier = 1.85;

  // Active geometric skills
  public orbitalCount = 0;
  public orbitalAngle = 0;
  public orbitalRadius = 68;
  public orbitalDamageMult = 0.72;

  public lightningLevel = 0;
  public lightningTimer = 1.8;

  public novaLevel = 0;
  public novaTimer = 4.0;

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
    maxHp: number;
    damage: number;
    moveSpeed: number;
    xpMultiplier: number;
  }): void {
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.angle = -Math.PI / 2;

    this.maxHp = stats.maxHp;
    this.hp = stats.maxHp;
    this.shieldMax = 0;
    this.shield = 0;
    this.shieldRegenCooldown = 0;
    this.regenPerSec = 0;
    this.invulnTimer = 0;
    this.hitFlashTimer = 0;

    this.moveSpeed = stats.moveSpeed;
    this.pickupRadius = 96;
    this.xpMultiplier = stats.xpMultiplier;

    this.baseDamage = stats.damage;
    this.fireRate = 2.6;
    this.projectileCount = 1;
    this.projectilePierce = 0;
    this.projectileSpeed = 660;
    this.knockbackForce = 165;
    this.critChance = 0.08;
    this.critMultiplier = 1.85;

    this.orbitalCount = 0;
    this.orbitalAngle = 0;
    this.orbitalRadius = 68;
    this.orbitalDamageMult = 0.72;

    this.lightningLevel = 0;
    this.lightningTimer = 1.6;

    this.novaLevel = 0;
    this.novaTimer = 3.8;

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

  public update(moveX: number, moveY: number, dt: number): void {
    this.pulsePhase += dt * 4.5;

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.fireCooldown > 0) this.fireCooldown -= dt;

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

    // Smooth acceleration/deceleration
    const targetVx = moveX * this.moveSpeed;
    const targetVy = moveY * this.moveSpeed;
    const accel = 1 - Math.exp(-16 * dt);
    this.vx += (targetVx - this.vx) * accel;
    this.vy += (targetVy - this.vy) * accel;

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Keep inside world arena boundary
    const bound = WORLD_HALF_SIZE - this.radius - 12;
    this.x = clamp(this.x, -bound, bound);
    this.y = clamp(this.y, -bound, bound);

    const speed = Math.hypot(this.vx, this.vy);
    if (speed > 18) {
      const targetAngle = Math.atan2(this.vy, this.vx);
      let diff = targetAngle - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.angle += diff * (1 - Math.exp(-14 * dt));
    }

    // Motion afterimage trail
    this.trailAccum += dt;
    if (this.trailAccum >= 0.025 && speed > 45) {
      this.trailAccum = 0;
      this.trail.push({ x: this.x, y: this.y, angle: this.angle, alpha: 0.42 });
      if (this.trail.length > 9) this.trail.shift();
    }
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].alpha -= dt * 2.4;
      if (this.trail[i].alpha <= 0) this.trail.splice(i, 1);
    }

    // Rotate orbital blades
    if (this.orbitalCount > 0) {
      const spinSpeed = 3.1 + Math.min(this.orbitalCount, 6) * 0.25;
      this.orbitalAngle += spinSpeed * dt;
    }
  }

  public getOrbitalPositions(): Array<{ x: number; y: number }> {
    const positions: Array<{ x: number; y: number }> = [];
    if (this.orbitalCount <= 0) return positions;
    for (let i = 0; i < this.orbitalCount; i++) {
      const a = this.orbitalAngle + (i * Math.PI * 2) / this.orbitalCount;
      positions.push({
        x: this.x + Math.cos(a) * this.orbitalRadius,
        y: this.y + Math.sin(a) * this.orbitalRadius,
      });
    }
    return positions;
  }

  public render(ctx: CanvasRenderingContext2D): void {
    ctx.save();

    // Subtle magnet field hint ring
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.pickupRadius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.045)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Afterimage trail
    for (const pt of this.trail) {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.angle);
      ctx.globalAlpha = pt.alpha * 0.65;
      ctx.fillStyle = '#00f0ff';
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(-10, -9);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-10, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Orbital blades
    if (this.orbitalCount > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.orbitalRadius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(34, 255, 168, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      for (let i = 0; i < this.orbitalCount; i++) {
        const a = this.orbitalAngle + (i * Math.PI * 2) / this.orbitalCount;
        const bx = this.x + Math.cos(a) * this.orbitalRadius;
        const by = this.y + Math.sin(a) * this.orbitalRadius;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(a + Math.PI * 0.5);

        const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 18);
        glow.addColorStop(0, 'rgba(34, 255, 168, 0.6)');
        glow.addColorStop(1, 'rgba(34, 255, 168, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#22ffa8';
        ctx.beginPath();
        ctx.moveTo(13, 0);
        ctx.lineTo(0, -5);
        ctx.lineTo(-13, 0);
        ctx.lineTo(0, 5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#eafff5';
        ctx.beginPath();
        ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // Active Aegis Shield halo
    if (this.shield > 0) {
      const pulse = 1 + Math.sin(this.pulsePhase) * 0.06;
      ctx.beginPath();
      ctx.arc(this.x, this.y, (this.radius + 9) * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(0, 240, 255, 0.08)';
      ctx.fill();
    }

    // Player neon glow
    const playerGlow = ctx.createRadialGradient(this.x, this.y, 2, this.x, this.y, 34);
    playerGlow.addColorStop(0, this.hitFlashTimer > 0 ? 'rgba(255, 255, 255, 0.75)' : 'rgba(0, 240, 255, 0.42)');
    playerGlow.addColorStop(1, 'rgba(0, 240, 255, 0)');
    ctx.fillStyle = playerGlow;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 34, 0, Math.PI * 2);
    ctx.fill();

    // Ship body
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    const blinking = this.invulnTimer > 0 && Math.floor(this.invulnTimer * 18) % 2 === 0;
    ctx.globalAlpha = blinking ? 0.55 : 1;

    ctx.fillStyle = this.hitFlashTimer > 0 ? '#ffffff' : '#00f0ff';
    ctx.beginPath();
    ctx.moveTo(17, 0);
    ctx.lineTo(-11, -11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-11, 11);
    ctx.closePath();
    ctx.fill();

    // Inner bright core
    ctx.fillStyle = '#e6fdff';
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-3, -4.5);
    ctx.lineTo(-1, 0);
    ctx.lineTo(-3, 4.5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}
