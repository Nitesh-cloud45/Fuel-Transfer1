import { CONFIG } from './config.js';

/**
 * Handles canvas rendering for fuel transfer effects, damage flash,
 * HUD gauges, level badges, and end-state overlays.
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
   * @param {number} stability 0..1
   */
  drawFuelStream(from, to, elapsed, stability = 1) {
    const { ctx } = this;
    const isStable = stability > 0.45;
    ctx.save();

    // Outer glow
    ctx.strokeStyle = isStable ? 'rgba(245, 158, 11, 0.38)' : 'rgba(239, 68, 68, 0.42)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    // Animated dashed core
    ctx.strokeStyle = isStable ? '#fde047' : '#fca5a5';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -elapsed * 130;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  /**
   * Draws a red edge vignette when the player ship takes hull damage.
   * @param {number} intensity 0..1
   */
  drawDamageFlash(intensity) {
    if (intensity <= 0) return;
    const { ctx } = this;
    const { WIDTH, HEIGHT } = CONFIG;

    ctx.save();
    const grad = ctx.createRadialGradient(
      WIDTH / 2,
      HEIGHT / 2,
      HEIGHT * 0.25,
      WIDTH / 2,
      HEIGHT / 2,
      WIDTH * 0.65
    );
    grad.addColorStop(0, 'rgba(239, 68, 68, 0)');
    grad.addColorStop(1, `rgba(239, 68, 68, ${intensity * 0.45})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }

  /**
   * Draws a simple expanding explosion ring when the ship is destroyed.
   * @param {number} x
   * @param {number} y
   * @param {number} progress 0..1
   */
  drawExplosion(x, y, progress) {
    const { ctx } = this;
    const r = 18 + progress * 95;
    const alpha = Math.max(0, 1 - progress);

    ctx.save();
    ctx.strokeStyle = `rgba(251, 146, 60, ${alpha})`;
    ctx.lineWidth = 8 * alpha + 1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = `rgba(254, 240, 138, ${alpha * 0.65})`;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Draws hull health, fuel, stability, and mission progress HUD.
   * @param {object} gameState
   */
  drawHUD(gameState) {
    const { ctx } = this;
    const { WIDTH, HEIGHT, COLORS } = CONFIG;

    ctx.save();

    // Top-left panel
    const panelX = 18;
    const panelY = 14;
    const panelW = 260;
    const panelH = 114;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.76)';
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, panelW, panelH, 8);
    ctx.fill();
    ctx.stroke();

    const hullColor =
      gameState.health > 0.5 ? '#22c55e' : gameState.health > 0.25 ? '#f59e0b' : '#ef4444';
    const stabColor = gameState.stability > 0.45 ? '#38bdf8' : '#ef4444';

    this._drawBar(panelX + 12, panelY + 12, 142, 12, gameState.health, hullColor, 'HULL');
    this._drawBar(panelX + 12, panelY + 37, 142, 12, gameState.shipFuelRatio, '#f59e0b', 'FUEL');
    this._drawBar(panelX + 12, panelY + 62, 142, 12, gameState.stability, stabColor, 'STABILITY');
    this._drawBar(panelX + 12, panelY + 87, 142, 12, gameState.progress, '#22c55e', 'PROGRESS');

    // Top-right level & telemetry
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = '700 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `LEVEL ${gameState.levelId}/${gameState.totalLevels}  —  ${gameState.levelName.toUpperCase()}`,
      WIDTH - 20,
      18
    );

    ctx.fillStyle = COLORS.textMuted;
    ctx.font = '500 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `FPS: ${gameState.fps}  |  SPEED: ${Math.round(gameState.speed || 0)}  |  SHIPS: ${gameState.completedReceivers}/${gameState.totalReceivers}`,
      WIDTH - 20,
      40
    );

    // Docking / transfer status badge (top center)
    if (gameState.state === 'playing' && (gameState.isTransferring || gameState.isDockingReady || gameState.statusMessage)) {
      const label = gameState.statusMessage
        ? gameState.statusMessage
        : gameState.isTransferring
          ? `TRANSFERRING FUEL${gameState.stability < 0.5 ? ' (UNSTABLE!)' : '...'}`
          : 'DOCKING ALIGNED — HOLD POSITION';
      const badgeColor = gameState.isTransferring
        ? gameState.stability < 0.5
          ? '#ef4444'
          : '#f59e0b'
        : '#22c55e';

      ctx.font = '600 13px system-ui, -apple-system, "Segoe UI", sans-serif';
      const textW = ctx.measureText(label).width;
      const bw = textW + 28;
      const bx = (WIDTH - bw) / 2;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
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
    if (gameState.showHints !== false) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
      ctx.font = '500 13px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(
        'W/↑ Thrust  •  S/↓ Reverse  •  A/D Rotate  •  E Disconnect  •  L Levels  •  R Restart  •  Esc Menu',
        WIDTH / 2,
        HEIGHT - 14
      );
    }

    ctx.restore();
  }

  /**
   * Draws end-state overlay for level clear, campaign victory, or failure.
   * @param {'level_clear'|'victory'|'failed'} outcome
   * @param {string} title
   * @param {string} reason
   */
  drawEndOverlay(outcome, title, reason) {
    const { ctx } = this;
    const { WIDTH, HEIGHT } = CONFIG;
    const isGood = outcome === 'level_clear' || outcome === 'victory';
    const accent = isGood ? '#22c55e' : '#ef4444';

    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const cardW = 500;
    const cardH = 210;
    const cx = (WIDTH - cardW) / 2;
    const cy = (HEIGHT - cardH) / 2;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cardW, cardH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accent;
    ctx.font = '700 32px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(title, WIDTH / 2, cy + 60);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '400 17px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(reason, WIDTH / 2, cy + 106);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 15px ui-monospace, SFMono-Regular, Menlo, monospace';
    const prompt =
      outcome === 'level_clear'
        ? 'Enter / N Next Level  •  R Replay  •  L Levels'
        : outcome === 'victory'
          ? 'Enter Replay Campaign  •  L Select Level'
          : 'R / Enter Restart Level  •  L Levels';
    ctx.fillText(prompt, WIDTH / 2, cy + 158);

    ctx.restore();
  }

  /**
   * Draws the campaign level select overlay showing unlocked and completed levels.
   * @param {Array<{ id: number, name: string, receivers: Array<object> }>} levels
   * @param {import('./progress.js').ProgressManager} progress
   * @param {number} currentLevelIndex
   */
  drawLevelSelect(levels, progress, currentLevelIndex) {
    const { ctx } = this;
    const { WIDTH, HEIGHT } = CONFIG;

    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const panelW = 680;
    const panelH = 360;
    const px = (WIDTH - panelW) / 2;
    const py = (HEIGHT - panelH) / 2;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(px, py, panelW, panelH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 28px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('CAMPAIGN LEVELS', WIDTH / 2, py + 48);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '400 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `UNLOCKED: ${progress.getUnlockedCount()} / ${levels.length}   •   Press 1-${levels.length} to Launch   •   L to Close`,
      WIDTH / 2,
      py + 82
    );

    const rowStartY = py + 118;
    const rowH = 42;
    levels.forEach((level, idx) => {
      const y = rowStartY + idx * (rowH + 6);
      const unlocked = progress.isUnlocked(level.id);
      const completed = progress.isCompleted(level.id);
      const isCurrent = idx === currentLevelIndex;

      ctx.fillStyle = isCurrent
        ? 'rgba(56, 189, 248, 0.18)'
        : unlocked
          ? 'rgba(30, 41, 59, 0.85)'
          : 'rgba(15, 23, 42, 0.6)';
      ctx.strokeStyle = isCurrent ? '#38bdf8' : completed ? '#22c55e' : '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(px + 38, y, panelW - 76, rowH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = unlocked ? '#f8fafc' : '#64748b';
      ctx.font = '600 15px system-ui, -apple-system, "Segoe UI", sans-serif';
      const dualTag = level.receivers.length > 1 ? ' [DUAL RESCUE]' : '';
      ctx.fillText(`${level.id}.  ${level.name}${dualTag}`, px + 56, y + rowH / 2);

      ctx.textAlign = 'right';
      ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
      if (completed) {
        ctx.fillStyle = '#22c55e';
        ctx.fillText('COMPLETED', px + panelW - 56, y + rowH / 2);
      } else if (unlocked) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('UNLOCKED', px + panelW - 56, y + rowH / 2);
      } else {
        ctx.fillStyle = '#64748b';
        ctx.fillText('LOCKED', px + panelW - 56, y + rowH / 2);
      }
    });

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
