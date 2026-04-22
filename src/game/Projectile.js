import * as THREE from 'three';
import { COLOR_CYAN, TUNNEL_LENGTH, BULLET_SPEED } from './constants.js';
import { positionOnLane } from './Tunnel.js';

const _tmpVec = new THREE.Vector3();

/**
 * Pooled player bullets. Each projectile is locked to the lane it was
 * fired on (spec: "Stays on that lane for its full lifetime"), so x/y
 * are derived from laneIndex each frame and only z advances.
 */
export class ProjectilePool {
  constructor(parent, size = 64) {
    this.parent = parent;
    this.active = [];
    this._free = [];

    const geom = new THREE.BoxGeometry(0.18, 0.18, 0.9);
    const mat = new THREE.MeshBasicMaterial({ color: COLOR_CYAN });

    for (let i = 0; i < size; i++) {
      const mesh = new THREE.Mesh(geom, mat);
      mesh.visible = false;
      parent.add(mesh);
      this._free.push({ mesh, laneIndex: 0, z: 0, alive: false });
    }
  }

  spawn(laneIndex, z) {
    const p = this._free.pop();
    if (!p) return null; // pool saturated; drop silently
    p.laneIndex = laneIndex;
    p.z = z;
    p.alive = true;
    p.mesh.visible = true;
    positionOnLane(laneIndex, z, _tmpVec);
    p.mesh.position.copy(_tmpVec);
    this.active.push(p);
    return p;
  }

  update(dt) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i];
      p.z -= BULLET_SPEED * dt;
      if (!p.alive || p.z < -TUNNEL_LENGTH) {
        this._retire(i);
        continue;
      }
      positionOnLane(p.laneIndex, p.z, _tmpVec);
      p.mesh.position.copy(_tmpVec);
    }
  }

  kill(p) {
    const idx = this.active.indexOf(p);
    if (idx >= 0) this._retire(idx);
  }

  _retire(idx) {
    const p = this.active[idx];
    p.alive = false;
    p.mesh.visible = false;
    this.active.splice(idx, 1);
    this._free.push(p);
  }

  reset() {
    while (this.active.length) this._retire(this.active.length - 1);
  }
}
