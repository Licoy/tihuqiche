<script setup>
import { computed, inject } from 'vue';
const { state, settings } = inject('app');
const active = computed(() => settings.speedLines && state.mode === 'playing'
  && state.players.some(player => player.status === 'running' && player.boosting));
const rays = Array.from({ length: 20 }, (_, index) => ({
  '--rise': `${(index - 9.5) * 4.4}vh`,
  '--angle': `${(9.5 - index) * 3.1}deg`,
  '--delay': `${-index * 0.058}s`,
  '--duration': `${0.38 + (index % 4) * 0.055}s`,
}));
</script>

<template>
  <div id="speed-wind" :hidden="!active" aria-hidden="true">
    <div class="wind-vignette"></div>
    <div v-for="side in ['left', 'right']" :key="side" class="wind-side" :class="`wind-${side}`">
      <i v-for="(style, index) in rays" :key="index" class="wind-ray" :class="{ 'wind-gold': index % 3 === 0 }" :style="style"></i>
    </div>
  </div>
</template>

<style>
#speed-wind {
  position: fixed; z-index: 1; inset: 0; overflow: hidden; pointer-events: none;
}
.wind-vignette {
  position: absolute; inset: 0;
  background: radial-gradient(ellipse at 50% 52%, transparent 52%, rgba(255, 198, 92, 0.14) 84%, rgba(255, 132, 64, 0.24) 100%);
  animation: wind-glow 0.55s ease-in-out infinite alternate;
}
.wind-side {
  position: absolute; inset: 0 auto 0 0; width: 50%; overflow: hidden;
  mask-image: linear-gradient(90deg, #000 0 46%, transparent 78% 100%);
}
.wind-right { left: 50%; transform: scaleX(-1); }
.wind-ray {
  position: absolute; left: 88%; top: 47%; width: clamp(110px, 19vw, 330px); height: 2.5px; border-radius: 999px;
  background: linear-gradient(90deg, transparent, rgba(255, 252, 236, 0.92), #ffffff);
  transform-origin: right center; rotate: var(--angle);
  animation: wind-pass var(--duration) var(--delay) linear infinite;
}
.wind-ray.wind-gold {
  height: 4px;
  background: linear-gradient(90deg, transparent, rgba(255, 210, 102, 0.85), #fff4c2);
}
#speed-wind[hidden] .wind-ray, #speed-wind[hidden] .wind-vignette { animation: none; }
@keyframes wind-pass {
  0% { opacity: 0; transform: translate3d(0, 0, 0) scaleX(0.22); }
  22% { opacity: 0.96; }
  80% { opacity: 0.82; }
  100% { opacity: 0; transform: translate3d(-54vw, var(--rise), 0) scaleX(1.9); }
}
@keyframes wind-glow {
  from { opacity: 0.65; }
  to { opacity: 1; }
}
@media (prefers-reduced-motion: reduce) { #speed-wind { display: none; } }
</style>
