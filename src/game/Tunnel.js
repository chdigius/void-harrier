import * as THREE from 'three';
import {
  TUNNEL_RADIUS,
  TUNNEL_LENGTH,
  LANE_COUNT,
  RING_COUNT,
  COLOR_MAGENTA,
  COLOR_CYAN
} from './constants.js';

// Shared lane-math helpers. Gameplay stays lane-discrete; floating angles
// exist only for rendering and camera polish.

export const laneStep = (Math.PI * 2) / LANE_COUNT;

export function wrapLane(i) {
  return ((i % LANE_COUNT) + LANE_COUNT) % LANE_COUNT;
}

export function angleForLane(i) {
  return wrapLane(i) * laneStep;
}

const TWO_PI = Math.PI * 2;

export function normalizeAngle(angle) {
  return ((angle % TWO_PI) + TWO_PI) % TWO_PI;
}

export function laneForAngle(angle) {
  return wrapLane(Math.round(normalizeAngle(angle) / laneStep));
}

/**
 * Writes the (x, y, z) world position of a point on `laneIndex` at depth
 * `z` into `target` (a THREE.Vector3). If no target is given, one is
 * allocated. Returning the vector makes this chainable.
 */
export function positionOnLane(laneIndex, z, target) {
  const a = angleForLane(laneIndex);
  const out = target || new THREE.Vector3();
  out.set(Math.cos(a) * TUNNEL_RADIUS, Math.sin(a) * TUNNEL_RADIUS, z);
  return out;
}

/**
 * Builds the tunnel scene graph: magenta lane lines running down the
 * tube and cyan rings at regular depth intervals. Returned group is
 * ready to add to the scene.
 */
export function createTunnel() {
  const group = new THREE.Group();

  // Lane lines
  const laneMat = new THREE.LineBasicMaterial({ color: COLOR_MAGENTA });
  for (let i = 0; i < LANE_COUNT; i++) {
    const a = angleForLane(i);
    const x = Math.cos(a) * TUNNEL_RADIUS;
    const y = Math.sin(a) * TUNNEL_RADIUS;
    const geom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, y, 0),
      new THREE.Vector3(x, y, -TUNNEL_LENGTH)
    ]);
    group.add(new THREE.Line(geom, laneMat));
  }

  // Rings - closed cyan circles at regular depth intervals.
  const ringSegments = 64;
  const ringPoints = [];
  for (let s = 0; s <= ringSegments; s++) {
    const a = (s / ringSegments) * TWO_PI;
    ringPoints.push(
      new THREE.Vector3(Math.cos(a) * TUNNEL_RADIUS, Math.sin(a) * TUNNEL_RADIUS, 0)
    );
  }
  const ringGeom = new THREE.BufferGeometry().setFromPoints(ringPoints);
  const ringMat = new THREE.LineBasicMaterial({ color: COLOR_CYAN });

  for (let r = 0; r < RING_COUNT; r++) {
    const ring = new THREE.Line(ringGeom, ringMat);
    ring.position.z = -(r / (RING_COUNT - 1)) * TUNNEL_LENGTH;
    group.add(ring);
  }

  return group;
}
