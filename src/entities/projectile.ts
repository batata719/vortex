export interface Projectile {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  isEnemy: boolean;
  life: number;
  pierceLeft: number;
  hitIds: Set<number>;
  color: string;
}

export function renderProjectile(ctx: CanvasRenderingContext2D, p: Projectile): void {
  ctx.save();
  if (p.isEnemy) {
    // High-contrast vibrant crimson-rose enemy danger orb
    const glow = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.radius * 2.5);
    glow.addColorStop(0, 'rgba(255, 30, 86, 0.88)');
    glow.addColorStop(1, 'rgba(255, 30, 86, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ff1e56';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ff85b3';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#fff0f5';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.44, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Crisp cyan energy bolt with streak trail
    ctx.strokeStyle = p.color;
    ctx.lineWidth = p.radius * 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.prevX, p.prevY);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    ctx.fillStyle = '#eaffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
