import { CONFIG } from './config.js';
import { InputHandler } from './input.js';
import { Renderer } from './renderer.js';
import { SpaceBackground } from './entities/spaceBackground.js';
import { FuelShip } from './entities/fuelShip.js';
import { ReceiverShip } from './entities/receiverShip.js';

/**
 * Core game controller managing the animation loop and game state.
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

    // Phase 2 scene entities
    this.background = new SpaceBackground();
    this.fuelShip = new FuelShip(320, CONFIG.HEIGHT / 2);
    this.receiverShip = new ReceiverShip(940, CONFIG.HEIGHT / 2);

    this.state = 'ready';
    this.elapsed = 0;
    this.fps = 0;
    this._frameCount = 0;
    this._fpsTimer = 0;
    this._lastTime = 0;
    this._rafId = null;
    this._running = false;

    this._loop = this._loop.bind(this);
  }

  /**
   * Starts the main game loop.
   */
  start() {
    if (this._running) return;
    this._running = true;
    this._lastTime = performance.now();
    this._rafId = requestAnimationFrame(this._loop);
  }

  /**
   * Stops the game loop and releases event listeners.
   */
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
   * Advances simulation state.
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

    this.background.update(dt);
    this.fuelShip.update(dt, this.input);
    this.fuelShip.resolveCollisionWithReceiver(this.receiverShip);
    this.receiverShip.update(this.elapsed);
  }

  /**
   * Draws the current frame.
   */
  render() {
    this.background.draw(this.ctx, this.elapsed);
    this.fuelShip.draw(this.ctx, this.elapsed);
    this.receiverShip.draw(this.ctx, this.elapsed);
    this.renderer.drawHUD({
      fps: this.fps,
      state: this.state,
      speed: Math.hypot(this.fuelShip.vx, this.fuelShip.vy),
    });
  }
}
