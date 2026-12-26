import type { SpriteAtlas } from '../art/atlas.ts';

export type PickupKind =
  | 'xp'
  | 'fragment'
  | 'chest'
  | 'global_magnet'
  | 'screen_bomb'
  | 'heal_core'
  | 'frenzy';

export interface Pickup {
  kind: PickupKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  magnetized: boolean;
  age: number;
  life: number;
}

export function renderPickup(
  ctx: CanvasRenderingContext2D,
  item: Pickup,
  atlas: SpriteAtlas,
): void {
  const bob = Math.sin(item.age * 5.2) * 2.5;
  const y = item.y + bob;

  if (item.kind === 'xp') {
    const big = item.value >= 12;
    const size = big ? 20 : item.value >= 7 ? 17 : 14;
    const key = big ? 'pickup_xp_large' : 'pickup_xp_small';
    atlas.draw(ctx, key, item.x, y, size, size, 0, false, 1);
  } else if (item.kind === 'fragment') {
    atlas.draw(ctx, 'pickup_fragment', item.x, y, 24, 24, item.age * 1.4, false, 1);
  } else if (item.kind === 'chest') {
    const pulse = 1 + 0.09 * Math.sin(item.age * 7);
    atlas.draw(ctx, 'pickup_chest', item.x, y, 42 * pulse, 42 * pulse, 0, false, 1);
  } else if (item.kind === 'global_magnet') {
    const pulse = 1 + 0.08 * Math.sin(item.age * 6);
    atlas.draw(ctx, 'powerup_magnet', item.x, y, 30 * pulse, 30 * pulse, 0, false, 1);
  } else if (item.kind === 'screen_bomb') {
    const pulse = 1 + 0.1 * Math.sin(item.age * 8);
    atlas.draw(ctx, 'powerup_bomb', item.x, y, 30 * pulse, 30 * pulse, 0, false, 1);
  } else if (item.kind === 'heal_core') {
    const pulse = 1 + 0.08 * Math.sin(item.age * 6);
    atlas.draw(ctx, 'powerup_heal', item.x, y, 30 * pulse, 30 * pulse, 0, false, 1);
  } else if (item.kind === 'frenzy') {
    const pulse = 1 + 0.12 * Math.sin(item.age * 9);
    atlas.draw(ctx, 'powerup_frenzy', item.x, y, 32 * pulse, 32 * pulse, 0, false, 1);
  }
}
