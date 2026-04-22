import * as THREE from 'three';
import { COLOR_FLASH } from './constants.js';
import { positionOnLane } from './Tunnel.js';

const _tmpVec = new THREE.Vector3();

/**
 * Pooled expanding-ring bursts for kills and player hits. Each burst
 * fades to zero opacity and grows over `life` seconds, then is retired.
 */
export class EffectManager {
  constructor(parent, poolSize = 32) {
    this.parent = parent;
    this.active = [];
    this._free = [];

    const geom = new THREE.RingGeometry(0.35, 0.55, 24);

    for (let i = 0; i < poolSize; i++) {
      // Each entry gets its own material so opacity animates independently.
      const mat = new THREE.MeshBasicMaterial({
        color: COLOR_FLASH,
        transparent: true,
        opacity: 1,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.visible = false;
      parent.add(mesh);
      this._free.push({
        mesh,
        mat,
        t: 0,
        life: 0.45,
        alive: false
      });
    }
  }

  spawnBurst(laneIndex, z, color) {
    const fx = this._free.pop();
    if (!fx) return null;
    fx.t = 0;
    fx.alive = true;
    fx.mesh.visible = true;
    fx.mesh.scale.setScalar(1);
    fx.mat.opacity = 1;
    if (color !== undefined) fx.mat.color.setHex(color);
    else fx.mat.color.setHex(COLOR_FLASH);

    positionOnLane(laneIndex, z, _tmpVec);
    fx.mesh.position.copy(_tmpVec);
    // Face back up the tunnel so the ring reads clearly from the camera.
    fx.mesh.lookAt(fx.mesh.position.x, fx.mesh.position.y, fx.mesh.position.z + 1);

    this.active.push(fx);
    return fx;
  }

  update(dt) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const fx = this.active[i];
      fx.t += dt;
      const k = fx.t / fx.life;
      if (k >= 1) {
        this._retire(i);
        continue;
      }
      const scale = 1 + k * 5;
      fx.mesh.scale.setScalar(scale);
      fx.mat.opacity = 1 - k;
    }
  }

  _retire(idx) {
    const fx = this.active[idx];
    fx.alive = false;
    fx.mesh.visible = false;
    this.active.splice(idx, 1);
    this._free.push(fx);
  }

  reset() {
    while (this.active.length) this._retire(this.active.length - 1);
  }
}
