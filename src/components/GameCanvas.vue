<script setup>
import { inject, onMounted, onUnmounted, ref } from 'vue';
import { createGame } from '../game.js';
import { waitForPageResources } from '../boot-tasks.js';
const app = inject('app'), canvas = ref(null), emit = defineEmits(['ready']);
const { copy } = app;
let engine;
function releaseEngine() {
  if (!engine) return;
  const current = engine;
  engine = null;
  current.dispose();
  if (window.__pelicanTest === current) delete window.__pelicanTest;
}
onMounted(async () => {
  window.addEventListener('pagehide', releaseEngine);
  try {
    // Nonblocking production CSS must apply before measuring the scene and preview.
    await waitForPageResources(window);
    engine = createGame(canvas.value, app);
    if (window.__PELICAN_TEST__ === true) window.__pelicanTest = engine;
    emit('ready', engine);
  } catch (error) {
    console.error('Game initialization failed', error);
    app.error.value = { title: 'errorTitle', description: 'errorHelp', detail: error.message };
  }
});
onUnmounted(() => { window.removeEventListener('pagehide', releaseEngine); releaseEngine(); });
</script>

<template><canvas id="scene" ref="canvas" :aria-label="copy.canvas" tabindex="-1"></canvas></template>
