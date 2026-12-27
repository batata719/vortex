import { getBossPortraitSvg } from '../art/spritesSvg.ts';
import type { BossIntroInfo, HudSnapshot, TutorialPrompt } from '../engine/game.ts';
import { formatTime } from '../engine/math.ts';

const DASH_RING_CIRCUMFERENCE = 176;

export class HudController {
  private readonly root = document.getElementById('hud')!;
  private readonly xpFill = document.getElementById('hud-xp-fill')!;
  private readonly levelEl = document.getElementById('hud-level')!;
  private readonly killsEl = document.getElementById('hud-kills')!;
  private readonly fragmentsEl = document.getElementById('hud-fragments')!;
  private readonly timerEl = document.getElementById('hud-timer')!;
  private readonly sectorEl = document.getElementById('hud-sector')!;
  private readonly hpFill = document.getElementById('hud-hp-fill')!;
  private readonly shieldFill = document.getElementById('hud-shield-fill')!;
  private readonly hpText = document.getElementById('hud-hp-text')!;
  private readonly eventPill = document.getElementById('hud-event-pill')!;
  private readonly frenzyPill = document.getElementById('hud-frenzy-pill')!;
  private readonly bossBanner = document.getElementById('boss-banner')!;
  private readonly bossName = document.getElementById('boss-name')!;
  private readonly bossHpText = document.getElementById('boss-hp-text')!;
  private readonly bossHpFill = document.getElementById('boss-hp-fill')!;
  private readonly toastEl = document.getElementById('hud-toast')!;

  private readonly tutorialBanner = document.getElementById('tutorial-banner')!;
  private readonly tutorialStep = document.getElementById('tutorial-step')!;
  private readonly tutorialText = document.getElementById('tutorial-text')!;

  private readonly bossIntroBanner = document.getElementById('boss-intro-banner')!;
  private readonly bossIntroPortrait = document.getElementById('boss-intro-portrait')!;
  private readonly bossIntroName = document.getElementById('boss-intro-name')!;
  private readonly bossIntroSubtitle = document.getElementById('boss-intro-subtitle')!;

  private readonly dashBtn = document.getElementById('btn-dash')!;
  private readonly dashRing = document.getElementById('dash-ring-progress')!;
  private readonly dashLabel = document.getElementById('dash-btn-label')!;

  private readonly soundOnIcon = document.getElementById('icon-sound-on')!;
  private readonly soundOffIcon = document.getElementById('icon-sound-off')!;
  private readonly muteBtn = document.getElementById('btn-mute')!;
  private readonly settingsMuteState = document.getElementById('settings-mute-state');

  private toastTimer: number | null = null;
  private bossIntroTimer: number | null = null;
  private lastTimerText = '';
  private lastSectorText = '';
  private lastLevel = -1;
  private lastKills = -1;
  private lastFragments = -1;
  private lastHpText = '';

  public setVisible(visible: boolean, showDash = false): void {
    this.root.classList.toggle('hidden', !visible);
    this.dashBtn.classList.toggle('hidden', !showDash);
  }

  public setMuted(muted: boolean): void {
    this.soundOnIcon.classList.toggle('hidden', muted);
    this.soundOffIcon.classList.toggle('hidden', !muted);
    this.muteBtn.setAttribute('aria-pressed', String(muted));
    if (this.settingsMuteState) {
      this.settingsMuteState.textContent = muted ? 'Mudo' : 'Ligado';
    }
  }

  public setTutorialPrompt(prompt: TutorialPrompt | null): void {
    if (!prompt) {
      this.tutorialBanner.classList.add('hidden');
      return;
    }
    this.tutorialStep.textContent = `PASSO ${prompt.step}/${prompt.total}`;
    this.tutorialText.textContent = prompt.text;
    this.tutorialBanner.classList.remove('hidden');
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

    const sectorText =
      snapshot.corruptionLevel > 0
        ? `${snapshot.biomeName} · CORR ${snapshot.corruptionLevel}`
        : snapshot.biomeName;
    if (sectorText !== this.lastSectorText) {
      this.lastSectorText = sectorText;
      this.sectorEl.textContent = sectorText;
      this.sectorEl.style.color = snapshot.biomeAccent;
    }

    const hpPct = Math.min(100, Math.max(0, (snapshot.hp / Math.max(1, snapshot.maxHp)) * 100));
    this.hpFill.style.width = `${hpPct.toFixed(1)}%`;
    this.shieldFill.style.width = snapshot.hasShield ? '100%' : '0%';

    const hpLabel = `${snapshot.hp}/${snapshot.maxHp}`;
    if (hpLabel !== this.lastHpText) {
      this.lastHpText = hpLabel;
      this.hpText.textContent = hpLabel;
    }

    if (snapshot.activeEventLabel) {
      this.eventPill.classList.remove('hidden');
      this.eventPill.textContent = snapshot.activeEventLabel;
    } else {
      this.eventPill.classList.add('hidden');
    }

    if (snapshot.frenzyRemaining > 0) {
      this.frenzyPill.classList.remove('hidden');
      this.frenzyPill.textContent = `FRENESI 2X · ${snapshot.frenzyRemaining.toFixed(1)}s`;
    } else {
      this.frenzyPill.classList.add('hidden');
    }

    const readyFrac =
      snapshot.dashMaxCooldown > 0
        ? Math.max(0, Math.min(1, 1 - snapshot.dashCooldown / snapshot.dashMaxCooldown))
        : 1;
    this.dashRing.setAttribute(
      'stroke-dashoffset',
      String((DASH_RING_CIRCUMFERENCE * (1 - readyFrac)).toFixed(1)),
    );
    const cooling = snapshot.dashCooldown > 0.05;
    this.dashBtn.classList.toggle('is-cooling', cooling);
    this.dashBtn.classList.toggle('is-highlighted', snapshot.dashHighlight);
    this.dashLabel.textContent = cooling ? `${snapshot.dashCooldown.toFixed(1)}s` : 'DASH';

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

  public showBossIntro(info: BossIntroInfo): void {
    this.bossIntroPortrait.innerHTML = getBossPortraitSvg(info.tier);
    this.bossIntroName.textContent = info.name;
    this.bossIntroSubtitle.textContent = info.subtitle;
    this.bossIntroBanner.classList.remove('hidden');

    if (this.bossIntroTimer !== null) {
      window.clearTimeout(this.bossIntroTimer);
    }
    this.bossIntroTimer = window.setTimeout(() => {
      this.bossIntroBanner.classList.add('hidden');
      this.bossIntroTimer = null;
    }, 2200);
  }

  public hideBossIntro(): void {
    this.bossIntroBanner.classList.add('hidden');
    if (this.bossIntroTimer !== null) {
      window.clearTimeout(this.bossIntroTimer);
      this.bossIntroTimer = null;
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
