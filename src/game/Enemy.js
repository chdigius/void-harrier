import * as THREE from 'three';
import {
  COLOR_ENEMY,
  ENEMY_SPEED_MIN,
  ENEMY_SPEED_MAX,
  ENEMY_SPAWN_Z,
  PLAYER_Z_HIT_LINE,
  LANE_COUNT,
  SPAWN_RATE_START,
  SPAWN_RATE_MAX,
  SCORE_RAMP_CAP
} from './constants.js';
import { positionOnLane, wrapLane } from './Tunnel.js';

const _tmpVec = new THREE.Vector3();

class Enemy {
  constructor(mesh) {
    this.mesh = mesh;
    this.laneIndex = 0;
    this.z = ENEMY_SPAWN_Z;
    this.speed = ENEMY_SPEED_MIN;
    this.alive = false;
    this._pulsePhase = 0;
  }
}

/**
 * Pooled enemy "Flippers" (per spec, the only MVP enemy type). Spawns
 * at `ENEMY_SPAWN_Z` and advances along its lane toward +Z until it
 * reaches the player's end, at which point `onReachPlayer` is invoked
 * and the enemy is retired.
 */
export class EnemyManager {
  constructor(parent, poolSize = 64) {
    this.parent = parent;
    this.active = [];
    this._free = [];

    const geom = new THREE.OctahedronGeometry(0.42, 0);
    const mat = new THREE.MeshBasicMaterial({ color: COLOR_ENEMY });

    for (let i = 0; i < poolSize; i++) {
      const mesh = new THREE.Mesh(geom, mat);
      mesh.visible = false;
      parent.add(mesh);
      this._free.push(new Enemy(mesh));
    }
    this._spawnTimer = 0;
  }

  _difficulty(score) {
    const t = Math.min(1, Math.max(0, score / SCORE_RAMP_CAP));
    return {
      spawnRate: SPAWN_RATE_START + (SPAWN_RATE_MAX - SPAWN_RATE_START) * t,
      speed: ENEMY_SPEED_MIN + (ENEMY_SPEED_MAX - ENEMY_SPEED_MIN) * t
    };
  }

  spawn(laneIndex, speed) {
    const e = this._free.pop();
    if (!e) return null;
    e.laneIndex = wrapLane(laneIndex);
    e.z = ENEMY_SPAWN_Z;
    e.speed = speed;
    e.alive = true;
    e._pulsePhase = Math.random() * Math.PI * 2;
    e.mesh.visible = true;
    positionOnLane(e.laneIndex, e.z, _tmpVec);
    e.mesh.position.copy(_tmpVec);
    this.active.push(e);
    return e;
  }

  /**
   * Steps enemies forward, handles spawn cadence, and fires
   * `onReachPlayer(enemy)` exactly once for each enemy that reaches the
   * player's end. The caller decides whether that counts as a player
   * hit (same lane) or a miss-through (other lane). Either way, the
   * enemy is retired here.
   */
  update(dt, score, onReachPlayer) {
    const diff = this._difficulty(score);

    this._spawnTimer -= dt;
    // Guard against huge dt causing an explosion of spawns.
    let spawnsThisFrame = 0;
    while (this._spawnTimer <= 0 && spawnsThisFrame < 4) {
      const lane = Math.floor(Math.random() * LANE_COUNT);
      this.spawn(lane, diff.speed);
      this._spawnTimer += 1 / diff.spawnRate;
      spawnsThisFrame++;
    }
    if (this._spawnTimer < 0) this._spawnTimer = 1 / diff.spawnRate;

    for (let i = this.active.length - 1; i >= 0; i--) {
      const e = this.active[i];
      e.z += e.speed * dt;
      e._pulsePhase += dt * 6;

      const scale = 1 + Math.sin(e._pulsePhase) * 0.12;
      e.mesh.scale.setScalar(scale);
      e.mesh.rotation.x += dt * 2;
      e.mesh.rotation.y += dt * 3;

      positionOnLane(e.laneIndex, e.z, _tmpVec);
      e.mesh.position.copy(_tmpVec);

      if (e.z >= PLAYER_Z_HIT_LINE) {
        onReachPlayer(e);
        this._retire(i);
      }
    }
  }

  kill(e) {
    const idx = this.active.indexOf(e);
    if (idx >= 0) this._retire(idx);
  }

  _retire(idx) {
    const e = this.active[idx];
    e.alive = false;
    e.mesh.visible = false;
    this.active.splice(idx, 1);
    this._free.push(e);
  }

  reset() {
    while (this.active.length) this._retire(this.active.length - 1);
    this._spawnTimer = 0;
  }
}
