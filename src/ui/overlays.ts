import { getAriaPortraitSvg } from '../art/ariaSvg.ts';
import { getUpgradeIllustrationSvg } from '../art/cardsSvg.ts';
import { getShipSvg } from '../art/spritesSvg.ts';
import type { ContextualTipPayload, GameState, RunSummary } from '../engine/game.ts';
import { formatTime } from '../engine/math.ts';
import { ARIA_LINES } from '../systems/lore.ts';
import {
  getShipDef,
  PERMANENT_UPGRADES,
  SHIP_DEFS,
  type MetaStorage,
  type PermanentUpgradeId,
  type ShipId,
} from '../systems/storage.ts';
import type { CardRarity, UpgradeDef, UpgradeId } from '../systems/upgrades.ts';
import {
  getTipIconSvg,
  renderCodexArchives,
  renderCodexEvolutions,
  renderCodexWorld,
} from './codex.ts';

export type DrawerId = 'ships' | 'shop' | 'guide' | 'settings';
type CodexTabId = 'evolutions' | 'world' | 'archives';

export interface OverlayActions {
  onPlay: () => void;
  onResume: () => void;
  onQuitToMenu: () => void;
  onEnterInfinite: () => void;
  onClaimVictory: () => void;
  onSelectUpgrade: (id: UpgradeId) => void;
  onDismissTip: () => void;
  onReplayTutorial: () => void;
  onToggleMute: () => void;
  onBuyPermanentUpgrade: (id: PermanentUpgradeId) => boolean;
  onSelectOrBuyShip: (id: ShipId) => { changed: boolean; bought: boolean };
  onAscend: () => boolean;
  onUiTap: () => void;
  onDrawerOpen: () => void;
}

const RARITY_LABELS: Record<CardRarity, string> = {
  common: 'COMUM',
  rare: 'RARO',
  epic: 'ÉPICO',
  evolution: '★ RESSONÂNCIA',
  overclock: 'OVERCLOCK',
};

export class OverlayController {
  private readonly storage: MetaStorage;
  private readonly actions: OverlayActions;

  private readonly screenHome = document.getElementById('screen-home')!;
  private readonly screenLevelUp = document.getElementById('screen-levelup')!;
  private readonly screenTip = document.getElementById('screen-tip')!;
  private readonly screenPause = document.getElementById('screen-pause')!;
  private readonly screenVictory = document.getElementById('screen-victory')!;
  private readonly screenGameOver = document.getElementById('screen-gameover')!;

  private readonly drawers: Record<DrawerId, HTMLElement> = {
    ships: document.getElementById('drawer-ships')!,
    shop: document.getElementById('drawer-shop')!,
    guide: document.getElementById('drawer-guide')!,
    settings: document.getElementById('drawer-settings')!,
  };

  private readonly homeFragments = document.getElementById('home-fragments')!;
  private readonly homeBestTime = document.getElementById('home-best-time')!;
  private readonly homeBestScore = document.getElementById('home-best-score')!;
  private readonly homeBestKills = document.getElementById('home-best-kills')!;
  private readonly homeAriaPortrait = document.getElementById('home-aria-portrait')!;
  private readonly homeShipName = document.getElementById('home-ship-name')!;
  private readonly homeShipTagline = document.getElementById('home-ship-tagline')!;
  private readonly homeAscBadge = document.getElementById('home-ascension-badge')!;

  private readonly shipList = document.getElementById('ship-list')!;
  private readonly shopList = document.getElementById('shop-list')!;
  private readonly ascLevelEl = document.getElementById('asc-level')!;
  private readonly ascDescEl = document.getElementById('asc-desc')!;
  private readonly ascendBtn = document.getElementById('btn-ascend') as HTMLButtonElement;

  private readonly tabEvolutions = document.getElementById('tab-evolutions')!;
  private readonly tabWorld = document.getElementById('tab-world')!;
  private readonly tabArchives = document.getElementById('tab-archives')!;
  private readonly codexEvolutions = document.getElementById('codex-evolutions')!;
  private readonly codexWorld = document.getElementById('codex-world')!;
  private readonly codexArchives = document.getElementById('codex-archives')!;

  private readonly levelupEyebrow = document.getElementById('levelup-eyebrow')!;
  private readonly levelupTitle = document.getElementById('levelup-title')!;
  private readonly levelupTipBanner = document.getElementById('levelup-tip-banner')!;
  private readonly upgradeCards = document.getElementById('upgrade-cards')!;

  private readonly tipAriaPortrait = document.getElementById('tip-aria-portrait')!;
  private readonly tipIcon = document.getElementById('tip-icon')!;
  private readonly tipTitle = document.getElementById('tip-title')!;
  private readonly tipText = document.getElementById('tip-text')!;

  private readonly pauseReason = document.getElementById('pause-reason')!;
  private readonly pauseBuild = document.getElementById('pause-build')!;

  private readonly vicTime = document.getElementById('vic-time')!;
  private readonly vicFragments = document.getElementById('vic-fragments')!;

  private readonly goLoreNote = document.getElementById('go-lore-note')!;
  private readonly goTime = document.getElementById('go-time')!;
  private readonly goScore = document.getElementById('go-score')!;
  private readonly goKills = document.getElementById('go-kills')!;
  private readonly goFragments = document.getElementById('go-fragments')!;
  private readonly goRecordNote = document.getElementById('go-record-note')!;

  private upgradeGuardUntil = 0;
  private tipGuardUntil = 0;

  constructor(storage: MetaStorage, actions: OverlayActions) {
    this.storage = storage;
    this.actions = actions;

    // Static A.R.I.A. greeting portrait in Sanctuary & pre-populate Codex tabs
    this.homeAriaPortrait.innerHTML = getAriaPortraitSvg('calm');
    this.goLoreNote.textContent = ARIA_LINES.blackBoxRecovered;
    renderCodexEvolutions(this.codexEvolutions);
    renderCodexWorld(this.codexWorld);
    renderCodexArchives(this.codexArchives, this.storage);

    // Home primary actions
    document.getElementById('btn-play')?.addEventListener('click', () => {
      this.closeAllDrawers();
      this.actions.onPlay();
    });
    document.getElementById('btn-nav-ships')?.addEventListener('click', () => this.openDrawer('ships'));
    document.getElementById('btn-nav-shop')?.addEventListener('click', () => this.openDrawer('shop'));
    document.getElementById('btn-nav-guide')?.addEventListener('click', () => {
      renderCodexArchives(this.codexArchives, this.storage);
      this.openDrawer('guide');
    });
    document.getElementById('btn-settings')?.addEventListener('click', () => this.openDrawer('settings'));
    document.getElementById('btn-pause-guide')?.addEventListener('click', () => {
      this.setCodexTab('evolutions');
      renderCodexArchives(this.codexArchives, this.storage);
      this.openDrawer('guide');
    });

    // Drawer close buttons & backdrop click
    document.querySelectorAll('[data-close-drawer]').forEach((el) => {
      el.addEventListener('click', () => {
        this.actions.onUiTap();
        const id = el.getAttribute('data-close-drawer') as DrawerId | null;
        if (id) this.closeDrawer(id);
      });
    });

    (Object.keys(this.drawers) as DrawerId[]).forEach((id) => {
      const backdrop = this.drawers[id];
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          this.actions.onUiTap();
          this.closeDrawer(id);
        }
      });
    });

    // Codex Tabs
    this.tabEvolutions.addEventListener('click', () => this.setCodexTab('evolutions'));
    this.tabWorld.addEventListener('click', () => this.setCodexTab('world'));
    this.tabArchives.addEventListener('click', () => {
      renderCodexArchives(this.codexArchives, this.storage);
      this.setCodexTab('archives');
    });

    // Settings controls
    document.getElementById('btn-settings-mute')?.addEventListener('click', () => {
      this.actions.onToggleMute();
    });
    document.getElementById('btn-replay-tutorial')?.addEventListener('click', () => {
      this.closeAllDrawers();
      this.actions.onReplayTutorial();
    });

    // Tip & modal actions
    document.getElementById('btn-dismiss-tip')?.addEventListener('click', () => {
      if (performance.now() < this.tipGuardUntil) return;
      this.actions.onDismissTip();
    });
    document.getElementById('btn-resume')?.addEventListener('click', () => this.actions.onResume());
    document.getElementById('btn-quit')?.addEventListener('click', () => {
      this.closeAllDrawers();
      this.actions.onQuitToMenu();
    });
    document.getElementById('btn-enter-infinite')?.addEventListener('click', () => this.actions.onEnterInfinite());
    document.getElementById('btn-claim-victory')?.addEventListener('click', () => this.actions.onClaimVictory());
    document.getElementById('btn-restart')?.addEventListener('click', () => this.actions.onPlay());
    document.getElementById('btn-home')?.addEventListener('click', () => this.actions.onQuitToMenu());

    this.ascendBtn.addEventListener('click', () => {
      if (this.actions.onAscend()) {
        this.renderHome();
      }
    });

    this.renderHome();
  }

  public openDrawer(id: DrawerId): void {
    this.actions.onDrawerOpen();
    this.closeAllDrawers();
    this.drawers[id].classList.remove('hidden');
    if (id === 'ships' || id === 'shop' || id === 'settings') {
      this.renderHome();
    } else if (id === 'guide') {
      renderCodexArchives(this.codexArchives, this.storage);
    }
  }

  public closeDrawer(id: DrawerId): void {
    this.drawers[id].classList.add('hidden');
  }

  public closeAllDrawers(): void {
    (Object.keys(this.drawers) as DrawerId[]).forEach((id) => {
      this.drawers[id].classList.add('hidden');
    });
  }

  private setCodexTab(tab: CodexTabId): void {
    this.actions.onUiTap();
    const isEvo = tab === 'evolutions';
    const isWorld = tab === 'world';
    const isArch = tab === 'archives';

    this.tabEvolutions.classList.toggle('is-active', isEvo);
    this.tabEvolutions.setAttribute('aria-selected', String(isEvo));
    this.tabWorld.classList.toggle('is-active', isWorld);
    this.tabWorld.setAttribute('aria-selected', String(isWorld));
    this.tabArchives.classList.toggle('is-active', isArch);
    this.tabArchives.setAttribute('aria-selected', String(isArch));

    this.codexEvolutions.classList.toggle('hidden', !isEvo);
    this.codexWorld.classList.toggle('hidden', !isWorld);
    this.codexArchives.classList.toggle('hidden', !isArch);
  }

  public syncState(
    state: GameState,
    extra?: { reason?: string; build?: Array<{ name: string; rank: number; rarity: string }> },
  ): void {
    this.screenHome.classList.toggle('hidden', state !== 'MENU');
    this.screenLevelUp.classList.toggle('hidden', state !== 'LEVEL_UP');
    this.screenTip.classList.toggle('hidden', state !== 'TIP');
    this.screenPause.classList.toggle('hidden', state !== 'PAUSED');
    this.screenVictory.classList.toggle('hidden', state !== 'VICTORY');
    this.screenGameOver.classList.toggle('hidden', state !== 'GAME_OVER');

    if (state === 'MENU') {
      this.renderHome();
    } else if (state === 'PAUSED') {
      this.pauseReason.textContent = extra?.reason ?? 'Toque para retornar à anomalia';
      this.renderBuildSummary(extra?.build ?? []);
    } else {
      this.closeAllDrawers();
    }
  }

  public renderHome(): void {
    const data = this.storage.getData();
    const ship = getShipDef(data.selectedShip);

    this.homeFragments.textContent = String(data.fragments);
    this.homeBestTime.textContent = formatTime(data.bestTimeSec);
    this.homeBestScore.textContent = String(data.bestScore);
    this.homeBestKills.textContent = String(data.bestKills);

    this.homeShipName.textContent = ship.name;
    this.homeShipTagline.textContent = `${ship.tagline} · ${ship.passiveText}`;

    this.homeAscBadge.classList.toggle('hidden', data.ascensionLevel <= 0);
    this.homeAscBadge.textContent = `★ ${data.ascensionLevel}`;

    // Ships drawer
    this.shipList.innerHTML = '';
    for (const def of SHIP_DEFS) {
      const unlocked = this.storage.isShipUnlocked(def.id);
      const selected = data.selectedShip === def.id;
      const canBuy = data.fragments >= def.unlockCost;

      const card = document.createElement('div');
      card.className = selected ? 'ship-card is-selected' : 'ship-card';

      const art = document.createElement('div');
      art.className = 'ship-art';
      art.innerHTML = getShipSvg(def.id);

      const name = document.createElement('span');
      name.className = 'ship-name';
      name.textContent = def.name;

      const origin = document.createElement('p');
      origin.className = 'ship-origin';
      origin.textContent = def.originText;

      const passive = document.createElement('span');
      passive.className = 'ship-passive';
      passive.textContent = def.passiveText;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `ship-btn-${def.id}`;
      if (selected) {
        btn.className = 'ship-action-btn is-active';
        btn.textContent = 'ATIVA';
      } else if (unlocked) {
        btn.className = 'ship-action-btn is-owned';
        btn.textContent = 'USAR';
      } else {
        btn.className = 'ship-action-btn';
        btn.disabled = !canBuy;
        btn.textContent = `◆ ${def.unlockCost}`;
      }

      btn.addEventListener('click', () => {
        const res = this.actions.onSelectOrBuyShip(def.id);
        if (res.changed) this.renderHome();
      });

      card.append(art, name, origin, passive, btn);
      this.shipList.appendChild(card);
    }

    // Shop drawer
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

    const totalLevels = this.storage.getTotalUpgradeLevels();
    const ascCost = this.storage.getAscensionCost();
    const canAsc = this.storage.canAscend();
    this.ascLevelEl.textContent = String(data.ascensionLevel);
    this.ascDescEl.textContent =
      totalLevels < 5
        ? `Compre ${5 - totalLevels} níveis na forja para liberar Ascensão.`
        : `Reinicia melhorias por +25% FRAG, +15% Dano e +15% HP permanentes.`;
    this.ascendBtn.disabled = !canAsc;
    this.ascendBtn.textContent = `◆ ${ascCost}`;
  }

  public showTip(tip: ContextualTipPayload): void {
    this.tipGuardUntil = performance.now() + 220;
    this.tipAriaPortrait.innerHTML = getAriaPortraitSvg(tip.mood);
    this.tipIcon.innerHTML = getTipIconSvg(tip.iconKey);
    this.tipTitle.textContent = tip.title;
    this.tipText.textContent = tip.text;
  }

  public showUpgradePicker(
    options: UpgradeDef[],
    source: 'level' | 'chest',
    ranks: Partial<Record<UpgradeId, number>>,
    flags: { isTutorialLevelUp: boolean; showEvolutionTip: boolean },
  ): void {
    this.upgradeGuardUntil = performance.now() + 220;

    const hasEvo = options.some((o) => o.rarity === 'evolution');
    this.levelupEyebrow.textContent = hasEvo
      ? 'RESSONÂNCIA CRÍTICA'
      : source === 'chest'
        ? 'PACOTE DE SUPRIMENTOS'
        : 'ESTILHAÇOS PROCESSADOS';
    this.levelupTitle.textContent = hasEvo
      ? 'Fusão Instável Pronta!'
      : source === 'chest'
        ? 'Módulo de Expedição'
        : 'Imprimir Módulo';

    if (flags.showEvolutionTip) {
      this.levelupTipBanner.textContent =
        'Ressonância Crítica! Dois módulos compatíveis se fundem neste protótipo.';
      this.levelupTipBanner.classList.remove('hidden');
    } else if (flags.isTutorialLevelUp) {
      this.levelupTipBanner.textContent =
        'A.R.I.A.: Estilhaços de Dados imprimem módulos (Raro azul, Épico verde). Escolha um!';
      this.levelupTipBanner.classList.remove('hidden');
    } else {
      this.levelupTipBanner.classList.add('hidden');
    }

    this.upgradeCards.innerHTML = '';
    options.forEach((def, idx) => {
      const currentRank = ranks[def.id] ?? 0;
      const nextRank = currentRank + 1;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `upgrade-card-${idx}`;
      btn.className = `upgrade-card rarity-${def.rarity}`;

      const art = document.createElement('div');
      art.className = 'upgrade-art';
      art.innerHTML = getUpgradeIllustrationSvg(def.id);

      const body = document.createElement('div');
      body.className = 'upgrade-body';

      const metaRow = document.createElement('div');
      metaRow.className = 'upgrade-meta-row';

      const pill = document.createElement('span');
      pill.className = `rarity-pill rarity-${def.rarity}`;
      pill.textContent = RARITY_LABELS[def.rarity];

      const rank = document.createElement('span');
      rank.className = 'upgrade-rank';
      rank.textContent =
        def.rarity === 'evolution'
          ? 'PROTÓTIPO'
          : def.rarity === 'overclock'
            ? `∞ #${nextRank}`
            : `NV ${currentRank} → ${nextRank}`;

      metaRow.append(pill, rank);

      const name = document.createElement('span');
      name.className = 'upgrade-name';
      name.textContent = def.name;

      const desc = document.createElement('p');
      desc.className = 'upgrade-desc';
      desc.textContent = def.getDescription(nextRank);

      body.append(metaRow, name, desc);

      if (def.synergyHint) {
        const syn = document.createElement('span');
        syn.className = 'upgrade-synergy';
        syn.textContent = def.synergyHint;
        body.appendChild(syn);
      }

      btn.append(art, body);

      btn.addEventListener('click', () => {
        if (performance.now() < this.upgradeGuardUntil) return;
        this.actions.onSelectUpgrade(def.id);
      });

      this.upgradeCards.appendChild(btn);
    });
  }

  public showVictory(summary: RunSummary): void {
    this.vicTime.textContent = formatTime(summary.timeSec);
    this.vicFragments.textContent = `+${summary.fragmentsEarned}`;
  }

  public showGameOver(summary: RunSummary): void {
    this.goLoreNote.textContent = ARIA_LINES.blackBoxRecovered;
    this.goTime.textContent = formatTime(summary.timeSec);
    this.goScore.textContent = String(summary.score);
    this.goKills.textContent = String(summary.kills);
    this.goFragments.textContent = `+${summary.fragmentsEarned}`;
    this.goRecordNote.classList.toggle('hidden', !summary.isNewRecord);
  }

  private renderBuildSummary(build: Array<{ name: string; rank: number; rarity: string }>): void {
    this.pauseBuild.innerHTML = '';
    for (const item of build) {
      const tag = document.createElement('span');
      tag.className = item.rarity === 'evolution' ? 'build-tag is-evo' : 'build-tag';
      tag.textContent =
        item.rarity === 'evolution' ? `★ ${item.name}` : `${item.name} · ${item.rank}`;
      this.pauseBuild.appendChild(tag);
    }
  }
}
