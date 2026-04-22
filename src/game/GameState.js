import { reactive } from 'vue';
import { PLAYER_LIVES } from './constants.js';

/**
 * Shared reactive state between the Three.js engine and the Vue HUD.
 * Engine mutates each frame; HUD reads reactively.
 *
 * phase: 'title' | 'playing' | 'gameover'
 */
export const gameState = reactive({
  phase: 'title',
  score: 0,
  lives: PLAYER_LIVES,
  highScore: 0
});

export function resetRun() {
  gameState.score = 0;
  gameState.lives = PLAYER_LIVES;
}

export function setPhase(phase) {
  gameState.phase = phase;
}
