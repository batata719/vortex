import type { Enemy } from '../entities/enemy.ts';
import type { LightningArc, ShockwaveRing } from '../entities/particle.ts';
import type { Player } from '../entities/player.ts';
import type { Projectile } from '../entities/projectile.ts';
import { distSq } from '../engine/math.ts';

export interface WeaponCallbacks {
  onDamageEnemy: (
    enemy: Enemy,
    rawDamage: number,
    knockDirX: number,
    knockDirY: number,
    knockPower: number,
  ) => void;
  onShootSound: () => void;
  onLightningSound: () => void;
  onNovaSound: () => void;
  onCameraShake: (intensity: number, duration: number) => void;
}

export function updateWeapons(
  player: Player,
  enemies: Enemy[],
  projectiles: Projectile[],
  rings: ShockwaveRing[],
  arcs: LightningArc[],
  dt: number,
  callbacks: WeaponCallbacks,
): void {
  // 1. Auto-aim primary blaster
  if (player.fireCooldown <= 0 && enemies.length > 0) {
    let nearest: Enemy | null = null;
    let nearestDistSq = Infinity;
    for (const e of enemies) {
      if (e.hp <= 0) continue;
      const d = distSq(player.x, player.y, e.x, e.y);
      if (d < nearestDistSq) {
        nearestDistSq = d;
        nearest = e;
      }
    }

    if (nearest && nearestDistSq < 680 * 680) {
      const baseAngle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
      const count = player.projectileCount;
      const spreadStep = count <= 1 ? 0 : Math.min(0.16, 0.72 / count);

      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) * 0.5) * spreadStep;
        const a = baseAngle + offset;
        const vx = Math.cos(a) * player.projectileSpeed;
        const vy = Math.sin(a) * player.projectileSpeed;
        projectiles.push({
          x: player.x + Math.cos(a) * 16,
          y: player.y + Math.sin(a) * 16,
          prevX: player.x + Math.cos(a) * 8,
          prevY: player.y + Math.sin(a) * 8,
          vx,
          vy,
          radius: 4.5,
          damage: player.baseDamage,
          isEnemy: false,
          life: 1.45,
          pierceLeft: player.projectilePierce,
          hitIds: new Set<number>(),
          color: '#00f0ff',
        });
      }

      player.fireCooldown = 1 / Math.max(0.5, player.fireRate);
      callbacks.onShootSound();
    }
  }

  // 2. Orbital blades collision ticks
  if (player.orbitalCount > 0 && enemies.length > 0) {
    const blades = player.getOrbitalPositions();
    const bladeRadius = 15;
    for (const enemy of enemies) {
      if (enemy.hp <= 0 || enemy.orbitalHitCooldown > 0) continue;
      const hitDist = enemy.radius + bladeRadius;
      const hitDistSq = hitDist * hitDist;
      for (const b of blades) {
        if (distSq(b.x, b.y, enemy.x, enemy.y) <= hitDistSq) {
          const dx = enemy.x - player.x;
          const dy = enemy.y - player.y;
          const len = Math.hypot(dx, dy) || 1;
          callbacks.onDamageEnemy(
            enemy,
            player.baseDamage * player.orbitalDamageMult,
            dx / len,
            dy / len,
            player.knockbackForce * 0.8,
          );
          enemy.orbitalHitCooldown = 0.28;
          break;
        }
      }
    }
  }

  // 3. Chain lightning skill
  if (player.lightningLevel > 0) {
    player.lightningTimer -= dt;
    if (player.lightningTimer <= 0 && enemies.length > 0) {
      const maxJumps = 2 + player.lightningLevel;
      const jumpRangeSq = 215 * 215;
      const hitSet = new Set<number>();

      let currentX = player.x;
      let currentY = player.y;
      const arcPoints: Array<{ x: number; y: number }> = [{ x: currentX, y: currentY }];

      for (let jump = 0; jump < maxJumps; jump++) {
        let best: Enemy | null = null;
        let bestD = jumpRangeSq;
        for (const e of enemies) {
          if (e.hp <= 0 || hitSet.has(e.id)) continue;
          const d = distSq(currentX, currentY, e.x, e.y);
          if (d < bestD) {
            bestD = d;
            best = e;
          }
        }
        if (!best) break;

        hitSet.add(best.id);
        // Add jagged midpoint for electric look
        const mx = (currentX + best.x) * 0.5 + (Math.random() - 0.5) * 28;
        const my = (currentY + best.y) * 0.5 + (Math.random() - 0.5) * 28;
        arcPoints.push({ x: mx, y: my }, { x: best.x, y: best.y });

        const dx = best.x - currentX;
        const dy = best.y - currentY;
        const len = Math.hypot(dx, dy) || 1;
        callbacks.onDamageEnemy(
          best,
          player.baseDamage * (0.95 + player.lightningLevel * 0.28),
          dx / len,
          dy / len,
          90,
        );

        currentX = best.x;
        currentY = best.y;
      }

      if (arcPoints.length > 1) {
        arcs.push({ points: arcPoints, life: 0.16, maxLife: 0.16 });
        callbacks.onLightningSound();
        callbacks.onCameraShake(2.2, 0.08);
      }

      player.lightningTimer = Math.max(0.95, 2.2 - player.lightningLevel * 0.22);
    }
  }

  // 4. Supernova area pulse skill
  if (player.novaLevel > 0) {
    player.novaTimer -= dt;
    if (player.novaTimer <= 0) {
      const radius = 128 + player.novaLevel * 28;
      const radiusSq = radius * radius;
      const damage = player.baseDamage * (1.25 + player.novaLevel * 0.42);

      rings.push({
        x: player.x,
        y: player.y,
        radius: 12,
        maxRadius: radius,
        color: '#ff7a1a',
        life: 0.38,
        maxLife: 0.38,
        lineWidth: 7,
      });

      for (const enemy of enemies) {
        if (enemy.hp <= 0) continue;
        const d = distSq(player.x, player.y, enemy.x, enemy.y);
        if (d <= radiusSq) {
          const dx = enemy.x - player.x;
          const dy = enemy.y - player.y;
          const len = Math.hypot(dx, dy) || 1;
          callbacks.onDamageEnemy(enemy, damage, dx / len, dy / len, 360);
        }
      }

      callbacks.onNovaSound();
      callbacks.onCameraShake(6.8, 0.2);
      player.novaTimer = Math.max(2.0, 4.2 - player.novaLevel * 0.38);
    }
  }
}
