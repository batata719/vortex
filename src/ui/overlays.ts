import type { GameState, RunSummary } from '../engine/game.ts';
import { formatTime } from '../engine/math.ts';
import {
  PERMANENT_UPGRADES,
  type MetaStorage,
  type PermanentUpgradeId,
} from '../systems/storage.ts';
import type { UpgradeDef, UpgradeId } from '../systems/upgrades.ts';

export interface OverlayActions {
  onPlay: () => void;
  onResume: () => void;
  onQuitToMenu: () => void;
  onSelectUpgrade: (id: UpgradeId) => void;
  onBuyPermanentUpgrade: (id: PermanentUpgradeId) => boolean;
}

export class OverlayController {
  private readonly storage: MetaStorage;
  private readonly actions: OverlayActions;

  private readonly screenHome = document.getElementById('screen-home')!;
  private readonly screenLevelUp = document.getElementById('screen-levelup')!;
  private readonly screenPause = document.getElementById('screen-pause')!;
  private readonly screenGameOver = document.getElementById('screen-gameover')!;

  private readonly homeFragments = document.getElementById('home-fragments')!;
  private readonly homeBestTime = document.getElementById('home-best-time')!;
  private readonly homeBestScore = document.getElementById('home-best-score')!;
  private readonly homeBestKills = document.getElementById('home-best-kills')!;
  private readonly shopList = document.getElementById('shop-list')!;

  private readonly levelupEyebrow = document.getElementById('levelup-eyebrow')!;
  private readonly levelupTitle = document.getElementById('levelup-title')!;
  private readonly upgradeCards = document.getElementById('upgrade-cards')!;

  private readonly pauseReason = document.getElementById('pause-reason')!;
  private readonly pauseBuild = document.getElementById('pause-build')!;

  private readonly goTime = document.getElementById('go-time')!;
  private readonly goScore = document.getElementById('go-score')!;
  private readonly goKills = document.getElementById('go-kills')!;
  private readonly goFragments = document.getElementById('go-fragments')!;
  private readonly goRecordNote = document.getElementById('go-record-note')!;

  private upgradeGuardUntil = 0;

  constructor(storage: MetaStorage, actions: OverlayActions) {
    this.storage = storage;
    this.actions = actions;

    document.getElementById('btn-play')?.addEventListener('click', () => this.actions.onPlay());
    document.getElementById('btn-resume')?.addEventListener('click', () => this.actions.onResume());
    document.getElementById('btn-quit')?.addEventListener('click', () => this.actions.onQuitToMenu());
    document.getElementById('btn-restart')?.addEventListener('click', () => this.actions.onPlay());
    document.getElementById('btn-home')?.addEventListener('click', () => this.actions.onQuitToMenu());

    this.renderHome();
  }

  public syncState(
    state: GameState,
    extra?: { reason?: string; build?: Array<{ name: string; rank: number }> },
  ): void {
    this.screenHome.classList.toggle('hidden', state !== 'MENU');
    this.screenLevelUp.classList.toggle('hidden', state !== 'LEVEL_UP');
    this.screenPause.classList.toggle('hidden', state !== 'PAUSED');
    this.screenGameOver.classList.toggle('hidden', state !== 'GAME_OVER');

    if (state === 'MENU') {
      this.renderHome();
    } else if (state === 'PAUSED') {
      this.pauseReason.textContent = extra?.reason ?? 'Toque para retornar à arena';
      this.renderBuildSummary(extra?.build ?? []);
    }
  }

  public renderHome(): void {
    const data = this.storage.getData();
    this.homeFragments.textContent = String(data.fragments);
    this.homeBestTime.textContent = formatTime(data.bestTimeSec);
    this.homeBestScore.textContent = String(data.bestScore);
    this.homeBestKills.textContent = String(data.bestKills);

    this.shopList.innerHTML = '';
    for (const def of PERMANENT_UPGRADES) {
      const level = data.permanentUpgrades[def.id];
      const cost = this.storage.getUpgradeCost(def.id);
      const isMaxed = cost === null;
      const canAfford = cost !== null && data.fragments >= cost;

      const card = document.createElement('div');
      card.className = 'shop-card';

      const top = document.createElement('div');
      top.className = 'shop-card-top';

      const name = document.createElement('span');
      name.className = 'shop-card-name';
      name.textContent = def.name;

      const lvl = document.createElement('span');
      lvl.className = 'shop-card-level';
      lvl.textContent = `NV ${level}/${def.maxLevel}`;

      top.append(name, lvl);

      const effect = document.createElement('p');
      effect.className = 'shop-card-effect';
      effect.textContent = `${def.unitLabel} · ${def.perLevelDesc}`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `shop-buy-${def.id}`;
      btn.className = isMaxed ? 'shop-buy-btn is-maxed' : 'shop-buy-btn';
      btn.disabled = isMaxed || !canAfford;
      btn.textContent = isMaxed ? 'MÁXIMO' : `◆ ${cost} FRAG`;

      btn.addEventListener('click', () => {
        if (this.actions.onBuyPermanentUpgrade(def.id)) {
          this.renderHome();
        }
      });

      card.append(top, effect, btn);
      this.shopList.appendChild(card);
    }
  }

  public showUpgradePicker(
    options: UpgradeDef[],
    source: 'level' | 'chest',
    ranks: Partial<Record<UpgradeId, number>>,
  ): void {
    // Prevent accidental instant pick if player was dragging when level-up occurred
    this.upgradeGuardUntil = performance.now() + 220;

    this.levelupEyebrow.textContent =
      source === 'chest' ? 'BAÚ DO CHEFE' : 'SUBIU DE NÍVEL';
    this.levelupTitle.textContent =
      source === 'chest' ? 'Relíquia Desbloqueada' : 'Escolha um Upgrade';

    this.upgradeCards.innerHTML = '';
    options.forEach((def, idx) => {
      const currentRank = ranks[def.id] ?? 0;
      const nextRank = currentRank + 1;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `upgrade-card-${idx}`;
      btn.className = 'upgrade-card';

      const icon = document.createElement('div');
      icon.className = 'upgrade-icon';
      icon.style.color = def.accent;
      icon.textContent = def.symbol;

      const body = document.createElement('div');
      body.className = 'upgrade-body';

      const top = document.createElement('div');
      top.className = 'upgrade-top';

      const name = document.createElement('span');
      name.className = 'upgrade-name';
      name.textContent = def.name;

      const rank = document.createElement('span');
      rank.className = 'upgrade-rank';
      rank.textContent = `NV ${currentRank} → ${nextRank}`;

      top.append(name, rank);

      const desc = document.createElement('p');
      desc.className = 'upgrade-desc';
      desc.textContent = def.getDescription(nextRank);

      body.append(top, desc);
      btn.append(icon, body);

      btn.addEventListener('click', () => {
        if (performance.now() < this.upgradeGuardUntil) return;
        this.actions.onSelectUpgrade(def.id);
      });

      this.upgradeCards.appendChild(btn);
    });
  }

  public showGameOver(summary: RunSummary): void {
    this.goTime.textContent = formatTime(summary.timeSec);
    this.goScore.textContent = String(summary.score);
    this.goKills.textContent = String(summary.kills);
    this.goFragments.textContent = `+${summary.fragmentsEarned}`;
    this.goRecordNote.classList.toggle('hidden', !summary.isNewRecord);
  }

  private renderBuildSummary(build: Array<{ name: string; rank: number }>): void {
    this.pauseBuild.innerHTML = '';
    for (const item of build) {
      const tag = document.createElement('span');
      tag.className = 'build-tag';
      tag.textContent = `${item.name} · ${item.rank}`;
      this.pauseBuild.appendChild(tag);
    }
  }
}
