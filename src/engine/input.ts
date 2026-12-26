import type { CanvasViewport } from './canvas.ts';
import type { Vec2 } from './math.ts';

export interface InputCallbacks {
  onFirstGesture?: () => void;
  onPauseRequest?: () => void;
  onAutoPause?: () => void;
  onToggleMute?: () => void;
  onPointerReleaseSlowMo?: () => void;
  onDashRequest?: () => void;
}

const JOYSTICK_RADIUS = 56;
const JOYSTICK_DEADZONE = 6;
const JOYSTICK_FOLLOW_RADIUS = 96;

export class InputController {
  private readonly viewport: CanvasViewport;
  private readonly callbacks: InputCallbacks;

  private activePointerId: number | null = null;
  private origin: Vec2 = { x: 0, y: 0 };
  private thumb: Vec2 = { x: 0, y: 0 };
  private pointerVector: Vec2 = { x: 0, y: 0 };
  private enabled = false;

  private readonly keysDown = new Set<string>();
  private lastTapAt = 0;
  private lastTapX = 0;
  private lastTapY = 0;

  constructor(viewport: CanvasViewport, callbacks: InputCallbacks) {
    this.viewport = viewport;
    this.callbacks = callbacks;

    const canvas = this.viewport.canvas;
    canvas.addEventListener('pointerdown', this.onPointerDown, { passive: false });
    window.addEventListener('pointermove', this.onPointerMove, { passive: false });
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.resetPointer();
    }
  }

  public resetPointer(): void {
    this.activePointerId = null;
    this.pointerVector.x = 0;
    this.pointerVector.y = 0;
  }

  public isTouchActive(): boolean {
    return this.activePointerId !== null;
  }

  public getMoveVector(): Vec2 {
    if (!this.enabled) {
      return { x: 0, y: 0 };
    }

    if (this.activePointerId !== null) {
      return { x: this.pointerVector.x, y: this.pointerVector.y };
    }

    let kx = 0;
    let ky = 0;
    if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) kx -= 1;
    if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) kx += 1;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) ky -= 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) ky += 1;

    const len = Math.hypot(kx, ky);
    if (len > 0) {
      return { x: kx / len, y: ky / len };
    }

    return { x: 0, y: 0 };
  }

  private readonly onPointerDown = (e: PointerEvent): void => {
    this.callbacks.onFirstGesture?.();
    if (!this.enabled) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();

    this.activePointerId = e.pointerId;
    const pos = this.viewport.clientToCanvas(e.clientX, e.clientY);

    const now = performance.now();
    const dtTap = now - this.lastTapAt;
    const dTap = Math.hypot(pos.x - this.lastTapX, pos.y - this.lastTapY);
    if (dtTap > 40 && dtTap <= 260 && dTap <= 52) {
      this.callbacks.onDashRequest?.();
      this.lastTapAt = 0;
    } else {
      this.lastTapAt = now;
      this.lastTapX = pos.x;
      this.lastTapY = pos.y;
    }

    this.origin.x = pos.x;
    this.origin.y = pos.y;
    this.thumb.x = pos.x;
    this.thumb.y = pos.y;
    this.pointerVector.x = 0;
    this.pointerVector.y = 0;

    try {
      this.viewport.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if synthetic event cannot be captured
    }
  };

  private readonly onPointerMove = (e: PointerEvent): void => {
    if (this.activePointerId === null || e.pointerId !== this.activePointerId) return;
    if (!this.enabled) return;
    e.preventDefault();

    const pos = this.viewport.clientToCanvas(e.clientX, e.clientY);
    let dx = pos.x - this.origin.x;
    let dy = pos.y - this.origin.y;
    let distance = Math.hypot(dx, dy);

    // Floating joystick gently follows thumb if pulled far so sharp reversals stay easy
    if (distance > JOYSTICK_FOLLOW_RADIUS) {
      const pull = distance - JOYSTICK_FOLLOW_RADIUS;
      this.origin.x += (dx / distance) * pull;
      this.origin.y += (dy / distance) * pull;
      dx = pos.x - this.origin.x;
      dy = pos.y - this.origin.y;
      distance = Math.hypot(dx, dy);
    }

    if (distance <= JOYSTICK_DEADZONE) {
      this.thumb.x = pos.x;
      this.thumb.y = pos.y;
      this.pointerVector.x = 0;
      this.pointerVector.y = 0;
      return;
    }

    const clamped = Math.min(distance, JOYSTICK_RADIUS);
    const nx = dx / distance;
    const ny = dy / distance;
    this.thumb.x = this.origin.x + nx * clamped;
    this.thumb.y = this.origin.y + ny * clamped;

    const strength = (clamped - JOYSTICK_DEADZONE) / (JOYSTICK_RADIUS - JOYSTICK_DEADZONE);
    const eased = Math.min(1, Math.max(0, strength));
    this.pointerVector.x = nx * eased;
    this.pointerVector.y = ny * eased;
  };

  private readonly onPointerUp = (e: PointerEvent): void => {
    if (this.activePointerId === null || e.pointerId !== this.activePointerId) return;
    const hadMotion = Math.hypot(this.pointerVector.x, this.pointerVector.y) > 0.08;
    this.resetPointer();
    if (this.enabled && hadMotion) {
      this.callbacks.onPointerReleaseSlowMo?.();
    }
  };

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    this.callbacks.onFirstGesture?.();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      this.callbacks.onPauseRequest?.();
      return;
    }
    if (e.code === 'KeyM') {
      this.callbacks.onToggleMute?.();
      return;
    }
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      this.callbacks.onDashRequest?.();
      return;
    }
    this.keysDown.add(e.code);
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.code);
  };

  private readonly onWindowBlur = (): void => {
    this.keysDown.clear();
    this.resetPointer();
    this.callbacks.onAutoPause?.();
  };

  private readonly onVisibilityChange = (): void => {
    if (document.hidden) {
      this.keysDown.clear();
      this.resetPointer();
      this.callbacks.onAutoPause?.();
    }
  };

  public render(ctx: CanvasRenderingContext2D): void {
    if (!this.enabled || this.activePointerId === null) return;

    ctx.save();
    // Outer floating base ring
    ctx.beginPath();
    ctx.arc(this.origin.x, this.origin.y, JOYSTICK_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 240, 255, 0.05)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.34)';
    ctx.stroke();

    // Inner subtle tether line
    ctx.beginPath();
    ctx.moveTo(this.origin.x, this.origin.y);
    ctx.lineTo(this.thumb.x, this.thumb.y);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
    ctx.stroke();

    // Center dot
    ctx.beginPath();
    ctx.arc(this.origin.x, this.origin.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 240, 255, 0.45)';
    ctx.fill();

    // Thumb knob
    const glow = ctx.createRadialGradient(
      this.thumb.x,
      this.thumb.y,
      4,
      this.thumb.x,
      this.thumb.y,
      30,
    );
    glow.addColorStop(0, 'rgba(0, 240, 255, 0.45)');
    glow.addColorStop(1, 'rgba(0, 240, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.thumb.x, this.thumb.y, 30, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(this.thumb.x, this.thumb.y, 20, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10, 22, 34, 0.72)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#00f0ff';
    ctx.stroke();

    ctx.restore();
  }

  public destroy(): void {
    const canvas = this.viewport.canvas;
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
  }
}
