import { CONFIG } from './config.js';

/**
 * Handles canvas rendering for fuel transfer effects, HUD gauges,
 * control hints, and mission status overlays.
 */
export class Renderer {
  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  constructor(ctx) {
    this.ctx = ctx;
  }

  /**
   * Draws an animated fuel transfer beam between the ship nozzle and docking port.
   * @param {{ x: number, y: number }} from
   * @param {{ x: number, y: number }} to
   * @param {number} elapsed
   */
  drawFuelStream(from, to, elapsed) {
    const { ctx } = this;
    ctx.save();

    // Outer glow
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    // Animated dashed core
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -elapsed * 120;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  /**
   * Draws fuel, stability, and transfer progress indicators.
   * @param {object} gameState
   * @param {number} gameState.fps
   * @param {string} gameState.state
   * @param {number} gameState.speed
   * @param {number} gameState.shipFuel
   * @param {number} gameState.receiverFuel
   * @param {number} gameState.stability
   * @param {boolean} gameState.isDockingReady
   * @param {boolean} gameState.isTransferring
   */
  drawHUD(gameState) {
    const { ctx } = this;
    const { WIDTH, HEIGHT, COLORS } = CONFIG;

    ctx.save();

    // Top-left panel with bars
    const panelX = 18;
    const panelY = 14;
    const panelW = 248;
    const panelH = 92;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, panelW, panelH, 8);
    ctx.fill();
    ctx.stroke();

    this._drawBar(panelX + 12, panelY + 14, 150, 12, gameState.shipFuel, '#f59e0b', 'SHIP FUEL');
    this._drawBar(panelX + 12, panelY + 40, 150, 12, gameState.stability, gameState.stability > 0.35 ? '#38bdf8' : '#ef4444', 'STABILITY');
    this._drawBar(panelX + 12, panelY + 66, 150, 12, gameState.receiverFuel, '#22c55e', 'PROGRESS');

    // Top-right status readout
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = '600 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`STATE: ${gameState.state.toUpperCase()}`, WIDTH - 20, 18);

    ctx.fillStyle = COLORS.textMuted;
    ctx.font = '500 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`FPS: ${gameState.fps}  |  SPEED: ${Math.round(gameState.speed || 0)}`, WIDTH - 20, 40);

    // Docking status badge (top center)
    if (gameState.state === 'playing' && (gameState.isTransferring || gameState.isDockingReady)) {
      const label = gameState.isTransferring ? 'TRANSFERRING FUEL...' : 'DOCKING ALIGNED — HOLD POSITION';
      const badgeColor = gameState.isTransferring ? '#f59e0b' : '#22c55e';
      ctx.font = '600 13px system-ui, -apple-system, "Segoe UI", sans-serif';
      const textW = ctx.measureText(label).width;
      const bw = textW + 28;
      const bx = (WIDTH - bw) / 2;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = badgeColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(bx, 16, bw, 30, 15);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = badgeColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, WIDTH / 2, 31);
    }

    // Compact controls hint (bottom center)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(203, 213, 225, 0.75)';
    ctx.font = '500 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      'W/↑ Thrust  •  S/↓ Reverse  •  A/D or ←/→ Rotate  •  R Restart',
      WIDTH / 2,
      HEIGHT - 14
    );

    ctx.restore();
  }

  /**
   * Draws end-state overlay for mission success or failure.
   * @param {'success'|'failed'} outcome
   * @param {string} reason
   */
  drawEndOverlay(outcome, reason) {
    const { ctx } = this;
    const { WIDTH, HEIGHT } = CONFIG;
    const isSuccess = outcome === 'success';
    const accent = isSuccess ? '#22c55e' : '#ef4444';

    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.68)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const cardW = 460;
    const cardH = 200;
    const cx = (WIDTH - cardW) / 2;
    const cy = (HEIGHT - cardH) / 2;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cardW, cardH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accent;
    ctx.font = '700 34px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(isSuccess ? 'MISSION COMPLETE' : 'MISSION FAILED', WIDTH / 2, cy + 62);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '400 17px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(reason, WIDTH / 2, cy + 106);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 15px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('Press R or Enter to Restart', WIDTH / 2, cy + 154);

    ctx.restore();
  }

  _drawBar(x, y, w, h, value, color, label) {
    const { ctx } = this;
    const clamped = Math.max(0, Math.min(1, value));

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fill();
    ctx.stroke();

    if (clamped > 0) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x + 1, y + 1, (w - 2) * clamped, h - 2, 3);
      ctx.fill();
    }

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${label} ${Math.round(clamped * 100)}%`, x + w + 10, y + h / 2);
  }
}
