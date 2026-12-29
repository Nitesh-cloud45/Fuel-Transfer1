/**
 * Receiving spacecraft waiting for fuel transfer.
 */
export class ReceiverShip {
  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x, y) {
    this.baseX = x;
    this.baseY = y;
    this.x = x;
    this.y = y;
    this.fuel = 0.25; // 0..1
  }

  /**
   * @param {number} elapsed Total elapsed time in seconds.
   */
  update(elapsed) {
    // Slightly out-of-phase idle float
    this.y = this.baseY + Math.sin(elapsed * 1.6 + 1.4) * 5;
  }

  /**
   * Returns the world coordinates of the docking port beacon.
   * @returns {{ x: number, y: number }}
   */
  getDockingPortPosition() {
    return { x: this.x - 68, y: this.y };
  }

  /**
   * Resets receiving ship state.
   * @param {number} startingFuel
   */
  reset(startingFuel = 0.2) {
    this.fuel = startingFuel;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsed
   * @param {boolean} [isDockingReady=false]
   * @param {boolean} [isTransferring=false]
   */
  draw(ctx, elapsed, isDockingReady = false, isTransferring = false) {
    const beacon = 0.45 + 0.55 * Math.sin(elapsed * 4.5);

    ctx.save();
    ctx.translate(this.x, this.y);

    // Docking zone guide ring on the left side
    const zoneColor = isTransferring
      ? 'rgba(245, 158, 11, 0.7)'
      : isDockingReady
        ? 'rgba(34, 197, 94, 0.65)'
        : 'rgba(56, 189, 248, 0.28)';
    ctx.strokeStyle = zoneColor;
    ctx.lineWidth = isDockingReady || isTransferring ? 2.5 : 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(-68, 0, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Solar panels (top & bottom)
    this._drawSolarPanel(ctx, -18, -68, 36, 44);
    this._drawSolarPanel(ctx, -18, 24, 36, 44);

    // Panel struts
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(0, -18);
    ctx.moveTo(0, 18);
    ctx.lineTo(0, 24);
    ctx.stroke();

    // Main station / ship hull
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-48, -22, 96, 44, 12);
    ctx.fill();
    ctx.stroke();

    // Blue identification band
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(-30, -22, 12, 44);

    // Onboard fuel gauge bar
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-6, -10, 40, 20, 5);
    ctx.fill();

    const fillW = Math.max(0, 34 * this.fuel);
    ctx.fillStyle = this.fuel < 0.35 ? '#ef4444' : '#22c55e';
    ctx.beginPath();
    ctx.roundRect(-3, -7, fillW, 14, 3);
    ctx.fill();

    // Docking port (front / left facing fuel ship)
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-66, -10, 18, 20);
    ctx.fillStyle = `rgba(34, 197, 94, ${beacon})`;
    ctx.beginPath();
    ctx.arc(-68, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    // Rear communication antenna
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, 0);
    ctx.lineTo(74, 0);
    ctx.stroke();
    ctx.fillStyle = `rgba(248, 113, 113, ${beacon})`;
    ctx.beginPath();
    ctx.arc(76, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    // Label below ship
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 13px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('RECEIVING SHIP', 0, 76);

    ctx.restore();
  }

  _drawSolarPanel(ctx, x, y, w, h) {
    ctx.fillStyle = '#1e3a8a';
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1.5;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    // Grid lines
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w / 2, y + h);
    for (let row = 1; row < 4; row += 1) {
      const ry = y + (h / 4) * row;
      ctx.moveTo(x, ry);
      ctx.lineTo(x + w, ry);
    }
    ctx.stroke();
  }
}
