/**
 * Player-controlled fuel tanker spacecraft.
 */
export class FuelShip {
  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x, y) {
    this.baseX = x;
    this.baseY = y;
    this.x = x;
    this.y = y;
    this.fuel = 1.0; // 0..1
  }

  /**
   * @param {number} elapsed Total elapsed time in seconds.
   */
  update(elapsed) {
    // Gentle idle hover motion
    this.y = this.baseY + Math.sin(elapsed * 2.0) * 6;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsed
   */
  draw(ctx, elapsed) {
    const pulse = 0.75 + 0.25 * Math.sin(elapsed * 14);

    ctx.save();
    ctx.translate(this.x, this.y);

    // Thruster flame glow (rear / left side)
    const flame = ctx.createRadialGradient(-68, 0, 4, -84, 0, 32 * pulse);
    flame.addColorStop(0, 'rgba(56, 189, 248, 0.95)');
    flame.addColorStop(0.5, 'rgba(14, 165, 233, 0.45)');
    flame.addColorStop(1, 'rgba(14, 165, 233, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.ellipse(-78, 0, 26 * pulse, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rear thruster nozzle
    ctx.fillStyle = '#334155';
    ctx.fillRect(-66, -12, 16, 24);

    // Fuel tank pods (top & bottom)
    this._drawFuelPod(ctx, -38, -32, 64, 18);
    this._drawFuelPod(ctx, -38, 14, 64, 18);

    // Main hull body
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-50, -18);
    ctx.lineTo(28, -18);
    ctx.lineTo(58, -8);
    ctx.lineTo(58, 8);
    ctx.lineTo(28, 18);
    ctx.lineTo(-50, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Amber tanker stripe
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-32, -5, 48, 10);

    // Cockpit window
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(22, -11);
    ctx.lineTo(44, -6);
    ctx.lineTo(44, 6);
    ctx.lineTo(22, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fuel transfer nozzle (front / right)
    ctx.fillStyle = '#64748b';
    ctx.fillRect(58, -4, 18, 8);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(76, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    // Label below ship
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 13px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('FUEL SHIP', 0, 44);

    ctx.restore();
  }

  _drawFuelPod(ctx, x, y, w, h) {
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    // Amber fuel level inside pod
    const fillW = Math.max(0, (w - 8) * this.fuel);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 4, fillW, h - 8, 5);
    ctx.fill();
  }
}
