import { CONFIG } from '../config.js';

/**
 * Renders the animated deep-space background with nebula clouds,
 * twinkling stars, planets, and subtle drifting space dust.
 */
export class SpaceBackground {
  constructor() {
    this.width = CONFIG.WIDTH;
    this.height = CONFIG.HEIGHT;
    this.stars = this._createStars(160);
    this.dust = this._createDust(35);
    this.planets = this._createPlanets();
    this._backdropCanvas = this._bakeBackdrop();
  }

  /**
   * Pre-renders static gradient, nebulae, and planets to an offscreen canvas
   * to eliminate per-frame gradient allocations and boost FPS on laptops.
   */
  _bakeBackdrop() {
    const off = document.createElement('canvas');
    off.width = this.width;
    off.height = this.height;
    const octx = off.getContext('2d');
    if (!octx) return null;

    // Deep space gradient
    const bg = octx.createLinearGradient(0, 0, this.width, this.height);
    bg.addColorStop(0, '#040814');
    bg.addColorStop(0.5, '#0b1429');
    bg.addColorStop(1, '#120d26');
    octx.fillStyle = bg;
    octx.fillRect(0, 0, this.width, this.height);

    // Nebula clouds
    this._drawNebula(octx, 260, 220, 340, 'rgba(56, 189, 248, 0.08)');
    this._drawNebula(octx, 980, 440, 380, 'rgba(168, 85, 247, 0.09)');
    this._drawNebula(octx, 640, 620, 290, 'rgba(245, 158, 11, 0.05)');

    // Planets
    for (const planet of this.planets) {
      this._drawPlanet(octx, planet);
    }

    return off;
  }

  _createStars(count) {
    const stars = [];
    for (let i = 0; i < count; i += 1) {
      const layer = Math.random();
      stars.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        radius: 0.6 + layer * 1.6,
        alpha: 0.35 + layer * 0.65,
        twinkleSpeed: 1.0 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
        color: layer > 0.85 ? '#dbeafe' : layer > 0.65 ? '#fef3c7' : '#ffffff',
      });
    }
    return stars;
  }

  _createDust(count) {
    const dust = [];
    for (let i = 0; i < count; i += 1) {
      dust.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        radius: 1 + Math.random() * 2,
        speedX: -6 - Math.random() * 14,
        alpha: 0.08 + Math.random() * 0.14,
      });
    }
    return dust;
  }

  _createPlanets() {
    return [
      {
        x: 210,
        y: 160,
        radius: 64,
        colorTop: '#3b82f6',
        colorBottom: '#1e293b',
        glow: 'rgba(56, 189, 248, 0.25)',
        hasRing: true,
      },
      {
        x: 1090,
        y: 560,
        radius: 95,
        colorTop: '#f59e0b',
        colorBottom: '#451a03',
        glow: 'rgba(245, 158, 11, 0.22)',
        hasRing: false,
      },
      {
        x: 960,
        y: 115,
        radius: 26,
        colorTop: '#94a3b8',
        colorBottom: '#334155',
        glow: 'rgba(148, 163, 184, 0.18)',
        hasRing: false,
      },
    ];
  }

  /**
   * @param {number} dt Delta time in seconds.
   */
  update(dt) {
    for (const p of this.dust) {
      p.x += p.speedX * dt;
      if (p.x < -10) {
        p.x = this.width + 10;
        p.y = Math.random() * this.height;
      }
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsed Total elapsed time in seconds.
   */
  draw(ctx, elapsed) {
    // Blit cached deep-space gradient, nebulae, and planets in one draw call
    if (this._backdropCanvas) {
      ctx.drawImage(this._backdropCanvas, 0, 0);
    } else {
      ctx.fillStyle = '#070d1e';
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // Stars
    for (const s of this.stars) {
      const twinkle = 0.65 + 0.35 * Math.sin(elapsed * s.twinkleSpeed + s.phase);
      ctx.globalAlpha = s.alpha * twinkle;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Drifting space dust
    ctx.fillStyle = '#e2e8f0';
    for (const d of this.dust) {
      ctx.globalAlpha = d.alpha;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _drawNebula(ctx, x, y, radius, color) {
    const grad = ctx.createRadialGradient(x, y, 10, x, y, radius);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  _drawPlanet(ctx, planet) {
    const { x, y, radius, colorTop, colorBottom, glow, hasRing } = planet;

    // Outer atmosphere glow
    const atm = ctx.createRadialGradient(x, y, radius * 0.7, x, y, radius * 1.45);
    atm.addColorStop(0, glow);
    atm.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = atm;
    ctx.beginPath();
    ctx.arc(x, y, radius * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Back half of ring
    if (hasRing) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.28);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.65, radius * 0.42, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Planet body
    const body = ctx.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
    body.addColorStop(0, colorTop);
    body.addColorStop(1, colorBottom);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle terminator shadow
    const shadow = ctx.createRadialGradient(
      x - radius * 0.35,
      y - radius * 0.35,
      radius * 0.2,
      x,
      y,
      radius * 1.05
    );
    shadow.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    shadow.addColorStop(0.65, 'rgba(0, 0, 0, 0)');
    shadow.addColorStop(1, 'rgba(2, 6, 23, 0.55)');
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Front half of ring
    if (hasRing) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.28);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.48)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.65, radius * 0.42, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }
  }
}
