import { CONFIG } from './config.js';

/**
 * Handles canvas rendering for the space environment HUD and control hints.
 */
export class Renderer {
  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  constructor(ctx) {
    this.ctx = ctx;
  }

  /**
   * Draws the minimal top HUD and bottom control hint bar.
   * @param {{ fps: number, state: string, speed?: number }} gameState
   */
  drawHUD(gameState) {
    const { ctx } = this;
    const { WIDTH, HEIGHT, COLORS } = CONFIG;

    ctx.save();
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = '500 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      `FUEL TRANSFER  |  ${WIDTH}x${HEIGHT}  |  FPS: ${gameState.fps}  |  SPEED: ${Math.round(gameState.speed || 0)}`,
      20,
      18
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.textPrimary;
    ctx.fillText(`STATE: ${gameState.state.toUpperCase()}`, WIDTH - 20, 18);

    // Compact controls hint (bottom center)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
    ctx.font = '500 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('W / ↑ Thrust   •   S / ↓ Reverse   •   A / D or ← / → Rotate', WIDTH / 2, HEIGHT - 16);
    ctx.restore();
  }
}
