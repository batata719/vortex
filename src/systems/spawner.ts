import { createEnemy, type Enemy, type EnemyType } from '../entities/enemy.ts';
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

  public update(
    elapsedSec: number,
    dt: number,
    playerX: number,
    playerY: number,
    enemies: Enemy[],
    viewW: number,
    viewH: number,
    onBossSpawn: (boss: Enemy) => void,
  ): void {
    // Guaranteed boss every 60 seconds
    if (elapsedSec >= this.nextBossTime) {
      this.nextBossTime += 60;
      this.bossCount += 1;
      const pos = this.pickSpawnPoint(playerX, playerY, viewW, viewH, 40);
      const boss = createEnemy('boss', pos.x, pos.y, 1, this.bossCount);
      enemies.push(boss);
      onBossSpawn(boss);
    }

    const maxEnemies = Math.min(92, 22 + Math.floor(elapsedSec * 0.6));
    if (enemies.length >= maxEnemies) return;

    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;

    // Responsive early game pace so action and level-ups happen quickly
    const baseInterval = Math.max(0.42, 1.38 - elapsedSec * 0.0085);
    this.spawnTimer = baseInterval;

    const difficulty = 1 + elapsedSec / 75;
    const packSize = elapsedSec < 15 ? 2 : elapsedSec < 45 ? 3 : elapsedSec < 95 ? 4 : 5;

    for (let i = 0; i < packSize; i++) {
      if (enemies.length >= maxEnemies) break;
      const type = this.rollEnemyType(elapsedSec);
      const pos = this.pickSpawnPoint(playerX, playerY, viewW, viewH, 0);
      enemies.push(createEnemy(type, pos.x, pos.y, difficulty));
    }
  }

  private rollEnemyType(elapsedSec: number): EnemyType {
    const r = Math.random();
    if (elapsedSec < 10) {
      return 'swarmer';
    }
    if (elapsedSec < 22) {
      return r < 0.78 ? 'swarmer' : 'splitter';
    }
    if (elapsedSec < 38) {
      if (r < 0.56) return 'swarmer';
      if (r < 0.78) return 'splitter';
      return 'tank';
    }
    if (elapsedSec < 65) {
      if (r < 0.44) return 'swarmer';
      if (r < 0.64) return 'splitter';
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
