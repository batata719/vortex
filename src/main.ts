import './style.css';
import { SoundEngine } from './audio/sound.ts';
import { CanvasViewport } from './engine/canvas.ts';
import { GameEngine } from './engine/game.ts';
import { MetaStorage } from './systems/storage.ts';
import { HudController } from './ui/hud.ts';
import { OverlayController } from './ui/overlays.ts';

function bootstrap(): void {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('Missing #game-canvas element');
  }

  document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('contextmenu', (e) => {
    if (e.target === canvas) e.preventDefault();
  });

  const storage = new MetaStorage();
  const sound = new SoundEngine(storage.getData().muted);
  const viewport = new CanvasViewport(canvas);
  const hud = new HudController();
  hud.setMuted(sound.isMuted());

  let engine!: GameEngine;

  const toggleMute = (): void => {
    const muted = sound.toggleMute();
    storage.setMuted(muted);
    hud.setMuted(muted);
  };

  const overlays = new OverlayController(storage, {
    onPlay: () => engine.startRun(false),
    onResume: () => engine.resume(),
    onQuitToMenu: () => engine.returnToMenu(),
    onEnterInfinite: () => engine.enterInfiniteMode(),
    onClaimVictory: () => engine.claimVictoryAndExit(),
    onSelectUpgrade: (id) => engine.selectUpgrade(id),
    onDismissTip: () => engine.dismissTip(),
    onReplayTutorial: () => {
      sound.unlock();
      storage.resetTutorial();
      sound.playSoftTap();
      hud.showToast('Calibração reativada! Toque em JOGAR.');
    },
    onToggleMute: toggleMute,
    onBuyPermanentUpgrade: (id) => {
      sound.unlock();
      const bought = storage.buyUpgrade(id);
      if (bought) sound.playBuyUpgrade();
      return bought;
    },
    onSelectOrBuyShip: (id) => {
      sound.unlock();
      const res = storage.selectOrBuyShip(id);
      if (res.bought) sound.playEvolution();
      else if (res.changed) sound.playSoftTap();
      return res;
    },
    onAscend: () => {
      sound.unlock();
      const ok = storage.ascend();
      if (ok) {
        sound.playEvolution();
        hud.showToast('ASCENSÃO CONCLUÍDA!');
      }
      return ok;
    },
    onUiTap: () => {
      sound.unlock();
      sound.playSoftTap();
    },
    onDrawerOpen: () => {
      sound.unlock();
      sound.playDrawerOpen();
    },
  });

  engine = new GameEngine(viewport, storage, sound, {
    onStateChange: (state, context) => {
      const showHud =
        state === 'PLAYING' || state === 'LEVEL_UP' || state === 'PAUSED' || state === 'TIP';
      hud.setVisible(showHud, state === 'PLAYING');
      if (state === 'MENU' || state === 'GAME_OVER' || state === 'VICTORY') {
        hud.hideBossIntro();
        hud.setNeuralSync(false);
        hud.showAriaTransmission(null);
      }
      overlays.syncState(state, {
        reason: context?.reason,
        build: state === 'PAUSED' ? engine.getBuildSummary() : undefined,
      });
    },
    onHudUpdate: (snapshot) => hud.update(snapshot),
    onToast: (message) => hud.showToast(message),
    onAriaTransmission: (payload) => hud.showAriaTransmission(payload),
    onLayerBanner: (payload) => hud.showLayerBanner(payload),
    onNeuralSync: (active, text) => hud.setNeuralSync(active, text),
    onBossIntro: (info) => hud.showBossIntro(info),
    onTutorialUpdate: (prompt) => hud.setTutorialPrompt(prompt),
    onOpenTip: (tip) => overlays.showTip(tip),
    onOpenUpgradePicker: (options, source, ranks, flags) => {
      overlays.showUpgradePicker(options, source, ranks, flags);
    },
    onVictory: (summary) => overlays.showVictory(summary),
    onGameOver: (summary) => overlays.showGameOver(summary),
    onMuteChanged: (muted) => hud.setMuted(muted),
  });

  document.getElementById('btn-mute')?.addEventListener('click', toggleMute);
  document.getElementById('btn-pause')?.addEventListener('click', () => {
    if (engine.getState() === 'PLAYING') {
      engine.pause('Pausado manualmente');
    } else if (engine.getState() === 'PAUSED') {
      engine.resume();
    }
  });
  document.getElementById('btn-skip-tutorial')?.addEventListener('click', () => {
    engine.skipTutorial();
  });
  document.getElementById('btn-skip-sync')?.addEventListener('click', () => {
    engine.skipTutorial();
  });

  document.getElementById('btn-dash')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    sound.unlock();
    engine.triggerDash();
  });

  hud.setVisible(false, false);
  overlays.syncState('MENU');
}

bootstrap();
