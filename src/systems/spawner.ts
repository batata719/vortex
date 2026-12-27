import { createEnemy, type EliteModifier, type Enemy, type EnemyType } from '../entities/enemy.ts';
import { clamp, randRange, WORLD_HALF_SIZE } from '../engine/math.ts';

export class WaveSpawner {
  private spawnTimer = 0.25;
  private nextBossTime = 60;
  private bossCount = 0;

  public reset(): void {
    this.spawnTimer = 0.25;
    this.nextBossTime = 60;
    this.bossCount = 0;
  }

  public spawnBossNow(
    playerX: number,
    playerY: number,
    enemies: Enemy[],
    viewW: number,
    viewH: number,
    onBossSpawn: (boss: Enemy) => void,
    forcedTier?: number,
  ): void {
    this.bossCount = forcedTier ?? this.bossCount + 1;
    const pos = this.pickSpawnPoint(playerX, playerY, viewW, viewH, 10);
    const boss = createEnemy('boss', pos.x, pos.y, 1, this.bossCount);
    enemies.push(boss);
    onBossSpawn(boss);
  }

  public update(
    elapsedSec: number,
    dt: number,
    playerX: number,
    playerY: number,
    enemies: Enemy[],
    viewW: number,
    viewH: number,
    infiniteMode: boolean,
    corruptionLevel: number,
    onBossSpawn: (boss: Enemy) => void,
  ): void {
    if (elapsedSec >= this.nextBossTime) {
      this.nextBossTime += 60;
      this.spawnBossNow(playerX, playerY, enemies, viewW, viewH, onBossSpawn);
    }

    const maxEnemies = Math.min(115, 24 + Math.floor(elapsedSec * 0.65) + corruptionLevel * 8);
    if (enemies.length >= maxEnemies) return;

    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;

    const baseInterval = Math.max(0.38, 1.48 - elapsedSec * 0.0085 - corruptionLevel * 0.04);
    this.spawnTimer = baseInterval;

    const difficulty = (1 + elapsedSec / 74) * (1 + corruptionLevel * 0.22);
    const packSize = elapsedSec < 22 ? 2 : elapsedSec < 45 ? 3 : elapsedSec < 90 ? 3 : elapsedSec < 130 ? 4 : 5;

    for (let i = 0; i < packSize; i++) {
      if (enemies.length >= maxEnemies) break;
      const type = this.rollEnemyType(elapsedSec);
      const elite = this.rollEliteModifier(elapsedSec, infiniteMode, corruptionLevel);
      const pos = this.pickSpawnPoint(playerX, playerY, viewW, viewH, 0);
      enemies.push(createEnemy(type, pos.x, pos.y, difficulty, 1, elite));
    }
  }

  private rollEliteModifier(
    elapsedSec: number,
    infiniteMode: boolean,
    corruptionLevel: number,
  ): EliteModifier {
    let chance = 0;
    if (infiniteMode) {
      chance = Math.min(0.72, 0.28 + corruptionLevel * 0.09);
    } else if (elapsedSec > 90) {
      chance = 0.08;
    } else {
      return 'none';
    }
    if (Math.random() > chance) return 'none';
    const roll = Math.random();
    if (roll < 0.34) return 'vampiric';
    if (roll < 0.68) return 'explosive';
    return 'swift';
  }

  private rollEnemyType(elapsedSec: number): EnemyType {
    const r = Math.random();
    // Gentle progressive onboarding curve: first 45s only basic Swarmers & Splitters
    if (elapsedSec < 22) return 'swarmer';
    if (elapsedSec < 45) return r < 0.75 ? 'swarmer' : 'splitter';
    if (elapsedSec < 65) {
      if (r < 0.56) return 'swarmer';
      if (r < 0.8) return 'splitter';
      return 'tank';
    }
    if (elapsedSec < 90) {
      if (r < 0.44) return 'swarmer';
      if (r < 0.66) return 'splitter';
      if (r < 0.84) return 'dasher';
      return 'tank';
    }
    if (r < 0.36) return 'swarmer';
    if (r < 0.56) return 'splitter';
    if (r < 0.8) return 'dasher';
    return 'tank';
  }

  private pickSpawnPoint(
    playerX: number,
    playerY: number,
    viewW: number,
    viewH: number,
    extraMargin: number,
  ): { x: number; y: number } {
    const spawnDist = Math.hypot(viewW * 0.5, viewH * 0.5) + 46 + extraMargin;
    const angle = randRange(0, Math.PI * 2);
    const limit = WORLD_HALF_SIZE - 55;
    return {
      x: clamp(playerX + Math.cos(angle) * spawnDist, -limit, limit),
      y: clamp(playerY + Math.sin(angle) * spawnDist, -limit, limit),
    };
  }
}
