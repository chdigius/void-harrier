<script setup>
defineProps({
  state: { type: Object, required: true }
});
</script>

<template>
  <div class="hud" :class="state.phase">
    <div class="stats" v-if="state.phase === 'playing'">
      <div class="stat">
        <span class="label">SCORE</span>
        <span class="value">{{ state.score.toString().padStart(6, '0') }}</span>
      </div>
      <div class="stat">
        <span class="label">LIVES</span>
        <span class="value">{{ state.lives }}</span>
      </div>
    </div>

    <div class="overlay" v-if="state.phase === 'title'">
      <h1 class="title">VOID HARRIER</h1>
      <p class="subtitle">TEMPEST &middot; MEETS &middot; SYNTHWAVE</p>
      <p class="prompt">
        Press <kbd>Enter</kbd>, <kbd>Space</kbd>, or click to start
      </p>
      <div class="controls">
        <div><kbd>A</kbd>/<kbd>D</kbd> or <kbd>&larr;</kbd>/<kbd>&rarr;</kbd> &mdash; rotate</div>
        <div><kbd>Space</kbd> / click &mdash; fire</div>
      </div>
    </div>

    <div class="overlay" v-if="state.phase === 'gameover'">
      <h1 class="title gameover">GAME OVER</h1>
      <p class="score-line">
        FINAL SCORE
        <span class="value">{{ state.score.toString().padStart(6, '0') }}</span>
      </p>
      <p class="score-line" v-if="state.highScore > 0">
        HIGH SCORE
        <span class="value">{{ state.highScore.toString().padStart(6, '0') }}</span>
      </p>
      <p class="prompt">
        Press <kbd>Enter</kbd>, <kbd>Space</kbd>, or click to retry
      </p>
    </div>
  </div>
</template>

<style scoped>
.hud {
  position: fixed;
  inset: 0;
  pointer-events: none;
  color: #00f0ff;
  font-family: 'Courier New', ui-monospace, monospace;
  text-shadow: 0 0 8px currentColor;
}

.stats {
  position: absolute;
  top: 1.2rem;
  left: 1.2rem;
  right: 1.2rem;
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 1.05rem;
  letter-spacing: 0.22em;
}

.stat {
  display: flex;
  gap: 0.7rem;
  align-items: baseline;
}

.stat .label {
  color: #ff2bd6;
  text-shadow: 0 0 6px currentColor;
}

.stat .value {
  color: #00f0ff;
  font-size: 1.2rem;
}

.overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1.1rem;
  background: radial-gradient(
    ellipse at center,
    rgba(0, 0, 0, 0.25) 0%,
    rgba(0, 0, 0, 0.75) 80%
  );
}

.title {
  font-size: clamp(2.5rem, 8vw, 5.5rem);
  letter-spacing: 0.3em;
  margin: 0;
  color: #ff2bd6;
  text-shadow:
    0 0 12px currentColor,
    0 0 28px currentColor;
}

.title.gameover {
  color: #ff3860;
}

.subtitle {
  color: #00f0ff;
  letter-spacing: 0.35em;
  font-size: 0.95rem;
  opacity: 0.85;
}

.prompt {
  margin-top: 1.5rem;
  color: #fff;
  letter-spacing: 0.18em;
  opacity: 0.9;
  animation: pulse 1.4s ease-in-out infinite;
}

.controls {
  margin-top: 0.5rem;
  color: #00f0ff;
  opacity: 0.7;
  letter-spacing: 0.12em;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  align-items: center;
  font-size: 0.95rem;
}

.score-line {
  font-size: 1.05rem;
  letter-spacing: 0.25em;
  display: flex;
  gap: 1.2rem;
  align-items: baseline;
}

.score-line .value {
  color: #00f0ff;
  font-size: 1.5rem;
}

kbd {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.22);
  padding: 0.1em 0.5em;
  border-radius: 4px;
  font-family: inherit;
  font-size: 0.95em;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 0.95;
  }
  50% {
    opacity: 0.35;
  }
}
</style>
