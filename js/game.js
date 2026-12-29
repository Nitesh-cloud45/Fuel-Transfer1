import { CONFIG } from './config.js';
import { InputHandler } from './input.js';
import { Renderer } from './renderer.js';
import { SpaceBackground } from './entities/spaceBackground.js';
import { FuelShip } from './entities/fuelShip.js';
import { ReceiverShip } from './entities/receiverShip.js';
import { Obstacle } from './entities/obstacle.js';

/**
 * Core game controller managing the loop, docking, fuel transfer,
 * obstacles, collisions, win/loss states, and restart.
 */
export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    if (!this.ctx) {
      throw new Error('Could not initialize 2D canvas context.');
    }

    this.input = new InputHandler(canvas);
    this.renderer = new Renderer(this.ctx);

    this.background = new SpaceBackground();
    this.fuelShip = new FuelShip(220, CONFIG.HEIGHT / 2);
    this.receiverShip = new ReceiverShip(1040, CONFIG.HEIGHT / 2);
    this.obstacles = this._createObstacles();

    this.state = 'playing'; // 'playing' | 'success' | 'failed'
    this.endReason = '';
    this.isDockingReady = false;
    this.isTransferring = false;
    this.shakeTimer = 0;

    this.elapsed = 0;
    this.fps = 0;
    this._frameCount = 0;
    this._fpsTimer = 0;
    this._lastTime = 0;
    this._rafId = null;
    this._running = false;
    this._restartPressed = false;

    this._loop = this._loop.bind(this);
  }

  _createObstacles() {
    return [
      // Static rocky asteroids
      new Obstacle({ type: 'asteroid', x: 470, y: 200, radius: 34, rotationSpeed: 0.2 }),
      new Obstacle({ type: 'asteroid', x: 760, y: 530, radius: 42, rotationSpeed: -0.15 }),
      // Static metallic wreckage debris
      new Obstacle({ type: 'debris', x: 560, y: 500, radius: 30, rotationSpeed: 0.12 }),
      // Moving patrol asteroid
      new Obstacle({
        type: 'moving_asteroid',
        x: 640,
        y: 260,
        radius: 28,
        patrolRange: 110,
        patrolAxis: 'y',
        rotationSpeed: 0.55,
      }),
      // Moving hazard drone
      new Obstacle({
        type: 'drone',
        x: 820,
        y: 280,
        radius: 22,
        patrolRange: 140,
        patrolAxis: 'y',
        rotationSpeed: 0.9,
      }),
    ];
  }

  /**
   * Resets all entities and gameplay state for a fresh run.
   */
  restart() {
    this.fuelShip.reset(220, CONFIG.HEIGHT / 2);
    this.receiverShip.reset(0.2);
    this.obstacles = this._createObstacles();
    this.state = 'playing';
    this.endReason = '';
    this.isDockingReady = false;
    this.isTransferring = false;
    this.shakeTimer = 0;
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTime = performance.now();
    this._rafId = requestAnimationFrame(this._loop);
  }

  destroy() {
    this._running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this.input.destroy();
  }

  /**
   * @param {number} now
   */
  _loop(now) {
    if (!this._running) return;

    const rawDt = (now - this._lastTime) / 1000;
    this._lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), CONFIG.MAX_DELTA_TIME);

    this.update(dt);
    this.render();

    this._rafId = requestAnimationFrame(this._loop);
  }

  /**
   * @param {number} dt Delta time in seconds.
   */
  update(dt) {
    this.elapsed += dt;
    this._frameCount += 1;
    this._fpsTimer += dt;

    if (this._fpsTimer >= 0.5) {
      this.fps = Math.round(this._frameCount / this._fpsTimer);
      this._frameCount = 0;
      this._fpsTimer = 0;
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    // Restart shortcut (R or Enter when ended)
    const wantRestart =
      this.input.isKeyDown('KeyR') ||
      (this.state !== 'playing' && this.input.isKeyDown('Enter'));
    if (wantRestart && !this._restartPressed) {
      this._restartPressed = true;
      this.restart();
      return;
    }
    if (!wantRestart) {
      this._restartPressed = false;
    }

    this.background.update(dt);
    this.receiverShip.update(this.elapsed);

    for (const obs of this.obstacles) {
      obs.update(dt, this.elapsed);
    }

    if (this.state !== 'playing') {
      return;
    }

    // Player movement
    this.fuelShip.update(dt, this.input);
    this.fuelShip.resolveCollisionWithReceiver(this.receiverShip);

    // Obstacle collisions & stability damage
    for (const obs of this.obstacles) {
      const impact = obs.resolveCollision(this.fuelShip);
      if (impact > 20) {
        const damage = Math.min(0.28, (impact / 420) * 0.25 + 0.04);
        this.fuelShip.stability = Math.max(0, this.fuelShip.stability - damage);
        this.shakeTimer = 0.16;
      }
    }

    // Docking & alignment detection
    const nozzle = this.fuelShip.getNozzlePosition();
    const port = this.receiverShip.getDockingPortPosition();
    const distToPort = Math.hypot(nozzle.x - port.x, nozzle.y - port.y);
    const angleDiff = Math.abs(Math.atan2(Math.sin(this.fuelShip.angle), Math.cos(this.fuelShip.angle)));
    const shipSpeed = Math.hypot(this.fuelShip.vx, this.fuelShip.vy);

    this.isDockingReady = distToPort < 68 && angleDiff < 0.7 && shipSpeed < 120;
    this.isTransferring =
      this.isDockingReady && this.fuelShip.fuel > 0 && this.receiverShip.fuel < 1;

    if (this.isTransferring) {
      const transferRate = 0.26; // Full transfer in ~3 seconds
      const amount = Math.min(
        transferRate * dt,
        this.fuelShip.fuel,
        1 - this.receiverShip.fuel
      );
      this.fuelShip.fuel -= amount;
      this.receiverShip.fuel += amount;
    }

    // Win / loss checks
    if (this.receiverShip.fuel >= 1) {
      this.receiverShip.fuel = 1;
      this.state = 'success';
      this.endReason = 'All fuel successfully transferred to the receiving ship!';
    } else if (this.fuelShip.stability <= 0) {
      this.fuelShip.stability = 0;
      this.state = 'failed';
      this.endReason = 'Spacecraft stability reached 0% due to collisions.';
    } else if (this.fuelShip.fuel <= 0) {
      this.fuelShip.fuel = 0;
      this.state = 'failed';
      this.endReason = 'Fuel tank depleted before completing the transfer.';
    }
  }

  render() {
    const { ctx } = this;
    ctx.save();

    // Subtle screen shake on impact
    if (this.shakeTimer > 0) {
      const mag = (this.shakeTimer / 0.16) * 6;
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    this.background.draw(ctx, this.elapsed);

    // Obstacles
    for (const obs of this.obstacles) {
      obs.draw(ctx, this.elapsed);
    }

    // Fuel transfer beam when docked
    if (this.isTransferring) {
      this.renderer.drawFuelStream(
        this.fuelShip.getNozzlePosition(),
        this.receiverShip.getDockingPortPosition(),
        this.elapsed
      );
    }

    this.receiverShip.draw(ctx, this.elapsed, this.isDockingReady, this.isTransferring);
    this.fuelShip.draw(ctx, this.elapsed);

    ctx.restore();

    this.renderer.drawHUD({
      fps: this.fps,
      state: this.state,
      speed: Math.hypot(this.fuelShip.vx, this.fuelShip.vy),
      shipFuel: this.fuelShip.fuel,
      receiverFuel: this.receiverShip.fuel,
      stability: this.fuelShip.stability,
      isDockingReady: this.isDockingReady,
      isTransferring: this.isTransferring,
    });

    if (this.state === 'success' || this.state === 'failed') {
      this.renderer.drawEndOverlay(this.state, this.endReason);
    }
  }
}
