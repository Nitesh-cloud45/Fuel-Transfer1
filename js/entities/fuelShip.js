import { CONFIG } from '../config.js';

/**
 * Player-controlled fuel tanker spacecraft with momentum, rotation,
 * forward/reverse thrust, drifting, and boundary handling.
 */
export class FuelShip {
  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0; // Radians; 0 points right toward the receiving ship
    this.angularVelocity = 0;
    this.radius = 48; // Approximate collision/boundary radius
    this.maxFuel = 1.0;
    this.fuel = 1.0; // 0..maxFuel
    this.health = 1.0; // 0..1 (25% damage per hit)
    this.stability = 1.0; // 0..1
    this.damageCooldown = 0; // Seconds of invulnerability after hit
    this.destroyed = false;

    // Movement tuning
    this.thrustPower = 380; // px/s^2 forward acceleration
    this.reversePower = 230; // px/s^2 reverse acceleration
    this.rotationAccel = 9.5; // rad/s^2
    this.maxAngularSpeed = 3.2; // rad/s
    this.maxSpeed = 360; // px/s
    this.linearDrag = 0.65; // Gentle space drift damping
    this.angularDrag = 4.2; // Smooth rotational damping

    // Active thruster states for visual feedback
    this.thrustingForward = false;
    this.thrustingReverse = false;
    this.turningLeft = false;
    this.turningRight = false;
  }

  /**
   * Returns the world coordinates of the front fuel transfer nozzle tip.
   * @returns {{ x: number, y: number }}
   */
  getNozzlePosition() {
    const offset = 76;
    return {
      x: this.x + Math.cos(this.angle) * offset,
      y: this.y + Math.sin(this.angle) * offset,
    };
  }

  /**
   * Resets ship to starting state.
   * @param {number} x
   * @param {number} y
   * @param {number} [maxFuel=1.0]
   */
  reset(x, y, maxFuel = 1.0) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.angularVelocity = 0;
    this.maxFuel = maxFuel;
    this.fuel = maxFuel;
    this.health = 1.0;
    this.stability = 1.0;
    this.damageCooldown = 0;
    this.destroyed = false;
    this.thrustingForward = false;
    this.thrustingReverse = false;
    this.turningLeft = false;
    this.turningRight = false;
  }

  /**
   * Applies hull damage if collision cooldown has elapsed.
   * Returns true if damage was applied.
   * @param {number} [amount=0.25]
   * @returns {boolean}
   */
  applyDamage(amount = 0.25) {
    if (this.damageCooldown > 0 || this.destroyed) return false;
    this.health = Math.max(0, this.health - amount);
    this.damageCooldown = 1.0;
    if (this.health <= 0) {
      this.health = 0;
      this.destroyed = true;
    }
    return true;
  }

  /**
   * @param {number} dt Delta time in seconds.
   * @param {import('../input.js').InputHandler} input
   */
  update(dt, input) {
    if (this.damageCooldown > 0) {
      this.damageCooldown = Math.max(0, this.damageCooldown - dt);
    }

    const forward = input.isKeyDown('KeyW') || input.isKeyDown('ArrowUp');
    const reverse = input.isKeyDown('KeyS') || input.isKeyDown('ArrowDown');
    const left = input.isKeyDown('KeyA') || input.isKeyDown('ArrowLeft');
    const right = input.isKeyDown('KeyD') || input.isKeyDown('ArrowRight');

    this.thrustingForward = forward;
    this.thrustingReverse = reverse;
    this.turningLeft = left;
    this.turningRight = right;

    // Rotation control with angular momentum
    if (left) {
      this.angularVelocity -= this.rotationAccel * dt;
    }
    if (right) {
      this.angularVelocity += this.rotationAccel * dt;
    }

    // Apply rotational damping and clamp
    this.angularVelocity *= Math.max(0, 1 - this.angularDrag * dt);
    this.angularVelocity = Math.max(
      -this.maxAngularSpeed,
      Math.min(this.maxAngularSpeed, this.angularVelocity)
    );
    this.angle += this.angularVelocity * dt;

    // Forward & reverse acceleration along ship heading
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);

    if (forward) {
      this.vx += cos * this.thrustPower * dt;
      this.vy += sin * this.thrustPower * dt;
    }
    if (reverse) {
      this.vx -= cos * this.reversePower * dt;
      this.vy -= sin * this.reversePower * dt;
    }

    // Gentle drift drag so the ship glides naturally
    const dragFactor = Math.exp(-this.linearDrag * dt);
    this.vx *= dragFactor;
    this.vy *= dragFactor;

    // Clamp max speed
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > this.maxSpeed) {
      const scale = this.maxSpeed / speed;
      this.vx *= scale;
      this.vy *= scale;
    }

    // Integrate position
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Keep ship inside screen boundaries
    this._applyScreenBoundaries();
  }

  _applyScreenBoundaries() {
    const pad = this.radius + 10;
    const minX = pad;
    const maxX = CONFIG.WIDTH - pad;
    const minY = pad;
    const maxY = CONFIG.HEIGHT - pad;

    if (this.x < minX) {
      this.x = minX;
      if (this.vx < 0) this.vx *= -0.3;
    } else if (this.x > maxX) {
      this.x = maxX;
      if (this.vx > 0) this.vx *= -0.3;
    }

    if (this.y < minY) {
      this.y = minY;
      if (this.vy < 0) this.vy *= -0.3;
    } else if (this.y > maxY) {
      this.y = maxY;
      if (this.vy > 0) this.vy *= -0.3;
    }
  }

  /**
   * Prevents the player ship from overlapping the receiving ship.
   * @param {import('./receiverShip.js').ReceiverShip} receiver
   */
  resolveCollisionWithReceiver(receiver) {
    const dx = this.x - receiver.x;
    const dy = this.y - receiver.y;
    const dist = Math.hypot(dx, dy);
    const minDist = this.radius + 58;

    if (dist > 0 && dist < minDist) {
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = minDist - dist;
      this.x += nx * overlap;
      this.y += ny * overlap;

      const dot = this.vx * nx + this.vy * ny;
      if (dot < 0) {
        this.vx -= 1.25 * dot * nx;
        this.vy -= 1.25 * dot * ny;
      }
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsed
   */
  draw(ctx, elapsed) {
    const pulse = 0.8 + 0.2 * Math.sin(elapsed * 24);

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // Subtle blink during damage cooldown while keeping ship clearly visible
    if (this.damageCooldown > 0 && Math.floor(this.damageCooldown * 12) % 2 === 0) {
      ctx.globalAlpha = 0.72;
    }

    // Main rear thruster flame (stronger when accelerating forward)
    if (this.thrustingForward) {
      const flame = ctx.createRadialGradient(-68, 0, 4, -96, 0, 44 * pulse);
      flame.addColorStop(0, 'rgba(224, 242, 254, 0.98)');
      flame.addColorStop(0.35, 'rgba(56, 189, 248, 0.9)');
      flame.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.ellipse(-92, 0, 42 * pulse, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Subtle idle glow
      const idle = ctx.createRadialGradient(-68, 0, 2, -76, 0, 18 * pulse);
      idle.addColorStop(0, 'rgba(56, 189, 248, 0.65)');
      idle.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = idle;
      ctx.beginPath();
      ctx.ellipse(-74, 0, 14 * pulse, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Reverse thruster jets (front top & bottom)
    if (this.thrustingReverse) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.beginPath();
      ctx.ellipse(58, -14, 14 * pulse, 4, 0, 0, Math.PI * 2);
      ctx.ellipse(58, 14, 14 * pulse, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // RCS turning puffs
    if (this.turningLeft) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.7)';
      ctx.beginPath();
      ctx.ellipse(36, 22, 4, 9 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (this.turningRight) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.7)';
      ctx.beginPath();
      ctx.ellipse(36, -22, 4, 9 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rear thruster nozzle
    ctx.fillStyle = '#334155';
    ctx.fillRect(-66, -12, 16, 24);

    // Fuel tank pods (top & bottom)
    this._drawFuelPod(ctx, -38, -32, 64, 18);
    this._drawFuelPod(ctx, -38, 14, 64, 18);

    // Main hull body with crisp high-contrast rim
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.2;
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

    // Fuel transfer nozzle (front)
    ctx.fillStyle = '#64748b';
    ctx.fillRect(58, -4, 18, 8);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(76, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Unrotated label beneath ship
    ctx.save();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 13px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('FUEL SHIP', this.x, this.y + 48);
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

    // Amber fuel level inside pod (normalized against maxFuel)
    const ratio = this.maxFuel > 0 ? Math.max(0, Math.min(1, this.fuel / this.maxFuel)) : 0;
    const fillW = (w - 8) * ratio;
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 4, fillW, h - 8, 5);
    ctx.fill();
  }
}
