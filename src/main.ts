import { VersusGame } from '@/game/VersusGame';
import { level1 } from '@/levels/level1';

async function main(): Promise<void> {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  if (!canvas) {
    throw new Error('Could not find game canvas');
  }

  const loadingEl = document.getElementById('loading');
  const scoreEl = document.getElementById('score');
  const coinsEl = document.getElementById('coins');
  const totalCoinsEl = document.getElementById('total-coins');

  const game = new VersusGame(canvas, level1);

  await game.init();

  const state = game.getState();
  if (scoreEl) scoreEl.textContent = `${state.players[0].score} - ${state.players[1].score}`;
  if (coinsEl) coinsEl.textContent = `${state.players[0].distanceFromStart}`;
  if (totalCoinsEl) totalCoinsEl.textContent = `${state.players[1].distanceFromStart}`;

  if (loadingEl) {
    loadingEl.style.display = 'none';
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyR') {
      game.reset();
    }
    if (e.code === 'F3') {
      e.preventDefault();
      game.toggleDebug();
    }
    if (e.code === 'Escape') {
      game.setPaused(!game.getState().isPaused);
    }
  });

  window.addEventListener('blur', () => game.setPaused(true));
  window.addEventListener('focus', () => game.setPaused(false));

  game.start();
  (window as unknown as { game: VersusGame }).game = game;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', main);
} else {
  main();
}
