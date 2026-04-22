<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue';
import { Engine } from '../game/Engine.js';

const canvasRef = ref(null);
let engine = null;

onMounted(() => {
  engine = new Engine(canvasRef.value);
});

onBeforeUnmount(() => {
  if (engine) {
    engine.dispose();
    engine = null;
  }
});
</script>

<template>
  <canvas ref="canvasRef" class="game-canvas" />
</template>

<style scoped>
.game-canvas {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  display: block;
  cursor: crosshair;
}
</style>
