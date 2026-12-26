export type PickupKind = 'xp' | 'fragment' | 'chest';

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

export function renderPickup(ctx: CanvasRenderingContext2D, item: Pickup): void {
  const bob = Math.sin(item.age * 5.2) * 2;
  ctx.save();
  ctx.translate(item.x, item.y + bob);

  if (item.kind === 'xp') {
    const big = item.value >= 12;
    const size = big ? 7.5 : item.value >= 7 ? 6 : 4.8;
    const color = big ? '#00f0ff' : '#22ffa8';
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -size * 1.25);
    ctx.lineTo(size * 0.85, 0);
    ctx.lineTo(0, size * 1.25);
    ctx.lineTo(-size * 0.85, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#eafff9';
    ctx.beginPath();
    ctx.arc(0, -1, size * 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'fragment') {
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 15);
    glow.addColorStop(0, 'rgba(255, 184, 0, 0.65)');
    glow.addColorStop(1, 'rgba(255, 184, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(item.age * 2.2);
    ctx.fillStyle = '#ffb800';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 8);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff5c2';
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(3.5, 0);
    ctx.lineTo(0, 4);
    ctx.lineTo(-3.5, 0);
    ctx.closePath();
    ctx.fill();
  } else if (item.kind === 'chest') {
    // Guaranteed Boss Upgrade Chest
    const pulse = 1 + 0.1 * Math.sin(item.age * 7);
    ctx.scale(pulse, pulse);

    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
    glow.addColorStop(0, 'rgba(255, 224, 102, 0.78)');
    glow.addColorStop(0.6, 'rgba(255, 184, 0, 0.25)');
    glow.addColorStop(1, 'rgba(255, 184, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1c170b';
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-12, -9, 24, 18, 4);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#ffb800';
    ctx.beginPath();
    ctx.moveTo(-12, -1);
    ctx.lineTo(12, -1);
    ctx.stroke();

    ctx.fillStyle = '#ffe066';
    ctx.fillRect(-3, -4, 6, 6);
  }

  ctx.restore();
}
