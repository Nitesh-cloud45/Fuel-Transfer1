import { CONFIG } from './config.js';

/**
 * Handles canvas rendering for the space environment, spacecraft, and HUD.
 */
export class Renderer {
  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  constructor(ctx) {
    this.ctx = ctx;
  }

  /**
   * Draws the minimal top HUD for Phase 2.
   * @param {{ fps: number, state: string }} gameState
   */
  drawHUD(gameState) {
    const { ctx } = this;
    const { WIDTH, COLORS } = CONFIG;

    ctx.save();
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = '500 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`FUEL TRANSFER  |  ${WIDTH}x${CONFIG.HEIGHT}  |  FPS: ${gameState.fps}`, 20, 18);

    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.textPrimary;
    ctx.fillText(`STATE: ${gameState.state.toUpperCase()}`, WIDTH - 20, 18);
    ctx.restore();
  }
}
