import type { Enemy } from '../entities/enemy.ts';
import type { LightningArc, ShockwaveRing } from '../entities/particle.ts';
import type { Player } from '../entities/player.ts';
import type { Projectile } from '../entities/projectile.ts';
import { distSq } from '../engine/math.ts';
import type { FireZone, WorldProp } from './events.ts';

export interface WeaponCallbacks {
  onDamageEnemy: (
    enemy: Enemy,
    rawDamage: number,
    knockDirX: number,
    knockDirY: number,
    knockPower: number,
    forceCrit?: boolean,
  ) => void;
  onHealPlayer: (amount: number) => void;
  onShootSound: () => void;
  onLightningSound: () => void;
  onThunderSound: () => void;
  onNovaSound: () => void;
  onCameraShake: (intensity: number, duration: number) => void;
}

export function updateWeapons(
  player: Player,
  enemies: Enemy[],
  props: WorldProp[],
  fireZones: FireZone[],
  projectiles: Projectile[],
  rings: ShockwaveRing[],
  arcs: LightningArc[],
  dt: number,
  callbacks: WeaponCallbacks,
): void {
  const effDamage = player.getEffectiveDamage();

  // 1. Auto-aim primary blaster / Tempestade de Plasma evolution
  if (player.fireCooldown <= 0 && (enemies.length > 0 || props.length > 0)) {
    let targetX = 0;
    let targetY = 0;
    let found = false;
    let nearestDistSq = 700 * 700;

    for (const e of enemies) {
      if (e.hp <= 0) continue;
      const d = distSq(player.x, player.y, e.x, e.y);
      if (d < nearestDistSq) {
        nearestDistSq = d;
        targetX = e.x;
        targetY = e.y;
        found = true;
      }
    }

    if (!found) {
      for (const p of props) {
        if (p.hp <= 0) continue;
        const d = distSq(player.x, player.y, p.x, p.y);
        if (d < 460 * 460 && d < nearestDistSq) {
          nearestDistSq = d;
          targetX = p.x;
          targetY = p.y;
          found = true;
        }
      }
    }

    if (found) {
      const baseAngle = Math.atan2(targetY - player.y, targetX - player.x);
      const count = player.evoPlasmaStorm
        ? Math.max(player.projectileCount, 4)
        : player.projectileCount;
      const spreadStep = count <= 1 ? 0 : player.evoPlasmaStorm ? 0.08 : Math.min(0.16, 0.72 / count);

      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) * 0.5) * spreadStep;
        const a = baseAngle + offset;
        const speed = player.evoPlasmaStorm ? player.projectileSpeed * 1.28 : player.projectileSpeed;
        projectiles.push({
          x: player.x + Math.cos(a) * 18,
          y: player.y + Math.sin(a) * 18,
          prevX: player.x + Math.cos(a) * 8,
          prevY: player.y + Math.sin(a) * 8,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          radius: player.evoPlasmaStorm ? 6.2 : 4.6,
          damage: effDamage * (player.evoPlasmaStorm ? 1.18 : 1),
          isEnemy: false,
          life: player.evoPlasmaStorm ? 1.65 : 1.45,
          pierceLeft: player.evoPlasmaStorm ? Math.max(player.projectilePierce, 4) : player.projectilePierce,
          hitIds: new Set<number>(),
          color: player.evoPlasmaStorm ? '#ffe066' : player.frenzyTimer > 0 ? '#ffb800' : '#00f0ff',
        });
      }

      player.fireCooldown = 1 / Math.max(0.5, player.fireRate);
      callbacks.onShootSound();
    }
  }

  // 2. Orbital blades / Vórtice Serrilhado evolution (giant sawblades + fire trail)
  if (player.orbitalCount > 0) {
    const blades = player.getOrbitalPositions();
    const bladeRadius = player.evoSerratedVortex ? 24 : 16;

    if (player.evoSerratedVortex) {
      player.fireTrailTick -= dt;
      if (player.fireTrailTick <= 0 && fireZones.length < 36) {
        player.fireTrailTick = 0.24;
        for (const b of blades) {
          fireZones.push({
            x: b.x,
            y: b.y,
            radius: 30 * player.areaMultiplier,
            life: 1.5,
            maxLife: 1.5,
            damage: effDamage * 0.42,
            tickTimer: 0.08,
          });
        }
      }
    }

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
            effDamage * player.orbitalDamageMult,
            dx / len,
            dy / len,
            player.knockbackForce * (player.evoSerratedVortex ? 1.25 : 0.8),
          );
          enemy.orbitalHitCooldown = player.evoSerratedVortex ? 0.2 : 0.28;
          break;
        }
      }
    }
  }

  // 3. Chain lightning / Juízo Elétrico evolution (sky thunderbolts with AoE + stun!)
  if (player.lightningLevel > 0) {
    player.lightningTimer -= dt;
    if (player.lightningTimer <= 0 && enemies.length > 0) {
      if (player.evoElectricJudgment) {
        const strikes = Math.min(enemies.length, 3);
        for (let s = 0; s < strikes; s++) {
          const target = enemies[Math.floor(Math.random() * enemies.length)];
          if (!target || target.hp <= 0) continue;

          // Sky bolt from above viewport down to target
          arcs.push({
            points: [
              { x: target.x + (Math.random() - 0.5) * 40, y: target.y - 420 },
              { x: target.x + (Math.random() - 0.5) * 24, y: target.y - 210 },
              { x: target.x, y: target.y },
            ],
            life: 0.28,
            maxLife: 0.28,
            color: '#ffe066',
          });

          const aoERadius = 96 * player.areaMultiplier;
          rings.push({
            x: target.x,
            y: target.y,
            radius: 10,
            maxRadius: aoERadius,
            color: '#ffe066',
            life: 0.34,
            maxLife: 0.34,
            lineWidth: 6,
          });

          for (const e of enemies) {
            if (e.hp <= 0) continue;
            if (distSq(e.x, e.y, target.x, target.y) <= aoERadius * aoERadius) {
              e.stunTimer = Math.max(e.stunTimer, 1.15);
              callbacks.onDamageEnemy(
                e,
                effDamage * (2.3 + player.lightningLevel * 0.25),
                0,
                0,
                60,
                true,
              );
            }
          }
        }
        callbacks.onThunderSound();
        callbacks.onCameraShake(7.5, 0.22);
        player.lightningTimer = 1.6;
      } else {
        const maxJumps = 2 + player.lightningLevel;
        const jumpRangeSq = 225 * 225;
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
          const mx = (currentX + best.x) * 0.5 + (Math.random() - 0.5) * 28;
          const my = (currentY + best.y) * 0.5 + (Math.random() - 0.5) * 28;
          arcPoints.push({ x: mx, y: my }, { x: best.x, y: best.y });

          const dx = best.x - currentX;
          const dy = best.y - currentY;
          const len = Math.hypot(dx, dy) || 1;
          callbacks.onDamageEnemy(
            best,
            effDamage * (0.95 + player.lightningLevel * 0.28),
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
  }

  // 4. Supernova / Nova Sanguínea evolution (massive lifesteal blast)
  if (player.novaLevel > 0) {
    player.novaTimer -= dt;
    if (player.novaTimer <= 0) {
      const baseRadius = (player.evoBloodNova ? 175 : 130) + player.novaLevel * 28;
      const radius = baseRadius * player.areaMultiplier;
      const radiusSq = radius * radius;
      const damage = effDamage * ((player.evoBloodNova ? 2.15 : 1.3) + player.novaLevel * 0.42);

      rings.push({
        x: player.x,
        y: player.y,
        radius: 12,
        maxRadius: radius,
        color: player.evoBloodNova ? '#ffe066' : '#00d8ff',
        life: player.evoBloodNova ? 0.48 : 0.38,
        maxLife: player.evoBloodNova ? 0.48 : 0.38,
        lineWidth: player.evoBloodNova ? 11 : 7,
      });

      let hits = 0;
      for (const enemy of enemies) {
        if (enemy.hp <= 0) continue;
        if (distSq(player.x, player.y, enemy.x, enemy.y) <= radiusSq) {
          hits += 1;
          const dx = enemy.x - player.x;
          const dy = enemy.y - player.y;
          const len = Math.hypot(dx, dy) || 1;
          callbacks.onDamageEnemy(enemy, damage, dx / len, dy / len, 390);
        }
      }

      if (player.evoBloodNova && hits > 0) {
        callbacks.onHealPlayer(Math.min(18, hits * 2));
      }

      callbacks.onNovaSound();
      callbacks.onCameraShake(player.evoBloodNova ? 9.5 : 6.8, 0.22);
      player.novaTimer = Math.max(
        player.evoBloodNova ? 1.8 : 2.1,
        4.2 - player.novaLevel * 0.38,
      );
    }
  }
}
