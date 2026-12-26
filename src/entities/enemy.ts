import type { SpriteAtlas } from '../art/atlas.ts';
import { clamp, WORLD_HALF_SIZE } from '../engine/math.ts';

export type EnemyType =
  | 'swarmer'
  | 'tank'
  | 'dasher'
  | 'splitter'
  | 'mini_splitter'
  | 'boss';

export type EliteModifier = 'none' | 'vampiric' | 'explosive' | 'swift';
export type DashState = 'chase' | 'telegraph' | 'dashing' | 'cooldown';

export interface Enemy {
  id: number;
  type: EnemyType;
  name?: string;
  subtitle?: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  knockVx: number;
  knockVy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  xpValue: number;
  scoreValue: number;
  fragmentChance: number;
  knockResist: number;
  color: string;
  angle: number;
  animPhase: number;
  hitFlashTimer: number;
  contactCooldown: number;
  orbitalHitCooldown: number;
  stunTimer: number;

  // Elite Corruption modifier
  eliteModifier: EliteModifier;

  // Dasher state machine
  dashState: DashState;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;

  // Boss patterns
  bossPatternTimer: number;
  bossRingToggle: boolean;
  bossTier: number;
  isMainBoss: boolean;
}

const BOSS_META = [
  { name: 'NÚCLEO ABISSAL', subtitle: 'Guardião da Fenda 01' },
  { name: 'TITÃ DA FORJA', subtitle: 'Sentinela Solar 02' },
  { name: 'ARQUITETO DO VÓRTICE', subtitle: 'Chefe Principal · Núcleo Omega' },
  { name: 'EMISSÁRIO CORROMPIDO', subtitle: 'Ameaça do Modo Infinito' },
];

let nextEnemyId = 1;

export function createEnemy(
  type: EnemyType,
  x: number,
  y: number,
  difficultyScale: number,
  bossTier = 1,
  eliteModifier: EliteModifier = 'none',
): Enemy {
  const id = nextEnemyId++;
  const base: Enemy = {
    id,
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    knockVx: 0,
    knockVy: 0,
    radius: 13,
    hp: 24,
    maxHp: 24,
    speed: 100,
    damage: 12,
    xpValue: 5,
    scoreValue: 15,
    fragmentChance: 0.16,
    knockResist: 0.1,
    color: '#ff3355',
    angle: 0,
    animPhase: Math.random() * Math.PI * 2,
    hitFlashTimer: 0,
    contactCooldown: 0,
    orbitalHitCooldown: 0,
    stunTimer: 0,
    eliteModifier,
    dashState: 'chase',
    dashTimer: 0,
    dashDirX: 1,
    dashDirY: 0,
    bossPatternTimer: 2.2,
    bossRingToggle: false,
    bossTier,
    isMainBoss: false,
  };

  switch (type) {
    case 'swarmer':
      base.radius = 12;
      base.maxHp = Math.round(22 * difficultyScale);
      base.hp = base.maxHp;
      base.speed = 118 + Math.min(48, (difficultyScale - 1) * 18);
      base.damage = 10;
      base.xpValue = 5;
      base.scoreValue = 15;
      base.fragmentChance = 0.18;
      base.knockResist = 0.05;
      base.color = '#ff3355';
      break;

    case 'tank':
      base.radius = 23;
      base.maxHp = Math.round(138 * difficultyScale);
      base.hp = base.maxHp;
      base.speed = 58 + Math.min(20, (difficultyScale - 1) * 8);
      base.damage = 22;
      base.xpValue = 14;
      base.scoreValue = 65;
      base.fragmentChance = 0.55;
      base.knockResist = 0.85;
      base.color = '#ff7a1a';
      break;

    case 'dasher':
      base.radius = 14;
      base.maxHp = Math.round(48 * difficultyScale);
      base.hp = base.maxHp;
      base.speed = 92;
      base.damage = 18;
      base.xpValue = 10;
      base.scoreValue = 45;
      base.fragmentChance = 0.35;
      base.knockResist = 0.25;
      base.color = '#ff1e42';
      base.dashTimer = 1.4;
      break;

    case 'splitter':
      base.radius = 18;
      base.maxHp = Math.round(64 * difficultyScale);
      base.hp = base.maxHp;
      base.speed = 76;
      base.damage = 14;
      base.xpValue = 9;
      base.scoreValue = 40;
      base.fragmentChance = 0.32;
      base.knockResist = 0.3;
      base.color = '#c8ff2e';
      break;

    case 'mini_splitter':
      base.radius = 9.5;
      base.maxHp = Math.round(16 * difficultyScale);
      base.hp = base.maxHp;
      base.speed = 138;
      base.damage = 8;
      base.xpValue = 3;
      base.scoreValue = 10;
      base.fragmentChance = 0.14;
      base.knockResist = 0;
      base.color = '#e0ff66';
      break;

    case 'boss': {
      const meta = BOSS_META[Math.min(bossTier - 1, BOSS_META.length - 1)];
      base.name = meta.name;
      base.subtitle = meta.subtitle;
      base.isMainBoss = bossTier === 3;
      base.radius = bossTier >= 3 ? 46 : 40;
      base.maxHp = Math.round(860 * Math.pow(1.52, bossTier - 1));
      base.hp = base.maxHp;
      base.speed = 68 + Math.min(30, (bossTier - 1) * 7);
      base.damage = 28 + (bossTier - 1) * 4;
      base.xpValue = 80;
      base.scoreValue = 500 * bossTier;
      base.fragmentChance = 1;
      base.knockResist = 0.96;
      base.color = '#ff1744';
      base.bossPatternTimer = 2.0;
      break;
    }
  }

  // Apply Elite modifier scaling
  if (eliteModifier !== 'none' && type !== 'boss') {
    base.radius = Math.round(base.radius * 1.28);
    base.maxHp = Math.round(base.maxHp * 2.5);
    base.hp = base.maxHp;
    base.damage = Math.round(base.damage * 1.35);
    base.xpValue = Math.round(base.xpValue * 2.4);
    base.scoreValue = Math.round(base.scoreValue * 2.6);
    base.fragmentChance = 1;
    base.knockResist = Math.min(0.92, base.knockResist + 0.35);
    if (eliteModifier === 'swift') {
      base.speed *= 1.42;
    }
  }

  return base;
}

export interface BossAttackEvent {
  type: 'ring';
  x: number;
  y: number;
  count: number;
  angleOffset: number;
  speed: number;
  damage: number;
}

export interface EnemyUpdateCallbacks {
  onDashWarn: () => void;
  onBossAttack: (attack: BossAttackEvent) => void;
}

export function updateEnemy(
  enemy: Enemy,
  playerX: number,
  playerY: number,
  dt: number,
  callbacks: EnemyUpdateCallbacks,
): void {
  enemy.animPhase += dt * 7;
  if (enemy.hitFlashTimer > 0) enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
  if (enemy.contactCooldown > 0) enemy.contactCooldown = Math.max(0, enemy.contactCooldown - dt);
  if (enemy.orbitalHitCooldown > 0) {
    enemy.orbitalHitCooldown = Math.max(0, enemy.orbitalHitCooldown - dt);
  }

  if (enemy.stunTimer > 0) {
    enemy.stunTimer = Math.max(0, enemy.stunTimer - dt);
    const decay = Math.exp(-9 * dt);
    enemy.knockVx *= decay;
    enemy.knockVy *= decay;
    enemy.x += enemy.knockVx * dt;
    enemy.y += enemy.knockVy * dt;
    return;
  }

  const dx = playerX - enemy.x;
  const dy = playerY - enemy.y;
  const distance = Math.hypot(dx, dy) || 1;
  const dirX = dx / distance;
  const dirY = dy / distance;

  if (enemy.type === 'dasher') {
    if (enemy.dashState === 'chase') {
      enemy.vx = dirX * enemy.speed;
      enemy.vy = dirY * enemy.speed;
      enemy.angle = Math.atan2(dirY, dirX);
      enemy.dashTimer -= dt;
      if (distance < 340 && enemy.dashTimer <= 0) {
        enemy.dashState = 'telegraph';
        enemy.dashTimer = 0.65;
        enemy.dashDirX = dirX;
        enemy.dashDirY = dirY;
        enemy.vx = 0;
        enemy.vy = 0;
        callbacks.onDashWarn();
      }
    } else if (enemy.dashState === 'telegraph') {
      enemy.vx = 0;
      enemy.vy = 0;
      enemy.angle = Math.atan2(enemy.dashDirY, enemy.dashDirX);
      enemy.dashTimer -= dt;
      if (enemy.dashTimer <= 0) {
        enemy.dashState = 'dashing';
        enemy.dashTimer = 0.36;
      }
    } else if (enemy.dashState === 'dashing') {
      const dashSpeed = enemy.speed * 4.2;
      enemy.vx = enemy.dashDirX * dashSpeed;
      enemy.vy = enemy.dashDirY * dashSpeed;
      enemy.dashTimer -= dt;
      if (enemy.dashTimer <= 0) {
        enemy.dashState = 'cooldown';
        enemy.dashTimer = 1.1;
      }
    } else {
      enemy.vx = dirX * (enemy.speed * 0.45);
      enemy.vy = dirY * (enemy.speed * 0.45);
      enemy.angle = Math.atan2(dirY, dirX);
      enemy.dashTimer -= dt;
      if (enemy.dashTimer <= 0) {
        enemy.dashState = 'chase';
        enemy.dashTimer = 1.6;
      }
    }
  } else if (enemy.type === 'boss') {
    enemy.vx = dirX * enemy.speed;
    enemy.vy = dirY * enemy.speed;
    enemy.angle += dt * 0.9;

    enemy.bossPatternTimer -= dt;
    if (enemy.bossPatternTimer <= 0) {
      const count = 10 + Math.min(10, (enemy.bossTier - 1) * 2);
      const offset = enemy.bossRingToggle ? Math.PI / count : 0;
      enemy.bossRingToggle = !enemy.bossRingToggle;
      callbacks.onBossAttack({
        type: 'ring',
        x: enemy.x,
        y: enemy.y,
        count,
        angleOffset: offset,
        speed: 195 + Math.min(90, (enemy.bossTier - 1) * 18),
        damage: 15 + Math.min(12, (enemy.bossTier - 1) * 2),
      });
      enemy.bossPatternTimer = Math.max(1.75, 2.75 - (enemy.bossTier - 1) * 0.2);
    }
  } else {
    enemy.vx = dirX * enemy.speed;
    enemy.vy = dirY * enemy.speed;
    if (enemy.type === 'tank') {
      enemy.angle += dt * 0.55;
    } else if (enemy.type === 'splitter' || enemy.type === 'mini_splitter') {
      enemy.angle += dt * (enemy.type === 'splitter' ? 1.6 : 4.1);
    } else {
      enemy.angle = Math.atan2(dirY, dirX);
    }
  }

  const decay = Math.exp(-9 * dt);
  enemy.knockVx *= decay;
  enemy.knockVy *= decay;

  enemy.x += (enemy.vx + enemy.knockVx) * dt;
  enemy.y += (enemy.vy + enemy.knockVy) * dt;

  const limit = WORLD_HALF_SIZE - enemy.radius;
  enemy.x = clamp(enemy.x, -limit, limit);
  enemy.y = clamp(enemy.y, -limit, limit);
}

export function renderEnemy(
  ctx: CanvasRenderingContext2D,
  enemy: Enemy,
  atlas: SpriteAtlas,
  timeSec: number,
): void {
  const isFlash = enemy.hitFlashTimer > 0;
  ctx.save();

  // Elite corruption glowing aura
  if (enemy.eliteModifier !== 'none') {
    const auraColor =
      enemy.eliteModifier === 'vampiric'
        ? '#ff2a55'
        : enemy.eliteModifier === 'explosive'
          ? '#ffb800'
          : '#00f0ff';
    const pulse = 1 + 0.14 * Math.sin(timeSec * 8 + enemy.id);
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.radius * 1.42 * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = auraColor;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Dasher red laser telegraph + charging aura
  if (enemy.type === 'dasher' && enemy.dashState === 'telegraph') {
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 36);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 30, 66, ${0.46 + pulse * 0.48})`;
    ctx.lineWidth = 2.5 + pulse * 1.8;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(enemy.x, enemy.y);
    ctx.lineTo(enemy.x + enemy.dashDirX * 280, enemy.y + enemy.dashDirY * 280);
    ctx.stroke();
    ctx.restore();
    atlas.draw(ctx, 'enemy_dasher_aura', enemy.x, enemy.y, enemy.radius * 3.8, enemy.radius * 3.8, enemy.angle, false, 0.85);
  }

  const size = enemy.radius * 2.55;

  if (enemy.type === 'swarmer') {
    const frameKey = Math.floor(enemy.animPhase) % 2 === 0 ? 'enemy_swarmer_a' : 'enemy_swarmer_b';
    atlas.draw(ctx, frameKey, enemy.x, enemy.y, size, size, enemy.angle, isFlash, 1);
  } else if (enemy.type === 'tank') {
    const damaged = enemy.hp <= enemy.maxHp * 0.55;
    atlas.draw(
      ctx,
      damaged ? 'enemy_tank_cracked' : 'enemy_tank_intact',
      enemy.x,
      enemy.y,
      enemy.radius * 2.38,
      enemy.radius * 2.38,
      enemy.angle,
      isFlash,
      1,
    );
  } else if (enemy.type === 'dasher') {
    atlas.draw(ctx, 'enemy_dasher', enemy.x, enemy.y, enemy.radius * 2.75, enemy.radius * 2.75, enemy.angle, isFlash, 1);
  } else if (enemy.type === 'splitter') {
    atlas.draw(ctx, 'enemy_splitter', enemy.x, enemy.y, enemy.radius * 2.35, enemy.radius * 2.35, enemy.angle, isFlash, 1);
  } else if (enemy.type === 'mini_splitter') {
    atlas.draw(ctx, 'enemy_mini_splitter', enemy.x, enemy.y, enemy.radius * 2.6, enemy.radius * 2.6, enemy.angle, isFlash, 1);
  } else if (enemy.type === 'boss') {
    // Imposing multi-part boss with rotating weapon ring + hull + pulsing exposed core
    const hullVariant = ((enemy.bossTier - 1) % 3) + 1;
    const outerSize = enemy.radius * 2.95;
    const hullSize = enemy.radius * 2.4;
    const corePulse = 1 + 0.14 * Math.sin(timeSec * 8);
    const coreSize = enemy.radius * 1.15 * corePulse;

    const aura = ctx.createRadialGradient(enemy.x, enemy.y, enemy.radius * 0.4, enemy.x, enemy.y, enemy.radius * 1.9);
    aura.addColorStop(0, isFlash ? 'rgba(255,255,255,0.75)' : 'rgba(255,23,68,0.44)');
    aura.addColorStop(1, 'rgba(255,23,68,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.radius * 1.9, 0, Math.PI * 2);
    ctx.fill();

    atlas.draw(ctx, 'boss_outer_ring', enemy.x, enemy.y, outerSize, outerSize, -enemy.angle * 1.25, isFlash, 1);
    atlas.draw(ctx, `boss_hull_${hullVariant}`, enemy.x, enemy.y, hullSize, hullSize, enemy.angle, isFlash, 1);
    atlas.draw(ctx, 'boss_core', enemy.x, enemy.y, coreSize, coreSize, -enemy.angle * 2, isFlash, 1);
  }

  // Electric stun arcs when stunned by Juízo Elétrico
  if (enemy.stunTimer > 0) {
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.radius + 5, timeSec * 12, timeSec * 12 + Math.PI * 1.1);
    ctx.stroke();
  }

  ctx.restore();
}
