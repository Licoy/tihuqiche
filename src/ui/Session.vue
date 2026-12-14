<script setup lang="ts">
import { computed } from 'vue'
import { Camera, Download, Play, RotateCcw, Share2, X } from 'lucide-vue-next'
import { game } from '../controller.ts'
import { ui, t, duration, length } from '../state.ts'
const result = computed(() => ui.results[0])
const sliders = [
  ['fov','视角','FOV',20,90,1,'°'], ['focus','焦距','Focus',1,30,.1,'m'],
  ['aperture','景深虚化','Blur',0,18,1,''], ['distance','机位距离','Distance',1,24,.1,'m'],
  ['side','横移','Pan',-15,15,.1,'m'], ['height','升降','Lift',-10,15,.1,'m'],
] as const
</script>
<template>
  <template v-if="ui.page==='photo'">
    <button class="icon exit glass" :aria-label="t('关闭摄影','Close photo')" @click="game.back"><X /></button>
    <section class="lens glass">
      <div>
        <label v-for="r of sliders" :key="r[0]">
          {{ t(r[1],r[2]) }} {{ Number(ui.photo[r[0]].toFixed(1)) }}{{ r[6] }}
          <input v-model.number="ui.photo[r[0]]" type="range" :min="r[3]" :max="r[4]" :step="r[5]">
        </label>
      </div>
      <button class="primary" @click="game.capture"><Download />{{ t('保存照片','Save photo') }}</button>
    </section>
  </template>
  <section v-else-if="ui.page==='pause'" class="drawer centered">
    <h1>{{ t('骑行暂停','Paused') }}</h1>
    <button class="primary" @click="game.back"><Play />{{ t('继续骑行','Resume') }}</button>
    <button @click="game.open('photo')"><Camera />{{ t('摄影模式','Photo mode') }}</button>
    <button @click="game.start"><RotateCcw />{{ t('重新开始','Restart') }}</button>
    <button @click="game.finish">{{ t('结束骑行','End ride') }}</button>
  </section>
  <section v-else class="drawer centered">
    <h1>{{ result.outcome==='timeout'?t('时间到','Time’s up'):result.outcome==='complete'?t('挑战完成','Complete'):t('骑行结束','Ride summary') }}</h1>
    <div class="row">{{ t('骑行距离','Distance') }}<b>{{ length(result.distance) }}</b></div>
    <div class="row">{{ t('耗时','Time') }}<b>{{ duration(result.time) }}</b></div>
    <div class="row">{{ t('极速','Top speed') }}<b>{{ (result.topSpeed*3.6).toFixed(1) }} km/h</b></div>
    <div v-if="ui.setup.mode===1" class="row">{{ t('排名','Position') }}<b>#{{ result.rank }} / {{ ui.setup.rivals+1 }}</b></div>
    <div v-if="ui.setup.mode===3" class="row">{{ t('已派送','Delivered') }}<b>{{ result.delivered }}</b></div>
    <div v-if="ui.setup.mode===4" class="row">{{ t('特技得分','Trick score') }}<b>{{ result.score }}</b></div>
    <button class="primary" @click="game.start">{{ t('再骑一次','Ride again') }}</button>
    <button @click="game.share()"><Share2 />{{ t('分享路线','Share ride') }}</button>
    <button @click="game.back">{{ t('返回首页','Main menu') }}</button>
  </section>
</template>
<style scoped>
.drawer { text-align:center; gap:5px; overflow:auto }
.drawer button { flex-shrink:0; min-height:46px }
.drawer h1 { margin-bottom:16px }
.exit { position:absolute; top:var(--top); right:var(--edge) }
.lens { position:absolute; left:50%; bottom:var(--bottom); transform:translateX(-50%); display:flex; align-items:center; gap:24px; padding:20px; border-radius:20px; width:min(820px,92vw) }
.lens>div { display:grid; flex:1; grid-template-columns:repeat(3,1fr); gap:15px }
.lens label { font-size:13px; min-width:0 }
.lens input { width:100%; display:block }
@media(max-width:850px) {
  .lens>div { gap:8px 18px }
  .lens { gap:12px; padding:12px }
}
@media(max-aspect-ratio:1/1) {
  .lens { display:grid }
  .lens>div { grid-template-columns:1fr 1fr }
}
</style>
