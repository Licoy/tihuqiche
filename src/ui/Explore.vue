<script setup lang="ts">
import { computed } from 'vue'
import { Dices, Eraser, Minus, Plus, RotateCcw, RotateCw, Share2, Shuffle } from 'lucide-vue-next'
import { game } from '../controller.ts'
import { maps, modes, randomize, skies, type Setup } from '../game/config.ts'
import { course, graph, invalid, length, t, ui } from '../state.ts'

const setup = computed(() => ui.setup)
const shuffle = (k: Parameters<typeof randomize>[1]) => game.change(randomize(setup.value, k))
const fields = ['map','mode','weather','hour','seed'] as const
const labels = {
  map:['地点','Place'], mode:['玩法','Mode'], weather:['天气','Weather'], hour:['时间','Hour'], seed:['种子','Seed'],
  rivals:['对手','Rivals'], laps:['圈数','Laps'], cargo:['重量 kg','Cargo kg'], stops:['派送点','Stops'],
}
const extra = computed(() => setup.value.mode === 1 ? ['rivals','laps'] as const : setup.value.mode === 3 ? ['stops','cargo'] as const : [])
const maximum = { rivals:7, laps:5, cargo:12, stops:6 }
const markers = { start:['起点','Start'], via:['途经','Via'], finish:['终点','Finish'] }
const loop = computed(() => {
  const stops = graph.value?.stops
  if (!stops || stops.length < 2) return false
  const first = stops[0].node, last = stops[stops.length - 1].node
  return first.x === last.x && first.z === last.z
})
function select(key: keyof Setup, event: Event) {
  const value = (event.target as HTMLSelectElement).value
  if (key === 'map') game.change({ map:+value, start:undefined, finish:undefined, via:[] })
  else if (key === 'seed') {
    const n = Math.min(999999, Math.max(0, Math.round(Number(value))))
    ;(event.target as HTMLInputElement).value = String(n)
    game.change({ seed:n })
  } else game.change({ [key]: key === 'weather' ? value : Number(value) })
}
function clear() {
  game.change({ start:undefined, finish:undefined, route:0, via:[] })
  ui.point = 'start'
}
</script>
<template>
  <div class="scroll">
    <div v-for="k of fields" :key="k" class="row">
      <label :for="k">{{ labels[k][ui.prefs.language] }}</label>
      <select v-if="k==='map'||k==='mode'" :id="k" :value="setup[k]" @change="select(k, $event)">
        <option v-for="(label,i) in k==='map' ? maps : modes" :key="i" :value="i">{{ label[ui.prefs.language] }}</option>
      </select>
      <select v-else-if="k==='weather'" :id="k" :value="setup.weather" @change="select(k, $event)">
        <option v-for="(label,id) in skies" :key="id" :value="id">{{ label[ui.prefs.language] }}</option>
      </select>
      <select v-else-if="k==='hour'" :id="k" :value="setup.hour" @change="select(k, $event)">
        <option v-for="n in 24" :key="n" :value="n-1">{{ String(n-1).padStart(2,'0') }}:00</option>
      </select>
      <input v-else :id="k" type="number" :value="setup.seed" min="0" max="999999" @change="select(k, $event)">
      <button class="icon" :aria-label="t('随机','Random ') + labels[k][ui.prefs.language]" @click="shuffle(k)"><Dices /></button>
    </div>
    <div v-for="k of extra" :key="k" class="row">
      <label :for="k">{{ labels[k][ui.prefs.language] }}</label>
      <select :id="k" :value="setup[k]" @change="select(k,$event)">
        <option v-for="n in maximum[k] - +(k==='stops')" :key="n" :value="n + +(k==='stops')">{{ n + +(k==='stops') }}</option>
      </select>
    </div>
    <div class="row plan">
      <strong>{{ t('骑行路线','Route') }}</strong>
      <button class="small" @click="shuffle('route')"><Dices />{{ t('随机路线','Random route') }}</button>
      <button class="icon" :aria-label="t('清空路线','Clear route')" @click="clear"><Eraser /></button>
    </div>
    <div class="segments">
      <button v-for="(label,k) in markers" :key="k" :aria-pressed="ui.point===k" @click="ui.point=k">
        {{ label[ui.prefs.language] }}{{ k==='via' && setup.via.length ? ' '+setup.via.length : '' }}
      </button>
    </div>
    <p class="note">{{ t('点选道路放置标记，拖动旋转，滚轮或双指缩放','Tap roads to place markers, drag to rotate, pinch or scroll to zoom') }}</p>
    <strong v-if="invalid()" role="alert">{{ t('请将起终点间距设为至少 20 米','Choose a route of at least 20 metres') }}</strong>
    <div v-else-if="course?.length" class="summary">
      {{ length(course.length * (setup.mode===1?setup.laps:1)) }}
      <span>{{ course.drop>=0?t('净降','Drop'):t('净升','Rise') }} {{ Math.round(Math.abs(course.drop)) }} m</span>
      <span v-if="setup.mode===3">{{ course.stops.length }} {{ t('站','stops') }}</span>
    </div>
  </div>
  <footer>
    <button class="small" :aria-label="t('全部随机','Randomize all')" :title="t('全部随机','Randomize all')" @click="shuffle('all')"><Shuffle />{{ t('全随机','Shuffle') }}</button>
    <button class="icon" :aria-label="t('分享路线','Share ride')" @click="game.share()"><Share2 /></button>
    <button class="primary" :disabled="invalid()" @click="game.start">{{ t('开始骑行','Start ride') }}</button>
  </footer>
  <Teleport to="body">
    <svg v-if="graph" class="chart" aria-hidden="true">
      <path :d="graph.roads" stroke="#04182495" stroke-width="5" fill="none" />
      <path :d="graph.roads" stroke="#ffffffe5" stroke-width="2.25" fill="none" />
      <g fill="none" stroke-linejoin="round">
        <path :d="graph.course" stroke="#061d2d" stroke-width="8" />
        <path :d="graph.course" stroke="var(--acid)" stroke-width="4.5" />
      </g>
      <g v-for="(s,i) in (loop ? graph.stops.slice(0,-1) : graph.stops)" :key="i" :transform="'translate('+s.x+' '+s.z+')'">
        <g v-if="loop && !i" transform="translate(7 -27)">
          <path d="M0 19V0H18V12H0" fill="#fff" stroke="#061d2d" stroke-width="3" stroke-linejoin="round" />
          <path d="M0 0h6v6H0zM12 0h6v6h-6zM6 6h6v6H6z" fill="#061d2d" />
        </g>
        <circle :r="i===0?13:10.5" :fill="i===0?'var(--acid)':'#fff'" stroke="#061d2d" stroke-width="3" />
        <text y="4.5" text-anchor="middle" fill="#061d2d" font-size="13" font-weight="850">{{ i || 'A' }}</text>
      </g>
    </svg>
    <div class="zoom glass">
      <button class="icon" :disabled="ui.busy" :aria-label="t('向左旋转','Rotate left')" @click="game.pan(85)"><RotateCcw /></button>
      <button class="icon" :disabled="ui.busy" :aria-label="t('向右旋转','Rotate right')" @click="game.pan(-85)"><RotateCw /></button>
      <button class="icon" :disabled="ui.busy" :aria-label="t('放大','Zoom in')" @click="game.zoom(-2)"><Plus /></button>
      <button class="icon" :disabled="ui.busy" :aria-label="t('缩小','Zoom out')" @click="game.zoom(2)"><Minus /></button>
    </div>
  </Teleport>
</template>
<style scoped>
.chart { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1 }
.zoom { position: fixed; top: var(--top); right: var(--edge); z-index: 2; display: flex; padding: 3px; border-radius: 25px }
.row label { min-width: 20% }
.plan { margin: 15px 0 7px }
.plan strong { margin-right: auto }
.summary { display: flex; gap: 20px; font-size: 15px; color: var(--acid) }
footer .primary { flex: 1 }
.small svg { width: 16px }
@media (max-aspect-ratio: 1/1) {
  .zoom { flex-direction: column; right: 12px }
}
</style>
