<script setup lang="ts">
import { Share2, RotateCcw } from 'lucide-vue-next'
import { game } from '../controller.ts'
import { ui, t, length, duration } from '../state.ts'
import { maps, modes, standard } from '../game/config.ts'

const gear = [
  ['bike', '车型', 'Bike', ['公路','山地','BMX','复古','胖胎'], ['Road','Mountain','BMX','Vintage','Fat bike']],
  ['helmet','头盔','Helmet',['无','珊瑚红','云白','深海蓝'],['None','Coral','White','Navy']],
  ['glasses','眼镜','Glasses',['无','墨镜','琥珀','冰蓝'],['None','Dark','Amber','Ice blue']],
  ['jersey','骑行服','Jersey',['无','海军蓝','柿橙','松绿'],['None','Navy','Orange','Pine']],
  ['pack','背包','Pack',['无','棕皮','碳黑','明黄'],['None','Leather','Black','Yellow']],
  ['tires','轮胎','Tyres',['原配','竞速','越野','雪钉'],['Stock','Race','Trail','Studded']],
  ['light','车灯','Lights',['无','暖光','冷光','琥珀'],['None','Warm','Cool','Amber']],
] as const
const toggles = [
  ['shake','镜头震动','Camera shake'], ['haptics','触觉反馈','Haptics'], ['dynamicFov','动态视野','Dynamic FOV'],
  ['motionBlur','动态模糊','Motion blur'],
] as const
const palette = ['#e23916','#f5a21a','#bded43','#138e75','#2974bd','#292831','#ede9df']
const binds = [
  ['WASD / ↑←↓→','骑行、制动与转向','Pedal, brake and steer'],['Shift','冲刺','Sprint'],
  ['Space / G','跳跃 / 滑翔','Jump / Glide'],['Q / E','翘头 / 空中特技','Wheelie / Air trick'],
  ['B / F','翼刹 / 俯身','Wing brake / Tuck'],['C / P','视角 / 摄影','View / Photo'],
  ['H / R / Esc','界面 / 复位 / 暂停','HUD / Reset / Pause'],
]
function reset() {
  ui.prefs.outfit = { ...standard }
  game.outfit()
}
</script>
<template>
  <div v-if="ui.page==='gear'" class="scroll">
    <div class="swatches">
      <button v-for="color in palette" :key="color" :style="{backgroundColor:color}" :aria-label="color"
        :aria-pressed="ui.prefs.outfit.color===color" @click="ui.prefs.outfit.color=color;game.outfit()"></button>
      <input v-model="ui.prefs.outfit.color" :aria-label="t('自选车色','Custom colour')" type="color" @change="game.outfit">
    </div>
    <label v-for="(row) of gear" :key="row[0]" class="row">
      {{ t(row[1],row[2]) }}
      <select v-model="ui.prefs.outfit[row[0]]" @change="game.outfit">
        <option v-for="(v,i) in ui.prefs.language?row[4]:row[3]" :key="i" :value="i">{{ v }}</option>
      </select>
    </label>
    <p class="note">{{ t('拖动查看装备，双指或滚轮缩放','Drag to orbit, pinch or scroll to zoom') }}</p>
    <button class="small" @click="reset"><RotateCcw />{{ t('恢复原装','Restore defaults') }}</button>
  </div>
  <div v-if="ui.page==='settings'" class="scroll">
    <label class="row">{{ t('语言','Language') }}
      <select v-model="ui.prefs.language"><option :value="0">简体中文</option><option :value="1">English</option></select>
    </label>
    <label class="row">{{ t('画质','Graphics') }}
      <select v-model="ui.prefs.quality" @change="game.refresh">
        <option v-for="(q,i) in ui.prefs.language?['Low','Medium','High','Ultra']:['流畅','均衡','精致','极致']" :key="q" :value="i">{{ q }}</option>
      </select>
    </label>
    <label class="row">{{ t('音量','Volume') }} {{ ui.prefs.volume }}%
      <input v-model.number="ui.prefs.volume" type="range" min="0" max="100">
    </label>
    <label v-for="v of toggles" :key="v[0]" class="row">{{ t(v[1],v[2]) }}
      <input v-model="ui.prefs[v[0]]" type="checkbox">
    </label>
    <details>
      <summary>{{ t('操作指南','Controls') }}</summary>
      <div v-for="r of binds" :key="r[0]" class="row"><kbd>{{ r[0] }}</kbd>{{ t(r[1],r[2]) }}</div>
      <p class="note">{{ t('鼠标左键骑行，右键制动，拖动环视，滚轮缩放','Left click to pedal, right to brake, drag to orbit and scroll to zoom') }}</p>
      <p class="note">{{ t('手柄左摇杆转向，右摇杆环视，RT / LT 骑行与制动，A / B 跳跃与冲刺，X / Y 特技与翘头，LB / RB 滑翔与翼刹，方向键↑俯身、↓复位、←摄影、→视角，Start 暂停','Left stick steer, right look, RT / LT pedal and brake, A / B jump and sprint, X / Y trick and wheelie, LB / RB glide and air brake, D-pad ↑ tuck, ↓ reset, ← photo, → camera, Start pause') }}</p>
    </details>
  </div>
  <div v-if="ui.page==='records'" class="scroll">
    <p v-if="!ui.results.length">{{ t('完成首次骑行后，记录会保存在这里','Your rides will appear here') }}</p>
    <article v-for="r of ui.results" :key="r.date">
      <div class="row">
        <strong>{{ maps[r.setup.map][ui.prefs.language] }} · {{ modes[r.setup.mode][ui.prefs.language] }}</strong>
        <button class="icon" :aria-label="t('分享路线','Share ride')" @click="game.share(r.setup)"><Share2 /></button>
      </div>
      <div class="row">
        <span>{{ length(r.distance) }} · {{ duration(r.time) }} · {{ (r.topSpeed*3.6).toFixed(1) }} km/h</span>
        <b v-if="r.setup.mode===4">{{ r.score }} pts</b><b v-if="r.setup.mode===1">#{{ r.rank }}</b>
      </div>
      <time>{{ new Date(r.date).toLocaleString(ui.prefs.language?'en':'zh') }}</time>
    </article>
  </div>
</template>
<style scoped>
.swatches { display: flex; align-items: center; gap: 8px; padding: 8px 4px 16px }
.swatches > * { width: 28px; height: 28px; min-height: 0; border-radius: 50%; padding: 0 }
.swatches [aria-pressed=true] { outline: 2px solid white; outline-offset: 3px }
details { margin: 12px 0; font-size: 14px }
summary { line-height: 44px; cursor: pointer; color: var(--acid) }
article { border-bottom: 1px solid #ffffff3d; padding: 10px 0 18px }
article .row { min-height: 32px }
time { color: #b7c8ce; font-size: 13px }
</style>
