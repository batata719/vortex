export type BiomeId = 'abyssal' | 'solar' | 'corrupted';

export interface BiomeDef {
  id: BiomeId;
  name: string;
  accent: string;
  bgBase: string;
  borderColor: string;
}

export const BIOME_DEFS: Record<BiomeId, BiomeDef> = {
  abyssal: {
    id: 'abyssal',
    name: 'SETOR ABISSAL',
    accent: '#00f0ff',
    bgBase: '#05080f',
    borderColor: 'rgba(0, 240, 255, 0.55)',
  },
  solar: {
    id: 'solar',
    name: 'FORJA SOLAR',
    accent: '#ff9900',
    bgBase: '#0d0704',
    borderColor: 'rgba(255, 153, 0, 0.58)',
  },
  corrupted: {
    id: 'corrupted',
    name: 'VAZIO CORROMPIDO',
    accent: '#ff2a55',
    bgBase: '#0c0508',
    borderColor: 'rgba(255, 42, 85, 0.62)',
  },
};

interface DustParticle {
  x: number;
  y: number;
  size: number;
  alpha: number;
  parallax: number;
  tint: string;
}

interface BiomeLayerSet {
  nebula: HTMLCanvasElement;
  ruins: HTMLCanvasElement;
  grid: HTMLCanvasElement;
}

export class BiomeRenderer {
  private readonly layers = new Map<BiomeId, BiomeLayerSet>();
  private readonly dust: DustParticle[] = [];

  private currentBiome: BiomeId = 'abyssal';
  private previousBiome: BiomeId = 'abyssal';
  private transitionProgress = 1;

  constructor() {
    this.buildDust();
    this.bakeBiome('abyssal');
    this.bakeBiome('solar');
    this.bakeBiome('corrupted');
  }

  public reset(): void {
    this.currentBiome = 'abyssal';
    this.previousBiome = 'abyssal';
    this.transitionProgress = 1;
  }

  public getCurrentBiome(elapsedSec: number, infiniteMode: boolean): BiomeDef {
    const id = this.resolveBiomeId(elapsedSec, infiniteMode);
    return BIOME_DEFS[id];
  }

  private resolveBiomeId(elapsedSec: number, infiniteMode: boolean): BiomeId {
    if (infiniteMode || elapsedSec >= 240) return 'corrupted';
    if (elapsedSec >= 120) return 'solar';
    return 'abyssal';
  }

  public update(elapsedSec: number, infiniteMode: boolean, dt: number): BiomeDef | null {
    const target = this.resolveBiomeId(elapsedSec, infiniteMode);
    let changed: BiomeDef | null = null;
    if (target !== this.currentBiome) {
      this.previousBiome = this.currentBiome;
      this.currentBiome = target;
      this.transitionProgress = 0;
      changed = BIOME_DEFS[target];
    }
    if (this.transitionProgress < 1) {
      this.transitionProgress = Math.min(1, this.transitionProgress + dt / 3.5);
    }
    return changed;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number,
    viewW: number,
    viewH: number,
    ambientSec: number,
    menuMode: boolean,
  ): void {
    if (menuMode) {
      // Serene Sanctuary backdrop with slow drifting starlight and soft nebula glow
      const sky = ctx.createLinearGradient(0, 0, 0, viewH);
      sky.addColorStop(0, '#070c18');
      sky.addColorStop(0.45, '#0b1526');
      sky.addColorStop(1, '#050810');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, viewW, viewH);

      const px = Math.sin(ambientSec * 0.14) * 90;
      const py = Math.cos(ambientSec * 0.11) * 70;
      const set = this.layers.get('abyssal');
      if (set) {
        ctx.save();
        ctx.globalAlpha = 0.65;
        this.drawTiled(ctx, set.nebula, px * 0.25, py * 0.25, viewW, viewH);
        ctx.restore();
      }

      ctx.save();
      for (const d of this.dust) {
        const driftY = d.y - ambientSec * 4.5 * d.parallax;
        const sx = ((d.x - px * d.parallax * 0.35) % viewW + viewW) % viewW;
        const sy = ((driftY - py * d.parallax * 0.35) % viewH + viewH) % viewH;
        ctx.globalAlpha = d.alpha * 0.72;
        ctx.fillStyle = d.tint === 'alt' ? '#a6f4ff' : '#dbe8f5';
        ctx.fillRect(sx, sy, d.size, d.size);
      }
      ctx.restore();
      return;
    }

    const curDef = BIOME_DEFS[this.currentBiome];
    ctx.fillStyle = curDef.bgBase;
    ctx.fillRect(0, 0, viewW, viewH);

    if (this.transitionProgress < 1 && this.previousBiome !== this.currentBiome) {
      this.drawBiomeSet(ctx, this.previousBiome, camX, camY, viewW, viewH, 1 - this.transitionProgress);
      this.drawBiomeSet(ctx, this.currentBiome, camX, camY, viewW, viewH, this.transitionProgress);
    } else {
      this.drawBiomeSet(ctx, this.currentBiome, camX, camY, viewW, viewH, 1);
    }

    // Subtle darkening/desaturating veil during combat so entities and red hazards pop clearly
    ctx.fillStyle = 'rgba(5, 7, 12, 0.44)';
    ctx.fillRect(0, 0, viewW, viewH);

    const dustColor =
      this.currentBiome === 'solar'
        ? '#ffd080'
        : this.currentBiome === 'corrupted'
          ? '#ff8099'
          : '#80f4ff';
    ctx.save();
    for (const d of this.dust) {
      const driftY = d.y - (this.currentBiome === 'solar' ? ambientSec * 22 * d.parallax : ambientSec * 6 * d.parallax);
      const sx = ((d.x - camX * d.parallax) % viewW + viewW) % viewW;
      const sy = ((driftY - camY * d.parallax) % viewH + viewH) % viewH;
      ctx.globalAlpha = d.alpha * 0.65;
      ctx.fillStyle = d.tint === 'alt' ? dustColor : '#cfdbe8';
      ctx.fillRect(sx, sy, d.size, d.size);
    }
    ctx.restore();
  }

  private drawBiomeSet(
    ctx: CanvasRenderingContext2D,
    id: BiomeId,
    camX: number,
    camY: number,
    viewW: number,
    viewH: number,
    alpha: number,
  ): void {
    const set = this.layers.get(id);
    if (!set || alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha = alpha;
    // Far nebula layer (slow parallax)
    this.drawTiled(ctx, set.nebula, camX * 0.14, camY * 0.14, viewW, viewH);
    // Mid arcane geometric ruins silhouettes
    this.drawTiled(ctx, set.ruins, camX * 0.34, camY * 0.34, viewW, viewH);
    // Subtle energy circuit grid layer
    this.drawTiled(ctx, set.grid, camX * 0.72, camY * 0.72, viewW, viewH);
    ctx.restore();
  }

  private drawTiled(
    ctx: CanvasRenderingContext2D,
    tile: HTMLCanvasElement,
    scrollX: number,
    scrollY: number,
    viewW: number,
    viewH: number,
  ): void {
    const tw = tile.width;
    const th = tile.height;
    const startX = -(((scrollX % tw) + tw) % tw);
    const startY = -(((scrollY % th) + th) % th);
    for (let x = startX; x < viewW; x += tw) {
      for (let y = startY; y < viewH; y += th) {
        ctx.drawImage(tile, x, y);
      }
    }
  }

  private buildDust(): void {
    for (let i = 0; i < 85; i++) {
      this.dust.push({
        x: Math.random() * 1400,
        y: Math.random() * 1400,
        size: 1 + Math.random() * 2,
        alpha: 0.12 + Math.random() * 0.38,
        parallax: 0.25 + Math.random() * 0.55,
        tint: i % 2 === 0 ? 'alt' : 'base',
      });
    }
  }

  private bakeBiome(id: BiomeId): void {
    // 1. Nebula cloud tile (512x512)
    const nebula = document.createElement('canvas');
    nebula.width = 512;
    nebula.height = 512;
    const nCtx = nebula.getContext('2d')!;

    const blobs =
      id === 'abyssal'
        ? [
            { x: 140, y: 150, r: 190, c: 'rgba(0, 120, 165, 0.18)' },
            { x: 390, y: 360, r: 210, c: 'rgba(0, 175, 140, 0.14)' },
            { x: 260, y: 260, r: 130, c: 'rgba(10, 62, 108, 0.18)' },
          ]
        : id === 'solar'
          ? [
              { x: 150, y: 170, r: 200, c: 'rgba(220, 92, 14, 0.20)' },
              { x: 380, y: 350, r: 215, c: 'rgba(255, 175, 24, 0.14)' },
              { x: 260, y: 90, r: 140, c: 'rgba(165, 42, 8, 0.18)' },
            ]
          : [
              { x: 140, y: 200, r: 210, c: 'rgba(195, 16, 56, 0.21)' },
              { x: 370, y: 340, r: 195, c: 'rgba(0, 185, 130, 0.14)' },
              { x: 270, y: 120, r: 150, c: 'rgba(120, 8, 32, 0.20)' },
            ];

    for (const b of blobs) {
      const grad = nCtx.createRadialGradient(b.x, b.y, 12, b.x, b.y, b.r);
      grad.addColorStop(0, b.c);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      nCtx.fillStyle = grad;
      nCtx.fillRect(0, 0, 512, 512);
    }

    // 2. Geometric arcane ruins tile (512x512)
    const ruins = document.createElement('canvas');
    ruins.width = 512;
    ruins.height = 512;
    const rCtx = ruins.getContext('2d')!;
    rCtx.save();
    if (id === 'abyssal') {
      rCtx.strokeStyle = 'rgba(0, 210, 255, 0.08)';
      rCtx.fillStyle = 'rgba(6, 28, 42, 0.22)';
      rCtx.lineWidth = 2;
      // Sunken monolith rings
      rCtx.beginPath();
      rCtx.arc(256, 256, 118, 0, Math.PI * 2);
      rCtx.stroke();
      rCtx.setLineDash([28, 18]);
      rCtx.beginPath();
      rCtx.arc(256, 256, 148, 0, Math.PI * 2);
      rCtx.stroke();
      rCtx.setLineDash([]);
      // Sunken obelisk slabs
      rCtx.fillRect(68, 84, 52, 12);
      rCtx.strokeRect(68, 84, 52, 12);
      rCtx.fillRect(390, 412, 68, 14);
      rCtx.strokeRect(390, 412, 68, 14);
      this.drawHexOutline(rCtx, 112, 392, 46);
      this.drawHexOutline(rCtx, 404, 108, 38);
    } else if (id === 'solar') {
      rCtx.strokeStyle = 'rgba(255, 165, 38, 0.11)';
      rCtx.fillStyle = 'rgba(42, 18, 4, 0.24)';
      rCtx.lineWidth = 2;
      // Solar foundry turbine rings
      rCtx.beginPath();
      rCtx.arc(256, 256, 134, 0, Math.PI * 2);
      rCtx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        rCtx.beginPath();
        rCtx.moveTo(256 + Math.cos(a) * 112, 256 + Math.sin(a) * 112);
        rCtx.lineTo(256 + Math.cos(a) * 156, 256 + Math.sin(a) * 156);
        rCtx.stroke();
      }
      this.drawHexOutline(rCtx, 94, 96, 52);
      this.drawHexOutline(rCtx, 418, 416, 48);
    } else {
      rCtx.strokeStyle = 'rgba(255, 42, 85, 0.11)';
      rCtx.fillStyle = 'rgba(34, 6, 14, 0.28)';
      rCtx.lineWidth = 2;
      // Shattered corrupted rift obelisks
      rCtx.beginPath();
      rCtx.moveTo(180, 120);
      rCtx.lineTo(310, 180);
      rCtx.lineTo(240, 390);
      rCtx.lineTo(130, 320);
      rCtx.closePath();
      rCtx.fill();
      rCtx.stroke();
      rCtx.strokeStyle = 'rgba(0, 229, 163, 0.10)';
      rCtx.beginPath();
      rCtx.moveTo(400, 70);
      rCtx.lineTo(445, 220);
      rCtx.lineTo(380, 195);
      rCtx.closePath();
      rCtx.stroke();
      rCtx.beginPath();
      rCtx.arc(386, 390, 62, 0.4, 2.7);
      rCtx.stroke();
    }
    rCtx.restore();

    // 3. Subtle energy lattice tile (256x256)
    const grid = document.createElement('canvas');
    grid.width = 256;
    grid.height = 256;
    const gCtx = grid.getContext('2d')!;
    gCtx.strokeStyle =
      id === 'abyssal'
        ? 'rgba(0, 240, 255, 0.045)'
        : id === 'solar'
          ? 'rgba(255, 165, 38, 0.055)'
          : 'rgba(255, 42, 85, 0.055)';
    gCtx.lineWidth = 1;
    gCtx.beginPath();
    gCtx.moveTo(0, 128);
    gCtx.lineTo(256, 128);
    gCtx.moveTo(128, 0);
    gCtx.lineTo(128, 256);
    gCtx.stroke();

    // Corner circuit node crosshairs
    gCtx.strokeStyle =
      id === 'abyssal'
        ? 'rgba(34, 255, 168, 0.11)'
        : id === 'solar'
          ? 'rgba(255, 224, 102, 0.12)'
          : 'rgba(0, 229, 163, 0.11)';
    gCtx.beginPath();
    gCtx.moveTo(120, 128);
    gCtx.lineTo(136, 128);
    gCtx.moveTo(128, 120);
    gCtx.lineTo(128, 136);
    gCtx.stroke();

    this.layers.set(id, { nebula, ruins, grid });
  }

  private drawHexOutline(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
  ): void {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
