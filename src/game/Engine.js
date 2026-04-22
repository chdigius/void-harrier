import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

import {
  CAMERA_Z,
  CAMERA_FOLLOW_ROLL,
  COLOR_BG_TOP,
  COLOR_ENEMY,
  PLAYER_FIRE_RATE,
  SCORE_PER_KILL
} from './constants.js';
import { createTunnel } from './Tunnel.js';
import { Player } from './Player.js';
import { ProjectilePool } from './Projectile.js';
import { EnemyManager } from './Enemy.js';
import { EffectManager } from './Effects.js';
import { checkBulletEnemyCollisions } from './Collisions.js';
import { gameState, resetRun, setPhase } from './GameState.js';
import {
  initInput,
  disposeInput,
  isLeftPressed,
  isRightPressed,
  isFirePressed,
  consumeOverlayPress
} from './Input.js';

/**
 * Top-level game engine. Owns the Three.js renderer, scene, composer,
 * entities, and the main loop. Mutates `gameState` for the Vue HUD.
 */
export class Engine {
  constructor(canvas) {
    this.canvas = canvas;

    this._initRenderer();
    this._initScene();
    this._initPostFX();
    this._initEntities();

    this._fireCooldown = 0;
    this._lastTime = performance.now();
    this._running = true;

    initInput();

    this._boundResize = () => this._resize();
    window.addEventListener('resize', this._boundResize);
    this._resize();

    this._frame = this._frame.bind(this);
    requestAnimationFrame(this._frame);
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(COLOR_BG_TOP, 1);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = this._makeGradientBackground();
    this.scene.fog = new THREE.FogExp2(COLOR_BG_TOP, 0.022);

    this.camera = new THREE.PerspectiveCamera(72, 1, 0.1, 500);
    this.camera.position.set(0, 0, CAMERA_Z);
    this.camera.lookAt(0, 0, -10);

    this.world = new THREE.Group();
    this.scene.add(this.world);

    this.world.add(createTunnel());
    this.world.add(this._makeStarfield());
  }

  _makeGradientBackground() {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#05000a');
    g.addColorStop(1, '#1a0033');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 2, 256);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _makeStarfield() {
    const count = 500;
    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 220;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 220;
      positions[i * 3 + 2] = -90 - Math.random() * 320;
    }
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.55,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.85
    });
    return new THREE.Points(geom, mat);
  }

  _initPostFX() {
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    // strength, radius, threshold - cranked for that Tempest neon glow.
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 1.35, 0.7, 0.0);
    this.composer.addPass(this.bloom);
  }

  _initEntities() {
    this.player = new Player();
    this.world.add(this.player.mesh);

    this.bullets = new ProjectilePool(this.world, 64);
    this.enemies = new EnemyManager(this.world, 64);
    this.effects = new EffectManager(this.world, 32);
  }

  _resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloom.resolution.set(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _frame(now) {
    if (!this._running) return;
    const dtRaw = (now - this._lastTime) / 1000;
    this._lastTime = now;
    // Clamp long hitches (tab regain focus, etc.) so physics doesn't jump.
    const dt = Math.min(dtRaw, 0.05);

    this._update(dt);
    this.composer.render();
    requestAnimationFrame(this._frame);
  }

  _update(dt) {
    if (gameState.phase === 'playing') {
      this._updatePlaying(dt);
    } else if (consumeOverlayPress()) {
      this._startNewRun();
    }

    // Effects and camera keep ticking in all phases so the world looks alive.
    this.effects.update(dt);
    this._updateCamera(dt);
  }

  _startNewRun() {
    resetRun();
    this.player.reset();
    this.bullets.reset();
    this.enemies.reset();
    this.effects.reset();
    this._fireCooldown = 0;
    setPhase('playing');
  }

  _updatePlaying(dt) {
    const input = {
      left: isLeftPressed(),
      right: isRightPressed()
    };
    this.player.update(dt, input);

    this._fireCooldown -= dt;
    if (isFirePressed() && this._fireCooldown <= 0) {
      this.bullets.spawn(this.player.laneIndex, 0);
      this._fireCooldown = 1 / PLAYER_FIRE_RATE;
    }

    this.bullets.update(dt);
    this.enemies.update(dt, gameState.score, (enemy) => this._onEnemyReachedPlayer(enemy));

    checkBulletEnemyCollisions(this.bullets, this.enemies, (bullet, enemy) => {
      this.bullets.kill(bullet);
      this.effects.spawnBurst(enemy.laneIndex, enemy.z);
      this.enemies.kill(enemy);
      gameState.score += SCORE_PER_KILL;
    });
  }

  _onEnemyReachedPlayer(enemy) {
    if (enemy.laneIndex !== this.player.laneIndex) {
      // Miss-through: enemy slipped past on a different lane. No life loss.
      return;
    }
    if (!this.player.hit()) return; // i-frames absorb it

    this.effects.spawnBurst(this.player.laneIndex, 0, COLOR_ENEMY);
    gameState.lives -= 1;

    if (gameState.lives <= 0) {
      if (gameState.score > gameState.highScore) {
        gameState.highScore = gameState.score;
      }
      setPhase('gameover');
    }
  }

  _updateCamera(dt) {
    // Follow-roll: camera rolls a fraction of the player's angle.
    const targetRoll = this.player
      ? -this.player.displayAngle * CAMERA_FOLLOW_ROLL
      : 0;
    const current = this.camera.rotation.z;
    const alpha = 1 - Math.exp(-dt * 6);
    this.camera.rotation.z = current + (targetRoll - current) * alpha;
  }

  dispose() {
    this._running = false;
    window.removeEventListener('resize', this._boundResize);
    disposeInput();
    this.renderer.dispose();
  }
}
