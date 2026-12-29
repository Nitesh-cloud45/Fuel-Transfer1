/**
 * Space obstacles supporting static asteroids, metallic debris,
 * and moving patrol hazards with physical collision responses.
 */
export class Obstacle {
  /**
   * @param {object} opts
   * @param {'asteroid'|'debris'|'moving_asteroid'|'drone'} opts.type
   * @param {number} opts.x
   * @param {number} opts.y
   * @param {number} opts.radius
   * @param {number} [opts.vx=0]
   * @param {number} [opts.vy=0]
   * @param {number} [opts.patrolRange=0]
   * @param {'x'|'y'} [opts.patrolAxis='y']
   * @param {number} [opts.rotationSpeed=0]
   */
  constructor({
    type,
    x,
    y,
    radius,
    vx = 0,
    vy = 0,
    patrolRange = 0,
    patrolAxis = 'y',
    rotationSpeed = 0,
  }) {
    this.type = type;
    this.originX = x;
    this.originY = y;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = radius;
    this.patrolRange = patrolRange;
    this.patrolAxis = patrolAxis;
    this.angle = Math.random() * Math.PI * 2;
    this.rotationSpeed = rotationSpeed;
    this.phase = Math.random() * Math.PI * 2;
    this.hitFlash = 0;

    // Pre-generate jagged polygon offsets for asteroids
    this.vertices = [];
    if (type === 'asteroid' || type === 'moving_asteroid') {
      const sides = 10;
      for (let i = 0; i < sides; i += 1) {
        const a = (i / sides) * Math.PI * 2;
        const r = this.radius * (0.82 + Math.random() * 0.24);
        this.vertices.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
      }
    }
  }

  /**
   * @param {number} dt
   * @param {number} elapsed
   */
  update(dt, elapsed) {
    this.angle += this.rotationSpeed * dt;
    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt * 3);
    }

    if (this.patrolRange > 0) {
      const speed = this.type === 'drone' ? 1.65 : 1.05;
      const offset = Math.sin(elapsed * speed + this.phase) * this.patrolRange;
      if (this.patrolAxis === 'y') {
        const prevY = this.y;
        this.y = this.originY + offset;
        this.vy = dt > 0 ? (this.y - prevY) / dt : 0;
        this.vx = 0;
      } else {
        const prevX = this.x;
        this.x = this.originX + offset;
        this.vx = dt > 0 ? (this.x - prevX) / dt : 0;
        this.vy = 0;
      }
    }
  }

  /**
   * Resolves physical collision with the player fuel ship.
   * Returns impact speed if a collision occurred, otherwise 0.
   * @param {import('./fuelShip.js').FuelShip} ship
   * @returns {number}
   */
  resolveCollision(ship) {
    const dx = ship.x - this.x;
    const dy = ship.y - this.y;
    const dist = Math.hypot(dx, dy);
    const minDist = this.radius + ship.radius;

    if (dist === 0 || dist >= minDist) return 0;

    const nx = dx / dist;
    const ny = dy / dist;
    const overlap = minDist - dist;

    // Separate ship from obstacle
    ship.x += nx * overlap;
    ship.y += ny * overlap;

    // Relative velocity along normal
    const rvx = ship.vx - this.vx;
    const rvy = ship.vy - this.vy;
    const velAlongNormal = rvx * nx + rvy * ny;

    if (velAlongNormal < 0) {
      const restitution = 0.65;
      const impulse = -(1 + restitution) * velAlongNormal;
      ship.vx += impulse * nx;
      ship.vy += impulse * ny;

      // Also add a slight kick from moving obstacle momentum
      ship.vx += this.vx * 0.15;
      ship.vy += this.vy * 0.15;

      this.hitFlash = 1;
      return Math.abs(velAlongNormal);
    }

    return 0;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsed
   */
  draw(ctx, elapsed) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    if (this.type === 'asteroid' || this.type === 'moving_asteroid') {
      this._drawAsteroid(ctx);
    } else if (this.type === 'debris') {
      this._drawDebris(ctx);
    } else if (this.type === 'drone') {
      this._drawDrone(ctx, elapsed);
    }

    // Impact highlight ring
    if (this.hitFlash > 0) {
      ctx.strokeStyle = `rgba(248, 113, 113, ${this.hitFlash * 0.85})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawAsteroid(ctx) {
    const isMoving = this.type === 'moving_asteroid';
    const grad = ctx.createRadialGradient(
      -this.radius * 0.3,
      -this.radius * 0.3,
      this.radius * 0.15,
      0,
      0,
      this.radius * 1.1
    );
    grad.addColorStop(0, isMoving ? '#94a3b8' : '#78716c');
    grad.addColorStop(1, isMoving ? '#334155' : '#292524');

    ctx.fillStyle = grad;
    ctx.strokeStyle = isMoving ? '#f97316' : '#57534e';
    ctx.lineWidth = isMoving ? 2.2 : 1.8;
    ctx.beginPath();
    this.vertices.forEach((v, i) => {
      if (i === 0) ctx.moveTo(v.x, v.y);
      else ctx.lineTo(v.x, v.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Craters
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.beginPath();
    ctx.arc(-this.radius * 0.28, -this.radius * 0.15, this.radius * 0.22, 0, Math.PI * 2);
    ctx.arc(this.radius * 0.25, this.radius * 0.22, this.radius * 0.15, 0, Math.PI * 2);
    ctx.arc(this.radius * 0.1, -this.radius * 0.32, this.radius * 0.11, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawDebris(ctx) {
    const r = this.radius;

    // Wreckage frame
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-r * 0.85, -r * 0.48, r * 1.7, r * 0.96, 6);
    ctx.fill();
    ctx.stroke();

    // Hazard stripe panel
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-r * 0.55, -r * 0.28, r * 1.1, r * 0.22);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-r * 0.4, -r * 0.28, r * 0.18, r * 0.22);
    ctx.fillRect(-r * 0.05, -r * 0.28, r * 0.18, r * 0.22);
    ctx.fillRect(r * 0.3, -r * 0.28, r * 0.18, r * 0.22);

    // Broken strut
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.6, r * 0.2);
    ctx.lineTo(r * 0.72, r * 0.2);
    ctx.stroke();
  }

  _drawDrone(ctx, elapsed) {
    const r = this.radius;
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 8 + this.phase);

    // Outer warning ring
    ctx.strokeStyle = `rgba(239, 68, 68, ${0.35 + pulse * 0.4})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
    ctx.stroke();

    // Metallic body
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cross fins
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, 0);
    ctx.lineTo(r * 0.9, 0);
    ctx.moveTo(0, -r * 0.9);
    ctx.lineTo(0, r * 0.9);
    ctx.stroke();

    // Blinking red core
    ctx.fillStyle = `rgba(248, 113, 113, ${0.6 + pulse * 0.4})`;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }
}
