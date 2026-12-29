import { CONFIG } from './config.js';
import { Game } from './game.js';
import { LEVELS } from './levels.js';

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
 * Wires up the main menu, levels, tutorial, and settings UI overlays.
 * @param {Game} game
 */
function bindMenuUI(game) {
  const mainMenu = document.getElementById('main-menu');
  const levelsModal = document.getElementById('levels-modal');
  const tutorialModal = document.getElementById('tutorial-modal');
  const settingsModal = document.getElementById('settings-modal');
  const progressInfo = document.getElementById('menu-progress-info');
  const levelsList = document.getElementById('levels-list');

  const btnPlay = document.getElementById('btn-play');
  const btnLevels = document.getElementById('btn-levels');
  const btnTutorial = document.getElementById('btn-tutorial');
  const btnSettings = document.getElementById('btn-settings');

  const btnCloseLevels = document.getElementById('btn-close-levels');
  const btnCloseTutorial = document.getElementById('btn-close-tutorial');
  const btnCloseSettings = document.getElementById('btn-close-settings');
  const btnTryTutorial = document.getElementById('btn-try-tutorial');

  const settingSfx = document.getElementById('setting-sfx');
  const settingMusic = document.getElementById('setting-music');
  const settingVolume = document.getElementById('setting-volume');
  const settingShake = document.getElementById('setting-shake');
  const settingHints = document.getElementById('setting-hints');
  const btnResetProgress = document.getElementById('btn-reset-progress');

  const hideAll = () => {
    mainMenu?.classList.add('hidden');
    levelsModal?.classList.add('hidden');
    tutorialModal?.classList.add('hidden');
    settingsModal?.classList.add('hidden');
  };

  const updateProgressText = () => {
    if (progressInfo) {
      progressInfo.textContent = `Campaign Progress: ${game.progress.getUnlockedCount()} / ${LEVELS.length} Unlocked`;
    }
  };

  const renderLevelsList = () => {
    if (!levelsList) return;
    levelsList.innerHTML = '';
    LEVELS.forEach((level, idx) => {
      const unlocked = game.progress.isUnlocked(level.id);
      const completed = game.progress.isCompleted(level.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'level-row';
      btn.disabled = !unlocked;

      const dualTag = level.receivers.length > 1 ? ' • DUAL RESCUE' : '';
      const statusText = completed ? 'COMPLETED' : unlocked ? 'UNLOCKED' : 'LOCKED';
      const statusClass = completed ? 'completed' : unlocked ? 'unlocked' : 'locked';

      btn.innerHTML = `<span><strong>${level.id}.</strong> ${level.name}${dualTag}</span><span class="level-badge ${statusClass}">${statusText}</span>`;
      btn.addEventListener('click', () => {
        hideAll();
        game.playLevel(idx);
      });
      levelsList.appendChild(btn);
    });
  };

  const showMainMenu = () => {
    hideAll();
    updateProgressText();
    mainMenu?.classList.remove('hidden');
  };

  game.onOpenMenu = showMainMenu;

  btnPlay?.addEventListener('click', () => {
    game.audio.unlock();
    hideAll();
    game.playLevel(game.progress.getLastLevelIndex());
  });

  btnTryTutorial?.addEventListener('click', () => {
    game.audio.unlock();
    game.settings.showHints = true;
    if (settingHints) settingHints.checked = true;
    hideAll();
    game.playLevel(0);
  });

  btnLevels?.addEventListener('click', () => {
    game.audio.unlock();
    renderLevelsList();
    hideAll();
    levelsModal?.classList.remove('hidden');
  });

  btnTutorial?.addEventListener('click', () => {
    game.audio.unlock();
    hideAll();
    tutorialModal?.classList.remove('hidden');
  });

  btnSettings?.addEventListener('click', () => {
    game.audio.unlock();
    hideAll();
    settingsModal?.classList.remove('hidden');
  });

  btnCloseLevels?.addEventListener('click', showMainMenu);
  btnCloseTutorial?.addEventListener('click', showMainMenu);
  btnCloseSettings?.addEventListener('click', showMainMenu);

  settingSfx?.addEventListener('change', (e) => {
    game.audio.unlock();
    game.audio.setSfxEnabled(e.target.checked);
  });

  settingMusic?.addEventListener('change', (e) => {
    game.audio.unlock();
    game.audio.setMusicEnabled(e.target.checked);
  });

  settingVolume?.addEventListener('input', (e) => {
    game.audio.unlock();
    game.audio.setVolume(Number(e.target.value) / 100);
  });

  settingShake?.addEventListener('change', (e) => {
    game.settings.screenShake = e.target.checked;
  });

  settingHints?.addEventListener('change', (e) => {
    game.settings.showHints = e.target.checked;
  });

  btnResetProgress?.addEventListener('click', () => {
    game.progress.resetAll();
    updateProgressText();
    renderLevelsList();
    game.loadLevel(0);
    game.state = 'menu';
    btnResetProgress.textContent = 'PROGRESS RESET!';
    setTimeout(() => {
      btnResetProgress.textContent = 'RESET CAMPAIGN PROGRESS';
    }, 1500);
  });

  showMainMenu();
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
  bindMenuUI(game);
  game.start();

  window.addEventListener('resize', () => configureCanvas(canvas));
  window.addEventListener('beforeunload', () => game.destroy());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
