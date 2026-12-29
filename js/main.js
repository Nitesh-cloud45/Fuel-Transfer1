import { CONFIG } from './config.js';
import { Game } from './game.js';

/**
 * Configures the canvas backing store for sharp HiDPI rendering
 * while preserving the logical coordinate space.
 * @param {HTMLCanvasElement} canvas
 */
function configureCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = CONFIG.WIDTH * dpr;
  canvas.height = CONFIG.HEIGHT * dpr;

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
}

/**
 * Main game initialization entry point.
 */
function init() {
  const canvas = document.getElementById('game-canvas');

  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Game canvas element "#game-canvas" was not found.');
  }

  configureCanvas(canvas);

  const game = new Game(canvas);
  game.start();

  window.addEventListener('resize', () => configureCanvas(canvas));
  window.addEventListener('beforeunload', () => game.destroy());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
