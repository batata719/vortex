import { clamp, lerp, WORLD_HALF_SIZE } from './math.ts';

export class Camera {
  public x = 0;
  public y = 0;
  public shakeX = 0;
  public shakeY = 0;

  private shakeIntensity = 0;
  private shakeDuration = 0;
  private shakeElapsed = 0;

  public reset(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeIntensity = 0;
    this.shakeDuration = 0;
    this.shakeElapsed = 0;
  }

  public addShake(intensity: number, duration: number): void {
    // Keep stronger active shake rather than overriding with weaker hits
    const remainingPower =
      this.shakeDuration > 0
        ? this.shakeIntensity * Math.max(0, 1 - this.shakeElapsed / this.shakeDuration)
        : 0;
    if (intensity >= remainingPower) {
      this.shakeIntensity = Math.min(24, intensity);
      this.shakeDuration = duration;
      this.shakeElapsed = 0;
    } else {
      this.shakeIntensity = Math.min(24, remainingPower + intensity * 0.25);
    }
  }

  public update(
    targetX: number,
    targetY: number,
    dt: number,
    viewW: number,
    viewH: number,
    realDt: number,
  ): void {
    const smooth = 1 - Math.exp(-9.5 * dt);
    this.x = lerp(this.x, targetX, smooth);
    this.y = lerp(this.y, targetY, smooth);

    const pad = 90;
    const halfW = viewW * 0.5;
    const halfH = viewH * 0.5;
    const maxX = Math.max(0, WORLD_HALF_SIZE + pad - halfW);
    const maxY = Math.max(0, WORLD_HALF_SIZE + pad - halfH);

    this.x = clamp(this.x, -maxX, maxX);
    this.y = clamp(this.y, -maxY, maxY);

    if (this.shakeDuration > 0) {
      this.shakeElapsed += realDt;
      if (this.shakeElapsed >= this.shakeDuration) {
        this.shakeDuration = 0;
        this.shakeIntensity = 0;
        this.shakeX = 0;
        this.shakeY = 0;
      } else {
        const progress = this.shakeElapsed / this.shakeDuration;
        const decay = (1 - progress) * (1 - progress);
        const angle = Math.random() * Math.PI * 2;
        const mag = this.shakeIntensity * decay;
        this.shakeX = Math.cos(angle) * mag;
        this.shakeY = Math.sin(angle) * mag;
      }
    }
  }

  public getOffsetX(viewW: number): number {
    return this.x - viewW * 0.5 + this.shakeX;
  }

  public getOffsetY(viewH: number): number {
    return this.y - viewH * 0.5 + this.shakeY;
  }
}
