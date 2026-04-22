import { HIT_EPSILON } from './constants.js';

/**
 * Lane-bucketed bullet-vs-enemy collision. For each enemy we scan only
 * bullets on the same lane, and call `onHit(bullet, enemy)` when their
 * z values are within `HIT_EPSILON`. First hit wins per enemy per frame
 * (we break out of the inner loop).
 *
 * onHit is expected to retire both the bullet and the enemy.
 */
export function checkBulletEnemyCollisions(bullets, enemies, onHit) {
  for (let i = enemies.active.length - 1; i >= 0; i--) {
    const e = enemies.active[i];
    if (!e.alive) continue;

    for (let j = bullets.active.length - 1; j >= 0; j--) {
      const b = bullets.active[j];
      if (!b.alive) continue;
      if (b.laneIndex !== e.laneIndex) continue;
      if (Math.abs(b.z - e.z) <= HIT_EPSILON) {
        onHit(b, e);
        break;
      }
    }
  }
}
