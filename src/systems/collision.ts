import { createEnemy, type Enemy } from '../entities/enemy.ts';
import {
  spawnBurst,
  spawnDamageText,
  type FloatingText,
  type Particle,
  type ShockwaveRing,
} from '../entities/particle.ts';
import type { Pickup } from '../entities/pickup.ts';
import type { Player } from '../entities/player.ts';
import type { Projectile } from '../entities/projectile.ts';
import { clamp, distSq, randRange, WORLD_HALF_SIZE } from '../engine/math.ts';
import type { EventCallbacks, WorldEventSystem } from './events.ts';

export interface CollisionCallbacks {
  onHitSound: (isCrit: boolean) => void;
  onKillSound: () => void;
  onBossExplosion: (boss: Enemy) => void;
  onXpPickup: () => void;
  onFragmentPickup: () => void;
  onChestPickup: () => void;
  onPowerupPickup: (label: string) => void;
  onScreenBomb: () => void;
  onPlayerHurt: (shieldAbsorbed: boolean) => void;
  onPlayerDeath: () => void;
  onLevelUp: () => void;
  onCameraShake: (intensity: number, duration: number) => void;
  onHitstop: (durationSec: number) => void;
}

export function applyDamageToEnemy(
  enemy: Enemy,
  rawDamage: number,
  knockDirX: number,
  knockDirY: number,
  knockPower: number,
  player: Player,
  enemies: Enemy[],
  pickups: Pickup[],
  particles: Particle[],
  texts: FloatingText[],
  rings: ShockwaveRing[],
  events: WorldEventSystem,
  elapsedSec: number,
  corruptionLevel: number,
  callbacks: CollisionCallbacks,
  forceCrit = false,
): void {
  if (enemy.hp <= 0) return;

  const isCrit = forceCrit || Math.random() < player.critChance;
  const finalDamage = Math.max(
    1,
    Math.round(rawDamage * (isCrit ? player.critMultiplier : 1) * randRange(0.94, 1.06)),
  );

  enemy.hp -= finalDamage;
  enemy.hitFlashTimer = 0.09;

  const effectiveKnock = knockPower * (1 - enemy.knockResist);
  enemy.knockVx += knockDirX * effectiveKnock;
  enemy.knockVy += knockDirY * effectiveKnock;

  spawnDamageText(
    texts,
    enemy.x,
    enemy.y - enemy.radius * 0.4,
    finalDamage,
    isCrit,
    undefined,
    enemy.id,
  );
  callbacks.onHitSound(isCrit);

  if (enemy.hp > 0) {
    spawnBurst(particles, enemy.x, enemy.y, isCrit ? '#ffe066' : enemy.color, isCrit ? 6 : 3, 45, 140, 1.5, 3);
    return;
  }

  // Handle death
  player.kills += 1;
  player.score += Math.round(enemy.scoreValue * (1 + corruptionLevel * 0.35));

  // Explosive Elite spawns delayed blast hazard
  if (enemy.eliteModifier === 'explosive') {
    events.queueDelayedBlast(enemy.x, enemy.y, 82, 20 + corruptionLevel * 3);
  }

  if (enemy.type === 'boss') {
    callbacks.onBossExplosion(enemy);
    callbacks.onHitstop(0.028);
    callbacks.onCameraShake(20, 0.58);

    spawnBurst(particles, enemy.x, enemy.y, '#ff1744', 44, 70, 350, 2.5, 6.5, 0.35, 0.85);
    spawnBurst(particles, enemy.x, enemy.y, '#ffb800', 34, 60, 300, 2.5, 5.5, 0.35, 0.78);
    rings.push({
      x: enemy.x,
      y: enemy.y,
      radius: 18,
      maxRadius: 240,
      color: '#ffb800',
      life: 0.55,
      maxLife: 0.55,
      lineWidth: 10,
    });

    pickups.push({
      kind: 'chest',
      x: enemy.x,
      y: enemy.y,
      vx: 0,
      vy: 0,
      value: 1,
      magnetized: false,
      age: 0,
      life: 120,
    });

    const fragBonus = Math.round(3 * player.fragmentMultiplier * (1 + corruptionLevel * 0.3));
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      pickups.push({
        kind: 'fragment',
        x: enemy.x + Math.cos(a) * 26,
        y: enemy.y + Math.sin(a) * 26,
        vx: Math.cos(a) * 90,
        vy: Math.sin(a) * 90,
        value: Math.max(2, fragBonus),
        magnetized: false,
        age: 0,
        life: 60,
      });
    }

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6 + 0.5;
      pickups.push({
        kind: 'xp',
        x: enemy.x + Math.cos(a) * 32,
        y: enemy.y + Math.sin(a) * 32,
        vx: Math.cos(a) * 110,
        vy: Math.sin(a) * 110,
        value: 16,
        magnetized: false,
        age: 0,
        life: 60,
      });
    }
    return;
  }

  callbacks.onKillSound();
  callbacks.onCameraShake(enemy.type === 'tank' || enemy.eliteModifier !== 'none' ? 4.8 : 2.1, 0.1);
  spawnBurst(
    particles,
    enemy.x,
    enemy.y,
    enemy.color,
    enemy.type === 'tank' ? 18 : 11,
    55,
    210,
    2,
    4.5,
  );

  // Splitter divides into 3 mini-splitters
  if (enemy.type === 'splitter') {
    const diff = 1 + elapsedSec / 75;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + Math.random() * 0.4;
      const child = createEnemy(
        'mini_splitter',
        clamp(enemy.x + Math.cos(a) * 14, -WORLD_HALF_SIZE + 20, WORLD_HALF_SIZE - 20),
        clamp(enemy.y + Math.sin(a) * 14, -WORLD_HALF_SIZE + 20, WORLD_HALF_SIZE - 20),
        diff,
      );
      child.knockVx = Math.cos(a) * 180;
      child.knockVy = Math.sin(a) * 180;
      enemies.push(child);
    }
  }

  pickups.push({
    kind: 'xp',
    x: enemy.x,
    y: enemy.y,
    vx: randRange(-35, 35),
    vy: randRange(-35, 35),
    value: enemy.xpValue,
    magnetized: false,
    age: 0,
    life: 45,
  });

  if (Math.random() < enemy.fragmentChance) {
    const baseVal = enemy.eliteModifier !== 'none' ? 3 : enemy.type === 'tank' ? 2 : 1;
    pickups.push({
      kind: 'fragment',
      x: enemy.x + randRange(-8, 8),
      y: enemy.y + randRange(-8, 8),
      vx: randRange(-55, 55),
      vy: randRange(-55, 55),
      value: Math.max(1, Math.round(baseVal * player.fragmentMultiplier * (1 + corruptionLevel * 0.25))),
      magnetized: false,
      age: 0,
      life: 55,
    });
  }
}

export function resolveEnemySeparation(enemies: Enemy[], dt: number): void {
  const pushRate = 120 * dt;
  const len = enemies.length;
  for (let i = 0; i < len; i++) {
    const a = enemies[i];
    for (let j = i + 1; j < len; j++) {
      const b = enemies[j];
      const minDist = a.radius + b.radius + 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dSq = dx * dx + dy * dy;
      if (dSq > 0 && dSq < minDist * minDist) {
        const d = Math.sqrt(dSq);
        const overlap = (minDist - d) / minDist;
        const nx = dx / d;
        const ny = dy / d;
        const push = overlap * pushRate;
        const wa = 1 - a.knockResist * 0.6;
        const wb = 1 - b.knockResist * 0.6;
        a.x -= nx * push * wa;
        a.y -= ny * push * wa;
        b.x += nx * push * wb;
        b.y += ny * push * wb;
      }
    }
  }
}

export function updateProjectilesAndCollisions(
  player: Player,
  enemies: Enemy[],
  projectiles: Projectile[],
  pickups: Pickup[],
  particles: Particle[],
  texts: FloatingText[],
  rings: ShockwaveRing[],
  events: WorldEventSystem,
  eventCallbacks: EventCallbacks,
  elapsedSec: number,
  corruptionLevel: number,
  dt: number,
  callbacks: CollisionCallbacks,
): void {
  // Damaging wake when player dashes through enemies
  if (player.dashTimer > 0) {
    for (const enemy of enemies) {
      if (enemy.hp <= 0 || enemy.orbitalHitCooldown > 0) continue;
      const hitR = enemy.radius + player.radius + 14;
      if (distSq(player.x, player.y, enemy.x, enemy.y) <= hitR * hitR) {
        enemy.orbitalHitCooldown = 0.24;
        applyDamageToEnemy(
          enemy,
          player.getEffectiveDamage() * 1.4,
          player.dashDirX,
          player.dashDirY,
          320,
          player,
          enemies,
          pickups,
          particles,
          texts,
          rings,
          events,
          elapsedSec,
          corruptionLevel,
          callbacks,
        );
      }
    }
  }

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.prevX = p.x;
    p.prevY = p.y;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;

    if (
      p.life <= 0 ||
      Math.abs(p.x) > WORLD_HALF_SIZE + 80 ||
      Math.abs(p.y) > WORLD_HALF_SIZE + 80
    ) {
      projectiles.splice(i, 1);
      continue;
    }

    if (p.isEnemy) {
      const hitR = p.radius + player.radius - 2;
      if (distSq(p.x, p.y, player.x, player.y) <= hitR * hitR) {
        projectiles.splice(i, 1);
        damagePlayer(player, p.damage, particles, rings, callbacks);
      }
      continue;
    }

    let destroyed = false;

    // Hit destructible world props
    for (const prop of events.props) {
      if (prop.hp <= 0) continue;
      const hitR = p.radius + prop.radius + 2;
      if (distSq(p.x, p.y, prop.x, prop.y) <= hitR * hitR) {
        events.damageProp(prop, p.damage, pickups, particles, eventCallbacks);
        destroyed = true;
        break;
      }
    }
    if (destroyed) {
      projectiles.splice(i, 1);
      continue;
    }

    // Hit enemies
    for (const enemy of enemies) {
      if (enemy.hp <= 0 || p.hitIds.has(enemy.id)) continue;
      const hitR = p.radius + enemy.radius + 2;
      if (distSq(p.x, p.y, enemy.x, enemy.y) <= hitR * hitR) {
        p.hitIds.add(enemy.id);
        const speed = Math.hypot(p.vx, p.vy) || 1;
        applyDamageToEnemy(
          enemy,
          p.damage,
          p.vx / speed,
          p.vy / speed,
          player.knockbackForce,
          player,
          enemies,
          pickups,
          particles,
          texts,
          rings,
          events,
          elapsedSec,
          corruptionLevel,
          callbacks,
        );
        if (p.pierceLeft > 0) {
          p.pierceLeft -= 1;
        } else {
          destroyed = true;
          break;
        }
      }
    }

    if (destroyed) projectiles.splice(i, 1);
  }

  // Contact damage (Vampiric Elites heal themselves on hit!)
  for (const enemy of enemies) {
    if (enemy.hp <= 0) continue;
    const hitR = enemy.radius + player.radius - 3;
    if (distSq(enemy.x, enemy.y, player.x, player.y) <= hitR * hitR) {
      if (enemy.contactCooldown <= 0) {
        enemy.contactCooldown = 0.55;
        if (enemy.eliteModifier === 'vampiric') {
          enemy.hp = Math.min(enemy.maxHp, enemy.hp + Math.round(enemy.maxHp * 0.14));
        }
        damagePlayer(player, enemy.damage, particles, rings, callbacks);
      }
    }
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    if (enemies[i].hp <= 0) enemies.splice(i, 1);
  }

  // Update pickups & powerups
  const magnetDistSq = player.pickupRadius * player.pickupRadius;
  const collectDistSq = (player.radius + 16) * (player.radius + 16);

  for (let i = pickups.length - 1; i >= 0; i--) {
    const item = pickups[i];
    item.age += dt;
    item.life -= dt;
    if (item.life <= 0) {
      pickups.splice(i, 1);
      continue;
    }

    const dx = player.x - item.x;
    const dy = player.y - item.y;
    const dSq = dx * dx + dy * dy;
    const isConsumable =
      item.kind === 'chest' ||
      item.kind === 'global_magnet' ||
      item.kind === 'screen_bomb' ||
      item.kind === 'heal_core' ||
      item.kind === 'frenzy';

    if (!isConsumable && (item.magnetized || dSq <= magnetDistSq)) {
      item.magnetized = true;
      const d = Math.sqrt(dSq) || 1;
      const pullSpeed = 380 + Math.min(420, item.age * 165);
      item.vx = (dx / d) * pullSpeed;
      item.vy = (dy / d) * pullSpeed;
    } else {
      const damp = Math.exp(-5.5 * dt);
      item.vx *= damp;
      item.vy *= damp;
    }

    item.x += item.vx * dt;
    item.y += item.vy * dt;

    if (dSq <= collectDistSq) {
      pickups.splice(i, 1);
      if (item.kind === 'xp') {
        player.xp += item.value * player.xpMultiplier;
        player.score += Math.round(item.value * 2);
        spawnBurst(particles, player.x, player.y, '#22ffa8', 4, 40, 120, 1.5, 3, 0.16, 0.34);
        callbacks.onXpPickup();

        if (player.xp >= player.xpToNext) {
          player.xp -= player.xpToNext;
          player.level += 1;
          player.xpToNext = Math.round(player.xpToNext * 1.27 + 8);
          spawnBurst(particles, player.x, player.y, '#22ffa8', 22, 90, 260, 2, 4.5, 0.25, 0.58);
          spawnBurst(particles, player.x, player.y, '#00f0ff', 14, 70, 220, 2, 4, 0.25, 0.52);
          rings.push({
            x: player.x,
            y: player.y,
            radius: 10,
            maxRadius: 165,
            color: '#22ffa8',
            life: 0.42,
            maxLife: 0.42,
            lineWidth: 6,
          });
          callbacks.onLevelUp();
        }
      } else if (item.kind === 'fragment') {
        player.runFragments += item.value;
        player.score += item.value * 12;
        spawnBurst(particles, player.x, player.y, '#ffb800', 7, 50, 150, 2, 3.8);
        callbacks.onFragmentPickup();
      } else if (item.kind === 'chest') {
        player.runFragments += 5;
        player.score += 150;
        spawnBurst(particles, player.x, player.y, '#ffe066', 24, 80, 260, 2.5, 5);
        rings.push({
          x: player.x,
          y: player.y,
          radius: 14,
          maxRadius: 165,
          color: '#ffe066',
          life: 0.48,
          maxLife: 0.48,
          lineWidth: 7,
        });
        callbacks.onChestPickup();
      } else if (item.kind === 'global_magnet') {
        for (const other of pickups) {
          if (other.kind === 'xp' || other.kind === 'fragment') {
            other.magnetized = true;
          }
        }
        callbacks.onPowerupPickup('ÍMÃ QUÂNTICO ATIVADO!');
      } else if (item.kind === 'screen_bomb') {
        callbacks.onScreenBomb();
        callbacks.onPowerupPickup('PULSO DE EXPURGO!');
      } else if (item.kind === 'heal_core') {
        player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.45));
        spawnBurst(particles, player.x, player.y, '#22ffa8', 18, 60, 190);
        callbacks.onPowerupPickup('NANORREPARO +45% HP!');
      } else if (item.kind === 'frenzy') {
        player.frenzyTimer = 8;
        spawnBurst(particles, player.x, player.y, '#ffe066', 20, 70, 210);
        callbacks.onPowerupPickup('SOBRECARGA NEURAL · DANO 2X!');
      }
    }
  }
}

export function damagePlayer(
  player: Player,
  damage: number,
  particles: Particle[],
  rings: ShockwaveRing[],
  callbacks: CollisionCallbacks,
): void {
  if (player.invulnTimer > 0 || player.hp <= 0) return;

  if (player.shield > 0) {
    player.shield = 0;
    player.shieldRegenCooldown = player.shieldRegenDelay;
    player.invulnTimer = 0.65;
    player.hitFlashTimer = 0.12;
    spawnBurst(particles, player.x, player.y, '#00f0ff', 18, 80, 250, 2, 4.5);
    rings.push({
      x: player.x,
      y: player.y,
      radius: 12,
      maxRadius: 96,
      color: '#00f0ff',
      life: 0.3,
      maxLife: 0.3,
      lineWidth: 5,
    });
    callbacks.onCameraShake(7, 0.2);
    callbacks.onPlayerHurt(true);
    return;
  }

  player.hp = Math.max(0, player.hp - damage);
  player.invulnTimer = 0.46;
  player.hitFlashTimer = 0.14;
  spawnBurst(particles, player.x, player.y, '#ff3355', 14, 70, 220, 2, 4);
  callbacks.onCameraShake(9.5, 0.24);
  callbacks.onPlayerHurt(false);

  if (player.hp <= 0) {
    spawnBurst(particles, player.x, player.y, '#00f0ff', 36, 90, 320, 2.5, 6);
    spawnBurst(particles, player.x, player.y, '#ff3355', 28, 70, 260, 2, 5);
    callbacks.onCameraShake(16, 0.48);
    callbacks.onPlayerDeath();
  }
}
