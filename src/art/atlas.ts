import { SPRITE_SVGS } from './spritesSvg.ts';

interface AtlasEntry {
  bitmap: HTMLCanvasElement;
  flash: HTMLCanvasElement;
}

export class SpriteAtlas {
  private readonly entries = new Map<string, AtlasEntry>();
  private ready = false;

  public async init(): Promise<void> {
    if (this.ready) return;
    const keys = Object.keys(SPRITE_SVGS);
    await Promise.all(keys.map((key) => this.loadAndBake(key, SPRITE_SVGS[key])));
    this.ready = true;
  }

  public isReady(): boolean {
    return this.ready;
  }

  private async loadAndBake(key: string, svg: string): Promise<void> {
    const size = key.startsWith('boss_') ? 192 : 128;
    const img = new Image();
    const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

    await new Promise<void>((resolve) => {
      img.onload = () => resolve();
      img.onerror = () => resolve();
      img.src = dataUrl;
    });

    if (img.naturalWidth === 0) {
      return;
    }

    const bitmap = document.createElement('canvas');
    bitmap.width = size;
    bitmap.height = size;
    const bCtx = bitmap.getContext('2d');
    if (!bCtx) return;
    bCtx.drawImage(img, 0, 0, size, size);

    // Pre-bake white hit-flash silhouette so flashes are a single fast drawImage
    const flash = document.createElement('canvas');
    flash.width = size;
    flash.height = size;
    const fCtx = flash.getContext('2d');
    if (!fCtx) return;
    fCtx.drawImage(bitmap, 0, 0);
    fCtx.globalCompositeOperation = 'source-in';
    fCtx.fillStyle = '#ffffff';
    fCtx.fillRect(0, 0, size, size);

    this.entries.set(key, { bitmap, flash });
  }

  public draw(
    ctx: CanvasRenderingContext2D,
    key: string,
    x: number,
    y: number,
    width: number,
    height: number,
    angleRad = 0,
    flash = false,
    alpha = 1,
    scaleY = 1,
  ): boolean {
    const entry = this.entries.get(key);
    if (!entry) return false;

    const img = flash ? entry.flash : entry.bitmap;
    ctx.save();
    ctx.translate(x, y);
    if (angleRad !== 0) ctx.rotate(angleRad);
    if (scaleY !== 1) ctx.scale(1, scaleY);
    if (alpha < 1) ctx.globalAlpha = Math.max(0, alpha);
    ctx.drawImage(img, -width * 0.5, -height * 0.5, width, height);
    ctx.restore();
    return true;
  }
}
