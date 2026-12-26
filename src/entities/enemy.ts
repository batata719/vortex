import { clamp, WORLD_HALF_SIZE } from '../engine/math.ts';

export type EnemyType =
  | 'swarmer'
  | 'tank'
  | 'dasher'
  | 'splitter'
  | 'mini_splitter'
  | 'boss';

export type DashState = 'chase' | 'telegraph' | 'dashing' | 'cooldown';

export interface Enemy {
  id: number;
  type: EnemyType;
  name?: string;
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
  hitFlashTimer: number;
  contactCooldown: number;
  orbitalHitCooldown: number;

  // Dasher state machine
  dashState: DashState;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;

  // Boss patterns
  bossPatternTimer: number;
  bossRingToggle: boolean;
  bossTier: number;
}

const BOSS_NAMES = [
  'NÚCLEO ABISSAL',
  'TITÃ DE PLASMA',
  'ARQUITETO VORTEX',
  'OMEGA SINGULAR',
];

let nextEnemyId = 1;

export function createEnemy(
  type: EnemyType,
  x: number,
  y: number,
  difficultyScale: number,
  bossTier = 1,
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
    radius: 12,
    hp: 24,
    maxHp: 24,
    speed: 100,
    damage: 12,
    xpValue: 4,
    scoreValue: 15,
    fragmentChance: 0.16,
    knockResist: 0.1,
    color: '#ff3355',
    angle: 0,
    hitFlashTimer: 0,
    contactCooldown: 0,
    orbitalHitCooldown: 0,
    dashState: 'chase',
    dashTimer: 0,
    dashDirX: 1,
    dashDirY: 0,
    bossPatternTimer: 2.2,
    bossRingToggle: false,
    bossTier,
  };

  switch (type) {
    case 'swarmer':
      base.radius = 11;
      base.maxHp = Math.round(22 * difficultyScale);
      base.hp = base.maxHp;
      base.speed = 118 + Math.min(48, (difficultyScale - 1) * 18);
      base.damage = 10;
      base.xpValue = 5;
      base.scoreValue = 15;
      base.fragmentChance = 0.16;
      base.knockResist = 0.05;
      base.color = '#ff3355';
      break;

    case 'tank':
      base.radius = 22;
      base.maxHp = Math.round(135 * difficultyScale);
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
      base.radius = 13;
      base.maxHp = Math.round(46 * difficultyScale);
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
      base.radius = 17;
      base.maxHp = Math.round(62 * difficultyScale);
      base.hp = base.maxHp;
      base.speed = 76;
      base.damage = 14;
      base.xpValue = 9;
      base.scoreValue = 40;
      base.fragmentChance = 0.3;
      base.knockResist = 0.3;
      base.color = '#c8ff2e';
      break;

    case 'mini_splitter':
      base.radius = 8.5;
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

    case 'boss':
      base.name = BOSS_NAMES[(bossTier - 1) % BOSS_NAMES.length];
      base.radius = 38;
      base.maxHp = Math.round(880 * Math.pow(1.55, bossTier - 1));
      base.hp = base.maxHp;
      base.speed = 68 + Math.min(28, (bossTier - 1) * 7);
      base.damage = 28 + (bossTier - 1) * 4;
      base.xpValue = 75;
      base.scoreValue = 500 * bossTier;
      base.fragmentChance = 1;
      base.knockResist = 0.96;
      base.color = '#ff1744';
      base.bossPatternTimer = 2.0;
      break;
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
  if (enemy.hitFlashTimer > 0) enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
  if (enemy.contactCooldown > 0) enemy.contactCooldown = Math.max(0, enemy.contactCooldown - dt);
  if (enemy.orbitalHitCooldown > 0) {
    enemy.orbitalHitCooldown = Math.max(0, enemy.orbitalHitCooldown - dt);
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
    enemy.angle += dt * 1.15;

    enemy.bossPatternTimer -= dt;
    if (enemy.bossPatternTimer <= 0) {
      const count = 10 + Math.min(8, (enemy.bossTier - 1) * 2);
      const offset = enemy.bossRingToggle ? Math.PI / count : 0;
      enemy.bossRingToggle = !enemy.bossRingToggle;
      callbacks.onBossAttack({
        type: 'ring',
        x: enemy.x,
        y: enemy.y,
        count,
        angleOffset: offset,
        speed: 195 + Math.min(80, (enemy.bossTier - 1) * 18),
        damage: 15 + Math.min(10, (enemy.bossTier - 1) * 2),
      });
      enemy.bossPatternTimer = Math.max(1.85, 2.75 - (enemy.bossTier - 1) * 0.2);
    }
  } else {
    enemy.vx = dirX * enemy.speed;
    enemy.vy = dirY * enemy.speed;
    if (enemy.type === 'tank') {
      enemy.angle += dt * 0.65;
    } else if (enemy.type === 'splitter' || enemy.type === 'mini_splitter') {
      enemy.angle += dt * (enemy.type === 'splitter' ? 1.8 : 4.2);
    } else {
      enemy.angle = Math.atan2(dirY, dirX);
    }
  }

  // Decay knockback
  const decay = Math.exp(-9 * dt);
  enemy.knockVx *= decay;
  enemy.knockVy *= decay;

  enemy.x += (enemy.vx + enemy.knockVx) * dt;
  enemy.y += (enemy.vy + enemy.knockVy) * dt;

  const limit = WORLD_HALF_SIZE - enemy.radius;
  enemy.x = clamp(enemy.x, -limit, limit);
  enemy.y = clamp(enemy.y, -limit, limit);
}

export function renderEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy, timeSec: number): void {
  const isFlash = enemy.hitFlashTimer > 0;
  ctx.save();

  // Dasher red laser telegraph line drawn before body
  if (enemy.type === 'dasher' && enemy.dashState === 'telegraph') {
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 36);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 30, 66, ${0.42 + pulse * 0.45})`;
    ctx.lineWidth = 2.5 + pulse * 1.5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(enemy.x, enemy.y);
    ctx.lineTo(enemy.x + enemy.dashDirX * 260, enemy.y + enemy.dashDirY * 260);
    ctx.stroke();
    ctx.restore();
  }

  ctx.translate(enemy.x, enemy.y);
  ctx.rotate(enemy.angle);

  const fill = isFlash ? '#ffffff' : enemy.color;

  if (enemy.type === 'swarmer') {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(enemy.radius + 3, 0);
    ctx.lineTo(-enemy.radius, -enemy.radius * 0.78);
    ctx.lineTo(-enemy.radius * 0.5, 0);
    ctx.lineTo(-enemy.radius, enemy.radius * 0.78);
    ctx.closePath();
    ctx.fill();
  } else if (enemy.type === 'tank') {
    drawPolygon(ctx, 6, enemy.radius, fill);
    if (!isFlash) {
      ctx.strokeStyle = '#ffd1a3';
      ctx.lineWidth = 2.5;
      drawPolygonStroke(ctx, 6, enemy.radius * 0.62);
    }
  } else if (enemy.type === 'dasher') {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(enemy.radius + 5, 0);
    ctx.lineTo(0, -enemy.radius * 0.85);
    ctx.lineTo(-enemy.radius, 0);
    ctx.lineTo(0, enemy.radius * 0.85);
    ctx.closePath();
    ctx.fill();
    if (!isFlash) {
      ctx.fillStyle = '#ffe5ea';
      ctx.beginPath();
      ctx.arc(2, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (enemy.type === 'splitter' || enemy.type === 'mini_splitter') {
    ctx.fillStyle = fill;
    drawPolygon(ctx, 3, enemy.radius, fill);
    if (!isFlash && enemy.type === 'splitter') {
      ctx.rotate(Math.PI);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2;
      drawPolygonStroke(ctx, 3, enemy.radius * 0.62);
    }
  } else if (enemy.type === 'boss') {
    // Pulsing outer menace aura
    const auraR = enemy.radius * (1.45 + 0.08 * Math.sin(timeSec * 6));
    const aura = ctx.createRadialGradient(0, 0, enemy.radius * 0.4, 0, 0, auraR);
    aura.addColorStop(0, isFlash ? 'rgba(255,255,255,0.75)' : 'rgba(255,23,68,0.42)');
    aura.addColorStop(1, 'rgba(255,23,68,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Octagonal boss hull
    ctx.fillStyle = isFlash ? '#ffffff' : '#1f0b12';
    drawPolygon(ctx, 8, enemy.radius, isFlash ? '#ffffff' : '#1f0b12');
    ctx.lineWidth = 4;
    ctx.strokeStyle = isFlash ? '#ffffff' : '#ff1744';
    drawPolygonStroke(ctx, 8, enemy.radius);

    // Counter-rotating golden inner core
    ctx.rotate(-enemy.angle * 2.2);
    ctx.strokeStyle = isFlash ? '#ffffff' : '#ffb800';
    ctx.lineWidth = 3;
    drawPolygonStroke(ctx, 4, enemy.radius * 0.56);

    ctx.fillStyle = isFlash ? '#ffffff' : '#ffb800';
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  sides: number,
  radius: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (i * Math.PI * 2) / sides;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawPolygonStroke(
  ctx: CanvasRenderingContext2D,
  sides: number,
  radius: number,
): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (i * Math.PI * 2) / sides;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
}
