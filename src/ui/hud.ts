import type { HudSnapshot } from '../engine/game.ts';
import { formatTime } from '../engine/math.ts';

export class HudController {
  private readonly root = document.getElementById('hud')!;
  private readonly xpFill = document.getElementById('hud-xp-fill')!;
  private readonly levelEl = document.getElementById('hud-level')!;
  private readonly killsEl = document.getElementById('hud-kills')!;
  private readonly fragmentsEl = document.getElementById('hud-fragments')!;
  private readonly timerEl = document.getElementById('hud-timer')!;
  private readonly hpFill = document.getElementById('hud-hp-fill')!;
  private readonly shieldFill = document.getElementById('hud-shield-fill')!;
  private readonly hpText = document.getElementById('hud-hp-text')!;
  private readonly bossBanner = document.getElementById('boss-banner')!;
  private readonly bossName = document.getElementById('boss-name')!;
  private readonly bossHpText = document.getElementById('boss-hp-text')!;
  private readonly bossHpFill = document.getElementById('boss-hp-fill')!;
  private readonly toastEl = document.getElementById('hud-toast')!;

  private readonly soundOnIcon = document.getElementById('icon-sound-on')!;
  private readonly soundOffIcon = document.getElementById('icon-sound-off')!;
  private readonly homeSoundOnIcon = document.getElementById('home-icon-sound-on')!;
  private readonly homeSoundOffIcon = document.getElementById('home-icon-sound-off')!;
  private readonly muteBtn = document.getElementById('btn-mute')!;

  private toastTimer: number | null = null;
  private lastTimerText = '';
  private lastLevel = -1;
  private lastKills = -1;
  private lastFragments = -1;
  private lastHpText = '';

  public setVisible(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
  }

  public setMuted(muted: boolean): void {
    this.soundOnIcon.classList.toggle('hidden', muted);
    this.soundOffIcon.classList.toggle('hidden', !muted);
    this.homeSoundOnIcon.classList.toggle('hidden', muted);
    this.homeSoundOffIcon.classList.toggle('hidden', !muted);
    this.muteBtn.setAttribute('aria-pressed', String(muted));
  }

  public update(snapshot: HudSnapshot): void {
    const xpPct = Math.min(100, Math.max(0, (snapshot.xp / Math.max(1, snapshot.xpToNext)) * 100));
    this.xpFill.style.width = `${xpPct.toFixed(1)}%`;

    if (snapshot.level !== this.lastLevel) {
      this.lastLevel = snapshot.level;
      this.levelEl.textContent = `NV ${snapshot.level}`;
    }

    if (snapshot.kills !== this.lastKills) {
      this.lastKills = snapshot.kills;
      this.killsEl.textContent = String(snapshot.kills);
    }

    if (snapshot.runFragments !== this.lastFragments) {
      this.lastFragments = snapshot.runFragments;
      this.fragmentsEl.textContent = String(snapshot.runFragments);
    }

    const tText = formatTime(snapshot.elapsedSec);
    if (tText !== this.lastTimerText) {
      this.lastTimerText = tText;
      this.timerEl.textContent = tText;
    }

    const hpPct = Math.min(100, Math.max(0, (snapshot.hp / Math.max(1, snapshot.maxHp)) * 100));
    this.hpFill.style.width = `${hpPct.toFixed(1)}%`;
    this.shieldFill.style.width = snapshot.hasShield ? '100%' : '0%';

    const hpLabel = `${snapshot.hp}/${snapshot.maxHp}`;
    if (hpLabel !== this.lastHpText) {
      this.lastHpText = hpLabel;
      this.hpText.textContent = hpLabel;
    }

    if (snapshot.boss) {
      this.bossBanner.classList.remove('hidden');
      this.bossName.textContent = snapshot.boss.name;
      this.bossHpText.textContent = `${snapshot.boss.hp}/${snapshot.boss.maxHp}`;
      const bossPct = Math.min(
        100,
        Math.max(0, (snapshot.boss.hp / Math.max(1, snapshot.boss.maxHp)) * 100),
      );
      this.bossHpFill.style.width = `${bossPct.toFixed(1)}%`;
    } else {
      this.bossBanner.classList.add('hidden');
    }
  }

  public showToast(message: string): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.remove('hidden');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.add('hidden');
      this.toastTimer = null;
    }, 2600);
  }
}
