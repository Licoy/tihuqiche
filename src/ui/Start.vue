<script setup lang="ts">
import { ArrowRight, Cloud, CloudFog, CloudRain, CloudSnow, Compass, History, MapPin, Moon, Settings2, Shirt, Sun } from 'lucide-vue-next'
import { game } from '../controller.ts'
import { maps, modes, skies } from '../game/config.ts'
import { t, ui, clock } from '../state.ts'

const nav = [
  { title: ['探索世界','Explore world'], icon: Compass, page:'explore' },
  { title: ['我的装备','My gear'], icon: Shirt, page:'gear' },
  { title: ['骑行记录','Ride history'], icon: History, page:'records' },
] as const
const weather = () => ({
  clear: ui.setup.hour < 6 || ui.setup.hour >= 19 ? Moon : Sun,
  fog: CloudFog, cloudy: Cloud, rain: CloudRain, snow: CloudSnow,
})[ui.setup.weather]
</script>
<template>
  <div class="vignette"></div>
  <header class="topbar">
    <button class="place glass" @click="game.open('explore')">
      <MapPin />{{ maps[ui.setup.map][ui.prefs.language] }}
      <i></i><component :is="weather()" :aria-label="skies[ui.setup.weather][ui.prefs.language]" />{{ clock() }}
    </button>
    <button class="glass language" :aria-label="t('English','中文')" @click="ui.prefs.language = ui.prefs.language ? 0 : 1">{{ t('EN', '中') }}</button>
    <button class="glass icon" :aria-label="t('设置', 'Settings')" :title="t('设置', 'Settings')" @click="game.open('settings')"><Settings2 /></button>
  </header>
  <section class="launch">
    <h1 class="brand">
      <svg viewBox="0 0 310 153" role="img" aria-label="Pelican Ride" fill="currentColor">
        <g transform="translate(34 3) skewX(-13)" fill-rule="evenodd">
          <path d="M0 0h26q14 0 14 13v13q0 12-14 12H15v16H0ZM15 11v16h6q4 0 4-5v-6q0-5-4-5Z"/>
          <path d="M44 0h35v11H59v10h16v11H59v11h20v11H44ZM83 0h15v42h18v12H83ZM120 0h15v54h-15Z"/>
          <path d="M180 20h-15v-5q0-5-5-5t-5 5v24q0 5 5 5t5-5v-6h15v6q0 16-20 16t-20-16V15q0-16 20-16t20 16Z"/>
          <path d="M180 54 192 0h22l10 54h-15l-1.6-10h-10L196 54Zm19-21h7L203 11h-1Z"/>
          <path d="M227 0h16l12 28V0h13v54h-15l-13-29v29h-13Z"/>
        </g>
        <g transform="translate(20 64) skewX(-13)" fill="var(--acid)" fill-rule="evenodd">
          <path d="M0 0h38q21 0 21 18v12q0 13-11 16l15 38H38L27 51h-4v33H0ZM23 17v19h7q7 0 7-6v-8q0-5-7-5Z"/>
          <path d="M66 0h23v84H66ZM97 0h34q27 0 27 24v36q0 24-27 24H97Zm23 17v50h7q8 0 8-8V25q0-8-8-8Z"/>
          <path d="M165 0h54v17h-31v15h25v17h-25v18h31v17h-54Z"/>
          <path d="M226 0h42l-4 12h-38Zm0 18h34l-4 12h-30Zm0 18h26l-4 12h-22Z"/>
        </g>
      </svg>
      <span>鹈鹕骑车</span>
    </h1>
    <nav>
      <span v-if="ui.setup.mode" class="selected-mode">{{ modes[ui.setup.mode][ui.prefs.language] }}</span>
      <button class="primary ride" @click="game.start">
        <svg viewBox="4 14 56 39" width="36" fill="currentColor" aria-hidden="true">
          <path fill-rule="evenodd" d="M5 36 23 19Q28 14 35 15h13l-9 5q6 0 8 6l12 9H37Q20 35 14 50H3l12-14ZM27 29q3-8 13-6l-7 6Z"/>
          <path d="M18 51q8-15 35-12-10 9-22 8l-3 4Z"/>
        </svg>
        {{ t('开始骑行', 'Start ride') }}<ArrowRight class="go" />
      </button>
      <button v-for="item in nav" :key="item.page" class="nav" @click="game.open(item.page)">
        <component :is="item.icon" />{{ item.title[ui.prefs.language] }}
      </button>
    </nav>
  </section>
</template>
<style scoped>
.vignette {
  position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(90deg, #041726b0, #04172652 30%, transparent 58%),
              radial-gradient(ellipse at 68% 46%, transparent 50%, #03152844 100%);
}
.topbar { position: absolute; right: var(--edge); top: var(--top); display: flex; gap: 10px; align-items: center }
.topbar button { border-radius: 40px; height: 45px }
.place { gap: 8px; padding: 0 19px; font-size: 14px; font-variant-numeric: tabular-nums }
.place i { width: 1px; height: 15px; background: #ffffff4d; margin: 0 4px }
.place svg { width: 17px }
.language { width: 45px; font-size: 15px; font-weight: 800 }
.launch {
  position: absolute; top: 50%; left: 7vw; transform: translateY(-50%);
  display: grid; gap: clamp(24px, 7vh, 85px); width: min(32vw, 55vh, 540px);
}
.brand { margin: 0; filter: drop-shadow(0 5px 15px #00182538); transform: rotate(-4deg); transform-origin: left bottom }
.brand svg { display: block; width: 100% }
.brand span {
  display: flex; align-items: center; gap: .55em; font-weight: 950; font-size: clamp(21px, 2.2vw, 42px);
  letter-spacing: .34em; line-height: 1; margin: 8px 0 0 .1em; transform: skewX(-12deg);
}
.brand span::after { content: ''; width: 1.8em; height: .17em; background: currentColor; margin-left: -.3em }
.selected-mode { position:absolute; bottom:100%; margin-bottom:9px; font-size:14px; letter-spacing:.1em; font-weight:700; text-shadow:0 2px 6px #041422 }
nav { position:relative; display: grid; gap: 2px; width: min(100%, 34vh, 340px) }
.ride {
  justify-content: flex-start; font-size: clamp(18px, 1.45vw, 26px); height: clamp(58px, 8vh, 83px);
  padding: 0 8% 0 6%; margin-bottom: clamp(8px, 1.7vh, 22px); gap: 12px; letter-spacing: .04em;
  clip-path: polygon(4% 0,100% 0,96% 100%,0 100%); border-radius: 0;
}
.go { margin-left: auto; width: 26px; stroke-width: 2.4 }
.nav {
  justify-content: flex-start; padding-left: 9%; gap: 16px; height: clamp(45px, 6.7vh, 74px);
  font-size: clamp(17px, 1.32vw, 24px); text-shadow: 0 2px 6px #00122499; letter-spacing: .06em;
}
.nav svg { width: 1.28em; height: 1.28em; filter: drop-shadow(0 2px 3px #00122477) }
.nav:hover, .nav:focus-visible { color: var(--acid); transform: translateX(7px) }
@media (max-aspect-ratio: 1/1) {
  .launch { inset: calc(var(--top) + 60px) 6vw var(--bottom); transform: none; width: auto; align-content: space-between }
  .brand { width: min(47vw, 22vh) }
  .brand span { font-size: clamp(14px, 3.5vw, 24px); margin-top: 4px }
  .topbar { left: var(--edge); gap: 7px }
  .topbar button { height: 40px; min-height: 40px }
  .topbar .icon, .language { width: 40px }
  .place { padding: 0 11px; font-size: 13px; margin-right: auto; gap: 6px }
  nav { width: 100%; grid-template-columns: repeat(3, 1fr); gap: 1.4vh }
  .ride { grid-column: 1 / -1; height: clamp(50px, 7vh, 66px); justify-content: center; padding: 0 8% }
  .go { position: absolute; right: 12% }
  .nav { flex-direction: column; justify-content: center; padding: 0; gap: 7px; height: 56px; font-size: 14px }
  .nav svg { width: 22px; height: 22px }
  .vignette { background: linear-gradient(#00192979,transparent 33% 55%,#001826b8 85%), linear-gradient(120deg,#07263b66,transparent 50%) }
}
@media (min-aspect-ratio: 1/1) and (max-height: 580px) {
  .launch { width: 50vh; gap: 3.5vh }
  .selected-mode { position:absolute; top:12px; bottom:auto; left:105%; white-space:nowrap; font-size:12px }
  .brand span { font-size: 4vh }
  nav { width: max(42vh, 175px) }
  .ride { font-size: 16px; height: 12vh; min-height: 37px; gap: 6px; margin-bottom: 3px }
  .ride svg { width: 23px }
  .nav { height: 10.7vh; min-height: 32px; font-size: 14px; gap: 10px }
  .topbar button { height: 38px; min-height: 38px; font-size: 13px }
  .topbar .icon, .language { width: 38px }
}
</style>
