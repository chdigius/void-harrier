import * as THREE from 'three';
import {
  TUNNEL_RADIUS,
  COLOR_CYAN,
  COLOR_MAGENTA,
  PLAYER_ROT_SPEED,
  PLAYER_STEP_REPEAT,
  PLAYER_IFRAMES
} from './constants.js';
import { angleForLane, wrapLane } from './Tunnel.js';

/**
 * Returns `current` stepped toward `target` by at most `maxStep`, taking
 * the shortest arc around a circle.
 */
function approachAngle(current, target, maxStep) {
  const twoPi = Math.PI * 2;
  let diff = target - current;
  diff = ((diff + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
  if (Math.abs(diff) <= maxStep) return target;
  return current + Math.sign(diff) * maxStep;
}

export class Player {
  constructor() {
    this.laneIndex = 0;
    this.displayAngle = angleForLane(0);

    this._stepRepeatTimer = 0;
    this._lastStepDir = 0;

    this.iframes = 0;
    this._blinkTimer = 0;
    this._blinkVisible = true;

    this.mesh = this._buildMesh();
    this._syncTransform();
  }

  _buildMesh() {
    const group = new THREE.Group();

    // Two forward prongs (magenta) + a cyan core. When the player looks
    // down -Z, local -Z extends into the tunnel.
    const prongGeom = new THREE.BoxGeometry(0.15, 0.15, 1.1);
    const prongMat = new THREE.MeshBasicMaterial({ color: COLOR_MAGENTA });

    const left = new THREE.Mesh(prongGeom, prongMat);
    left.position.set(-0.35, 0, -0.55);
    const right = new THREE.Mesh(prongGeom, prongMat);
    right.position.set(0.35, 0, -0.55);

    const coreGeom = new THREE.BoxGeometry(0.55, 0.3, 0.45);
    const coreMat = new THREE.MeshBasicMaterial({ color: COLOR_CYAN });
    const core = new THREE.Mesh(coreGeom, coreMat);
    core.position.set(0, 0, 0.05);

    // Outward-pointing fin so there's a clear "top" to the ship.
    const finGeom = new THREE.BoxGeometry(0.08, 0.4, 0.35);
    const fin = new THREE.Mesh(finGeom, prongMat);
    fin.position.set(0, 0.25, 0.0);

    group.add(left, right, core, fin);
    return group;
  }

  /**
   * Places the ship on the rim at `displayAngle` with "up" pointing
   * outward radially so the fin looks correct from any angle.
   */
  _syncTransform() {
    const a = this.displayAngle;
    const x = Math.cos(a) * TUNNEL_RADIUS;
    const y = Math.sin(a) * TUNNEL_RADIUS;
    this.mesh.position.set(x, y, 0);

    // lookAt uses mesh.up to build an orthonormal basis - set it first.
    this.mesh.up.set(Math.cos(a), Math.sin(a), 0);
    this.mesh.lookAt(x, y, -1);
  }

  _step(dir) {
    this.laneIndex = wrapLane(this.laneIndex + dir);
  }

  update(dt, input) {
    // Lane-step input with hold-repeat cadence.
    let dir = 0;
    if (input.left && !input.right) dir = -1;
    else if (input.right && !input.left) dir = 1;

    if (dir !== 0) {
      if (this._lastStepDir !== dir) {
        this._step(dir);
        this._stepRepeatTimer = PLAYER_STEP_REPEAT;
        this._lastStepDir = dir;
      } else {
        this._stepRepeatTimer -= dt;
        if (this._stepRepeatTimer <= 0) {
          this._step(dir);
          this._stepRepeatTimer += PLAYER_STEP_REPEAT;
        }
      }
    } else {
      this._lastStepDir = 0;
      this._stepRepeatTimer = 0;
    }

    // Visual: ease displayAngle toward the lane's angle.
    const targetAngle = angleForLane(this.laneIndex);
    this.displayAngle = approachAngle(this.displayAngle, targetAngle, PLAYER_ROT_SPEED * dt);

    // i-frames blink.
    if (this.iframes > 0) {
      this.iframes -= dt;
      this._blinkTimer -= dt;
      if (this._blinkTimer <= 0) {
        this._blinkVisible = !this._blinkVisible;
        this._blinkTimer = 0.08;
      }
      if (this.iframes <= 0) {
        this._blinkVisible = true;
      }
      this.mesh.visible = this._blinkVisible;
    } else {
      this.mesh.visible = true;
    }

    this._syncTransform();
  }

  /**
   * Returns true if the hit landed (player took damage), false if it
   * was blocked by invulnerability frames.
   */
  hit() {
    if (this.iframes > 0) return false;
    this.iframes = PLAYER_IFRAMES;
    this._blinkTimer = 0.08;
    this._blinkVisible = false;
    return true;
  }

  reset() {
    this.laneIndex = 0;
    this.displayAngle = angleForLane(0);
    this._stepRepeatTimer = 0;
    this._lastStepDir = 0;
    this.iframes = 0;
    this._blinkVisible = true;
    this.mesh.visible = true;
    this._syncTransform();
  }
}
