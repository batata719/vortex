export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  drag: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  targetId?: number;
  accumValue?: number;
  age?: number;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  lineWidth: number;
}

export interface LightningArc {
  points: Array<{ x: number; y: number }>;
  life: number;
  maxLife: number;
  color?: string;
}

export function spawnBurst(
  particles: Particle[],
  x: number,
  y: number,
  color: string,
  count: number,
  speedMin: number,
  speedMax: number,
  sizeMin = 2,
  sizeMax = 4.5,
  lifeMin = 0.22,
  lifeMax = 0.55,
): void {
  const MAX_PARTICLES = 320;
  for (let i = 0; i < count; i++) {
    if (particles.length >= MAX_PARTICLES) {
      particles.shift();
    }
    const angle = Math.random() * Math.PI * 2;
    const speed = speedMin + Math.random() * (speedMax - speedMin);
    const maxLife = lifeMin + Math.random() * (lifeMax - lifeMin);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: sizeMin + Math.random() * (sizeMax - sizeMin),
      color,
      alpha: 1,
      life: maxLife,
      maxLife,
      drag: 3.4,
    });
  }
}

export function spawnDamageText(
  texts: FloatingText[],
  x: number,
  y: number,
  damage: number,
  isCrit: boolean,
  customColor?: string,
  targetId?: number,
): void {
  // Merge rapid hits on the same target to prevent number clutter
  if (targetId !== undefined) {
    for (let i = texts.length - 1; i >= 0; i--) {
      const existing = texts[i];
      if (existing.targetId === targetId && (existing.age ?? 0) < 0.25) {
        const nextTotal = (existing.accumValue ?? damage) + damage;
        existing.accumValue = nextTotal;
        existing.text = isCrit ? `${nextTotal}!` : `${nextTotal}`;
        existing.x = existing.x * 0.4 + x * 0.6;
        existing.y = existing.y * 0.4 + (y - 10) * 0.6;
        if (isCrit) {
          existing.color = customColor ?? '#ffe066';
          existing.size = 16;
        }
        existing.life = Math.min(existing.maxLife, existing.life + 0.12);
        return;
      }
    }
  }

  if (texts.length >= 18) {
    texts.shift();
  }
  const maxLife = isCrit ? 0.64 : 0.48;
  texts.push({
    x: x + (Math.random() - 0.5) * 10,
    y: y - 10,
    vy: isCrit ? -62 : -44,
    text: isCrit ? `${damage}!` : `${damage}`,
    color: customColor ?? (isCrit ? '#ffe066' : '#eef4ff'),
    size: isCrit ? 16 : 12,
    life: maxLife,
    maxLife,
    targetId,
    accumValue: damage,
    age: 0,
  });
}

export function updateEffects(
  particles: Particle[],
  texts: FloatingText[],
  rings: ShockwaveRing[],
  arcs: LightningArc[],
  dt: number,
): void {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    const damp = Math.exp(-p.drag * dt);
    p.vx *= damp;
    p.vy *= damp;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.alpha = p.life / p.maxLife;
  }

  for (let i = texts.length - 1; i >= 0; i--) {
    const t = texts[i];
    t.life -= dt;
    t.age = (t.age ?? 0) + dt;
    if (t.life <= 0) {
      texts.splice(i, 1);
      continue;
    }
    t.y += t.vy * dt;
    t.vy *= Math.exp(-2.8 * dt);
  }

  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.life -= dt;
    if (r.life <= 0) {
      rings.splice(i, 1);
      continue;
    }
    const progress = 1 - r.life / r.maxLife;
    const easeOut = 1 - (1 - progress) * (1 - progress);
    r.radius = r.maxRadius * easeOut;
  }

  for (let i = arcs.length - 1; i >= 0; i--) {
    arcs[i].life -= dt;
    if (arcs[i].life <= 0) arcs.splice(i, 1);
  }
}

export function renderEffects(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  texts: FloatingText[],
  rings: ShockwaveRing[],
  arcs: LightningArc[],
): void {
  for (const r of rings) {
    const alpha = Math.max(0, r.life / r.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = r.lineWidth * alpha + 1;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const arc of arcs) {
    if (arc.points.length < 2) continue;
    const alpha = Math.max(0, arc.life / arc.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = arc.color ?? '#00f0ff';
    ctx.lineWidth = arc.color ? 5.5 : 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(arc.points[0].x, arc.points[0].y);
    for (let i = 1; i < arc.points.length; i++) {
      ctx.lineTo(arc.points[i].x, arc.points[i].y);
    }
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of particles) {
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * p.alpha), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of texts) {
    const alpha = Math.min(1, (t.life / t.maxLife) * 1.4);
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${t.size}px "JetBrains Mono", monospace`;
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(7, 7, 12, 0.85)';
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();
}
