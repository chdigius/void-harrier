<script setup>
import GameCanvas from './components/GameCanvas.vue';
import Hud from './components/Hud.vue';
import { gameState } from './game/GameState.js';
</script>

<template>
  <div class="app">
    <GameCanvas />
    <Hud :state="gameState" />
  </div>
</template>

<style scoped>
.app {
  position: fixed;
  inset: 0;
  overflow: hidden;
}
</style>
