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

  // Prevent unintended pinch/double-tap zoom or pull-to-refresh inside standalone mobile webviews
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

  const overlays = new OverlayController(storage, {
    onPlay: () => engine.startRun(),
    onResume: () => engine.resume(),
    onQuitToMenu: () => engine.returnToMenu(),
    onSelectUpgrade: (id) => engine.selectUpgrade(id),
    onBuyPermanentUpgrade: (id) => {
      sound.unlock();
      const bought = storage.buyUpgrade(id);
      if (bought) {
        sound.playBuyUpgrade();
      }
      return bought;
    },
  });

  engine = new GameEngine(viewport, storage, sound, {
    onStateChange: (state, context) => {
      hud.setVisible(state === 'PLAYING' || state === 'LEVEL_UP' || state === 'PAUSED');
      overlays.syncState(state, {
        reason: context?.reason,
        build: state === 'PAUSED' ? engine.getBuildSummary() : undefined,
      });
    },
    onHudUpdate: (snapshot) => hud.update(snapshot),
    onToast: (message) => hud.showToast(message),
    onOpenUpgradePicker: (options, source, ranks) => {
      overlays.showUpgradePicker(options, source, ranks);
    },
    onGameOver: (summary) => overlays.showGameOver(summary),
    onMuteChanged: (muted) => hud.setMuted(muted),
  });

  const toggleMute = (): void => {
    const muted = sound.toggleMute();
    storage.setMuted(muted);
    hud.setMuted(muted);
  };

  document.getElementById('btn-mute')?.addEventListener('click', toggleMute);
  document.getElementById('btn-home-mute')?.addEventListener('click', toggleMute);
  document.getElementById('btn-pause')?.addEventListener('click', () => {
    if (engine.getState() === 'PLAYING') {
      engine.pause('Pausado manualmente');
    } else if (engine.getState() === 'PAUSED') {
      engine.resume();
    }
  });

  // Ensure initial menu view matches stored state
  hud.setVisible(false);
  overlays.syncState('MENU');
}

bootstrap();
