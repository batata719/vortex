export class CanvasViewport {
  public readonly canvas: HTMLCanvasElement;
  public readonly ctx: CanvasRenderingContext2D;
  public width = 390;
  public height = 693;
  public dpr = 1;

  private readonly observer: ResizeObserver;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.resize();

    this.observer = new ResizeObserver(() => {
      this.resize();
    });
    if (canvas.parentElement) {
      this.observer.observe(canvas.parentElement);
    } else {
      this.observer.observe(canvas);
    }
    window.addEventListener('orientationchange', this.handleWindowResize);
    window.addEventListener('resize', this.handleWindowResize);
  }

  private readonly handleWindowResize = (): void => {
    this.resize();
  };

  public resize(): void {
    const parent = this.canvas.parentElement;
    const rect = parent
      ? parent.getBoundingClientRect()
      : this.canvas.getBoundingClientRect();

    const logicalW = Math.max(1, Math.round(rect.width));
    const logicalH = Math.max(1, Math.round(rect.height));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2.5);

    this.width = logicalW;
    this.height = logicalH;
    this.dpr = nextDpr;

    this.canvas.width = Math.round(logicalW * nextDpr);
    this.canvas.height = Math.round(logicalH * nextDpr);
    this.ctx.setTransform(nextDpr, 0, 0, nextDpr, 0, 0);
  }

  public clientToCanvas(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }

  public destroy(): void {
    this.observer.disconnect();
    window.removeEventListener('orientationchange', this.handleWindowResize);
    window.removeEventListener('resize', this.handleWindowResize);
  }
}
