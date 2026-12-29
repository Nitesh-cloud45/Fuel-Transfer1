import { CONFIG } from './config.js';
import { InputHandler } from './input.js';
import { Renderer } from './renderer.js';
import { LEVELS } from './levels.js';
import { ProgressManager } from './progress.js';
import { AudioManager } from './audio.js';
import { SpaceBackground } from './entities/spaceBackground.js';
import { FuelShip } from './entities/fuelShip.js';
import { ReceiverShip } from './entities/receiverShip.js';
import { Obstacle } from './entities/obstacle.js';

/**
 * Core game controller managing the 5-level campaign, hull damage,
 * docking stability, fuel transfer, obstacles, and win/loss flow.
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
    this.progress = new ProgressManager(LEVELS.length);
    this.audio = new AudioManager();

    this.levelIndex = this.progress.getLastLevelIndex();
    this.showLevelSelect = false;
    this.settings = {
      screenShake: true,
      showHints: true,
    };
    this.onOpenMenu = null;
    this.fuelShip = new FuelShip(210, CONFIG.HEIGHT / 2);
    this.receivers = [];
    this.obstacles = [];

    this.state = 'playing'; // 'playing' | 'level_clear' | 'victory' | 'failed'
    this.endTitle = '';
    this.endReason = '';
    this.statusMessage = '';
    this.statusTimer = 0;

    this.activeReceiver = null;
    this.isDockingReady = false;
    this.isTransferring = false;
    this.transferStability = 1.0;

    this.shakeTimer = 0;
    this.damageFlash = 0;
    this.explosionTimer = 0;
    this.explosionPos = { x: 0, y: 0 };

    this.elapsed = 0;
    this.fps = 0;
    this._frameCount = 0;
    this._fpsTimer = 0;
    this._lastTime = 0;
    this._rafId = null;
    this._running = false;
    this._restartPressed = false;
    this._nextPressed = false;
    this._levelSelectPressed = false;
    this._disconnectCooldown = 0;

    this._loop = this._loop.bind(this);
    this.loadLevel(this.levelIndex);
    this.state = 'menu';
  }

  /**
   * Starts playing from the current or specified level index.
   * @param {number} [index]
   */
  playLevel(index = this.levelIndex) {
    this.loadLevel(index);
  }

  /**
   * Pauses gameplay and returns to the main menu overlay.
   */
  returnToMenu() {
    this.state = 'menu';
    this.showLevelSelect = false;
    this.audio.setThrustActive(false);
    if (typeof this.onOpenMenu === 'function') {
      this.onOpenMenu();
    }
  }

  /**
   * Loads a level by 0-based index from LEVELS.
   * @param {number} index
   */
  loadLevel(index) {
    const safeIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    const level = LEVELS[safeIndex];
    if (!this.progress.isUnlocked(level.id)) {
      this.statusMessage = `LEVEL ${level.id} IS LOCKED`;
      this.statusTimer = 1.6;
      return;
    }

    this.levelIndex = safeIndex;
    this.progress.setLastLevel(safeIndex);
    this.showLevelSelect = false;

    this.fuelShip.reset(level.playerStart.x, level.playerStart.y, level.playerFuel);
    this.receivers = level.receivers.map((r) => {
      const ship = new ReceiverShip(r.x, r.y);
      ship.reset(r.startingFuel);
      return ship;
    });
    this.obstacles = level.obstacles.map((o) => new Obstacle(o));

    this.state = 'playing';
    this.endTitle = '';
    this.endReason = '';
    this.statusMessage = `${level.name}: ${level.subtitle}`;
    this.statusTimer = 2.6;

    this.activeReceiver = null;
    this.isDockingReady = false;
    this.isTransferring = false;
    this.transferStability = 1.0;

    this.shakeTimer = 0;
    this.damageFlash = 0;
    this.explosionTimer = 0;
    this._disconnectCooldown = 0;
  }

  restart() {
    this.loadLevel(this.levelIndex);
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
    this.audio.destroy();
  }

  _loop(now) {
    if (!this._running) return;

    const rawDt = (now - this._lastTime) / 1000;
    this._lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), CONFIG.MAX_DELTA_TIME);

    this.update(dt);
    this.render();

    this._rafId = requestAnimationFrame(this._loop);
  }

  update(dt) {
    this.elapsed += dt;
    this._frameCount += 1;
    this._fpsTimer += dt;

    if (this._fpsTimer >= 0.5) {
      this.fps = Math.round(this._frameCount / this._fpsTimer);
      this._frameCount = 0;
      this._fpsTimer = 0;
    }

    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 2.5);
    if (this.statusTimer > 0) {
      this.statusTimer = Math.max(0, this.statusTimer - dt);
      if (this.statusTimer === 0) this.statusMessage = '';
    }
    if (this._disconnectCooldown > 0) {
      this._disconnectCooldown = Math.max(0, this._disconnectCooldown - dt);
    }
    if (this.fuelShip.destroyed && this.explosionTimer < 1) {
      this.explosionTimer = Math.min(1, this.explosionTimer + dt * 1.4);
    }

    if (this.state === 'menu') {
      this.background.update(dt);
      for (const r of this.receivers) r.update(this.elapsed);
      for (const obs of this.obstacles) obs.update(dt, this.elapsed);
      return;
    }

    // Return to main menu with Escape or M
    if (this.input.isKeyDown('Escape') || this.input.isKeyDown('KeyM')) {
      this.returnToMenu();
      return;
    }

    // Toggle level select overlay with L
    const wantLevelSelect = this.input.isKeyDown('KeyL');
    if (wantLevelSelect && !this._levelSelectPressed) {
      this._levelSelectPressed = true;
      this.showLevelSelect = !this.showLevelSelect;
      return;
    }
    if (!wantLevelSelect) this._levelSelectPressed = false;

    // Quick jump to unlocked level with keys 1-5 while level select is open
    if (this.showLevelSelect) {
      for (let i = 0; i < LEVELS.length; i += 1) {
        if (this.input.isKeyDown(`Digit${i + 1}`) && this.progress.isUnlocked(LEVELS[i].id)) {
          this.loadLevel(i);
          return;
        }
      }
      this.background.update(dt);
      return;
    }

    // Restart / next level shortcuts
    const wantRestart =
      this.input.isKeyDown('KeyR') ||
      (this.state === 'failed' && this.input.isKeyDown('Enter')) ||
      (this.state === 'victory' && this.input.isKeyDown('Enter'));
    if (wantRestart && !this._restartPressed) {
      this._restartPressed = true;
      if (this.state === 'victory') {
        this.loadLevel(0);
      } else {
        this.restart();
      }
      return;
    }
    if (!wantRestart) this._restartPressed = false;

    const wantNext =
      this.state === 'level_clear' &&
      (this.input.isKeyDown('Enter') || this.input.isKeyDown('KeyN'));
    if (wantNext && !this._nextPressed) {
      this._nextPressed = true;
      this.loadLevel(this.levelIndex + 1);
      return;
    }
    if (!wantNext) this._nextPressed = false;

    this.background.update(dt);
    for (const r of this.receivers) r.update(this.elapsed);
    for (const obs of this.obstacles) obs.update(dt, this.elapsed);

    if (this.state !== 'playing') return;

    const level = LEVELS[this.levelIndex];

    // Player movement
    this.fuelShip.update(dt, this.input);
    this.audio.setThrustActive(this.fuelShip.thrustingForward || this.fuelShip.thrustingReverse);
    for (const r of this.receivers) {
      this.fuelShip.resolveCollisionWithReceiver(r);
    }

    // Obstacle collisions with 25% hull damage & cooldown
    for (const obs of this.obstacles) {
      const impact = obs.resolveCollision(this.fuelShip);
      if (impact > 18) {
        const damaged = this.fuelShip.applyDamage(0.25);
        if (damaged) {
          this.shakeTimer = 0.22;
          this.damageFlash = 1.0;
          this.audio.playCollision();
          this.statusMessage = `HULL HIT! -25% (${Math.round(this.fuelShip.health * 100)}% remaining)`;
          this.statusTimer = 1.4;

          if (this.fuelShip.destroyed) {
            this.explosionPos = { x: this.fuelShip.x, y: this.fuelShip.y };
            this.explosionTimer = 0;
            this.state = 'failed';
            this.audio.setThrustActive(false);
            this.audio.playFailure();
            this.endTitle = 'SHIP DESTROYED';
            this.endReason = 'Hull integrity reached 0% from obstacle collisions.';
            return;
          }
        }
      }
    }

    // Safe manual disconnect with E
    if (this.isTransferring && this.input.isKeyDown('KeyE')) {
      this.isTransferring = false;
      this.isDockingReady = false;
      this._disconnectCooldown = 1.2;
      this.statusMessage = 'SAFE DISCONNECT COMPLETE';
      this.statusTimer = 1.5;
    }

    // Find closest unfueled receiver for docking
    const nozzle = this.fuelShip.getNozzlePosition();
    let bestReceiver = null;
    let bestDist = Infinity;

    for (const r of this.receivers) {
      if (r.fuel >= 1) continue;
      const port = r.getDockingPortPosition();
      const d = Math.hypot(nozzle.x - port.x, nozzle.y - port.y);
      if (d < bestDist) {
        bestDist = d;
        bestReceiver = r;
      }
    }

    this.activeReceiver = bestReceiver;
    const angleDiff = Math.abs(
      Math.atan2(Math.sin(this.fuelShip.angle), Math.cos(this.fuelShip.angle))
    );
    const shipSpeed = Math.hypot(this.fuelShip.vx, this.fuelShip.vy);

    const wasDockingReady = this.isDockingReady;
    // Docking & alignment detection (forgiving, responsive window)
    this.isDockingReady =
      this._disconnectCooldown <= 0 &&
      bestReceiver !== null &&
      bestDist < 86 &&
      angleDiff < 0.85 &&
      shipSpeed < 150;

    if (this.isDockingReady && !wasDockingReady) {
      this.audio.playDockChime();
    }

    this.isTransferring =
      this.isDockingReady && this.fuelShip.fuel > 0 && bestReceiver.fuel < 1;

    if (this.isTransferring && bestReceiver) {
      this.audio.tickTransferSound(dt);
      // Soft tether & damping to prevent unsafe accidental disconnection
      this.fuelShip.vx *= Math.exp(-3.5 * dt);
      this.fuelShip.vy *= Math.exp(-3.5 * dt);

      // Stability monitoring based on speed & alignment wobble
      const speedPenalty = Math.min(1, shipSpeed / 110);
      const anglePenalty = Math.min(1, angleDiff / 0.65);
      this.transferStability = Math.max(0.2, 1 - 0.5 * speedPenalty - 0.4 * anglePenalty);
      this.fuelShip.stability = this.transferStability;

      const effectiveRate = level.transferRate * (0.55 + 0.45 * this.transferStability);
      const amount = Math.min(
        effectiveRate * dt,
        this.fuelShip.fuel,
        1 - bestReceiver.fuel
      );
      this.fuelShip.fuel -= amount;
      bestReceiver.fuel += amount;
    } else {
      // Recover stability smoothly when not transferring
      this.transferStability = Math.min(1, this.transferStability + dt * 0.8);
      this.fuelShip.stability = this.transferStability;
    }

    // Check level completion
    const allFueled = this.receivers.every((r) => r.fuel >= 0.999);
    if (allFueled) {
      for (const r of this.receivers) r.fuel = 1;
      this.progress.markCompleted(level.id);
      this.audio.setThrustActive(false);
      this.audio.playVictory();
      if (this.levelIndex < LEVELS.length - 1) {
        this.state = 'level_clear';
        this.endTitle = `LEVEL ${level.id} COMPLETE`;
        this.endReason = `${level.name} cleared! Level ${level.id + 1} unlocked.`;
      } else {
        this.state = 'victory';
        this.endTitle = 'CAMPAIGN COMPLETE';
        this.endReason = 'You completed all 5 Fuel Transfer missions!';
      }
    } else if (this.fuelShip.fuel <= 0 && !this.isTransferring) {
      this.fuelShip.fuel = 0;
      this.state = 'failed';
      this.audio.setThrustActive(false);
      this.audio.playFailure();
      this.endTitle = 'OUT OF FUEL';
      this.endReason = 'Fuel tank depleted before refueling all target ships.';
    }
  }

  render() {
    const { ctx } = this;
    const level = LEVELS[this.levelIndex];

    ctx.save();

    if (this.shakeTimer > 0 && this.settings.screenShake) {
      const mag = (this.shakeTimer / 0.22) * 7;
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    this.background.draw(ctx, this.elapsed);

    for (const obs of this.obstacles) {
      obs.draw(ctx, this.elapsed);
    }

    if (this.isTransferring && this.activeReceiver) {
      this.renderer.drawFuelStream(
        this.fuelShip.getNozzlePosition(),
        this.activeReceiver.getDockingPortPosition(),
        this.elapsed,
        this.transferStability
      );
    }

    for (const r of this.receivers) {
      const isTarget = r === this.activeReceiver;
      r.draw(
        ctx,
        this.elapsed,
        isTarget && this.isDockingReady,
        isTarget && this.isTransferring
      );
    }

    if (!this.fuelShip.destroyed) {
      this.fuelShip.draw(ctx, this.elapsed);
    } else {
      this.renderer.drawExplosion(this.explosionPos.x, this.explosionPos.y, this.explosionTimer);
    }

    ctx.restore();

    this.renderer.drawDamageFlash(this.damageFlash);

    const totalProgress =
      this.receivers.reduce((sum, r) => sum + r.fuel, 0) / Math.max(1, this.receivers.length);
    const completedReceivers = this.receivers.filter((r) => r.fuel >= 0.999).length;

    if (this.state !== 'menu') {
      this.renderer.drawHUD({
        fps: this.fps,
        state: this.state,
        speed: Math.hypot(this.fuelShip.vx, this.fuelShip.vy),
        health: this.fuelShip.health,
        shipFuelRatio: this.fuelShip.maxFuel > 0 ? this.fuelShip.fuel / this.fuelShip.maxFuel : 0,
        stability: this.transferStability,
        progress: totalProgress,
        levelId: level.id,
        totalLevels: LEVELS.length,
        levelName: level.name,
        completedReceivers,
        totalReceivers: this.receivers.length,
        isDockingReady: this.isDockingReady,
        isTransferring: this.isTransferring,
        statusMessage: this.statusMessage,
        showHints: this.settings.showHints,
      });
    }

    if (this.showLevelSelect) {
      this.renderer.drawLevelSelect(LEVELS, this.progress, this.levelIndex);
    } else if (this.state === 'level_clear' || this.state === 'victory' || this.state === 'failed') {
      this.renderer.drawEndOverlay(this.state, this.endTitle, this.endReason);
    }
  }
}
