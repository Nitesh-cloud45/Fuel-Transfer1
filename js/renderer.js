import { CONFIG } from './config.js';

/**
 * Handles canvas rendering for the background, HUD, and active scene.
 */
export class Renderer {
  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  constructor(ctx) {
    this.ctx = ctx;
  }

  /**
   * Clears the canvas and draws the base background grid.
   */
  clear() {
    const { ctx } = this;
    const { WIDTH, HEIGHT, COLORS, GRID_SIZE } = CONFIG;

    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.strokeStyle = COLORS.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = 0; x <= WIDTH; x += GRID_SIZE) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, HEIGHT);
    }

    for (let y = 0; y <= HEIGHT; y += GRID_SIZE) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(WIDTH, y + 0.5);
    }

    ctx.stroke();
  }

  /**
   * Draws the Phase 1 ready screen so launch status is clearly visible.
   * @param {{ elapsed: number, fps: number, state: string }} gameState
   */
  drawReadyScreen(gameState) {
    const { ctx } = this;
    const { WIDTH, HEIGHT, COLORS } = CONFIG;
    const centerX = WIDTH / 2;
    const centerY = HEIGHT / 2;
    const pulse = 0.5 + 0.5 * Math.sin(gameState.elapsed * 3);

    // Subtle accent halo
    const gradient = ctx.createRadialGradient(
      centerX,
      centerY,
      20,
      centerX,
      centerY,
      260
    );
    gradient.addColorStop(0, COLORS.accentSoft);
    gradient.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Title
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = '700 64px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('FUEL TRANSFER', centerX, centerY - 36);

    // Subtitle
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = '400 22px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('Phase 1 Ready — Canvas & Game Loop Initialized', centerX, centerY + 24);

    // Status pill
    const pillWidth = 240;
    const pillHeight = 40;
    const pillX = centerX - pillWidth / 2;
    const pillY = centerY + 72;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillWidth, pillHeight, 20);
    ctx.fill();
    ctx.stroke();

    // Pulsing ready indicator dot
    ctx.fillStyle = COLORS.statusOk;
    ctx.globalAlpha = 0.55 + pulse * 0.45;
    ctx.beginPath();
    ctx.arc(pillX + 26, pillY + pillHeight / 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = '600 15px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`STATE: ${gameState.state.toUpperCase()}`, pillX + 46, pillY + pillHeight / 2);

    // Minimal HUD readout (top-left)
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = '500 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`${WIDTH}x${HEIGHT}  |  FPS: ${gameState.fps}`, 20, 18);
  }
}
