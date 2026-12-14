<script setup lang="ts">
import { ArrowUp, Camera, ChevronLeft, ChevronRight, Eye, EyeOff, Pause, RotateCcw, Video } from 'lucide-vue-next'
import { game } from '../controller.ts'
import { course, duration, length, roads, stats as s, t, ui } from '../state.ts'
import { modes, cameras } from '../game/config.ts'
import { challenges, events } from '../game/run.ts'
const controls = [
  ['KeyQ','翘头','Wheelie'], ['KeyE','特技','Trick'], ['KeyF','俯身','Tuck'], ['KeyB','翼刹','Air brake'],
  ['KeyG','滑翔','Glide'], ['Space','跳跃','Jump'], ['KeyS','制动','Brake'], ['ShiftLeft','冲刺','Sprint'], ['KeyW','骑行','Ride'],
]
</script>
<template>
  <div v-if="ui.hud || ui.touch" class="tools glass">
    <template v-if="ui.hud">
      <button class="icon" :aria-label="t('复位','Reset')" @click="game.action('reset')"><RotateCcw /></button>
      <button class="icon" :aria-label="t('摄影','Photo')" @click="game.action('photo')"><Camera /></button>
      <button class="icon" :aria-label="t('切换视角','Camera')" :title="cameras[ui.camera][ui.prefs.language]" @click="game.action('camera')"><Video /></button>
    </template>
    <button class="icon" :aria-label="t('切换界面','Toggle HUD')" @click="game.action('hud')"><EyeOff v-if="ui.hud" /><Eye v-else /></button>
    <button class="icon" :aria-label="t('暂停','Pause')" @click="game.back"><Pause /></button>
  </div>
  <div v-if="ui.countdown>0" class="count">{{ Math.ceil(ui.countdown) }}</div>
  <template v-if="s && ui.hud">
    <div class="objective glass">
      <strong>{{ modes[ui.setup.mode][ui.prefs.language] }}</strong>
      <span class="time">{{ duration(s.seconds) }}</span>
      <b v-if="ui.setup.mode===1">#{{ s.rank }}/{{ ui.setup.rivals+1 }} · {{ t('圈','Lap') }} {{ s.lap }}/{{ s.laps }}</b>
      <b v-if="ui.setup.mode===2">{{ t('极速','Top') }} {{ Math.round(s.topSpeed*3.6) }} km/h</b>
      <b v-if="ui.setup.mode===3">{{ s.count }}/{{ course!.stops.length }} · {{ s.cargo.toFixed(1) }} kg</b>
      <b v-if="ui.setup.mode===4">{{ s.score }} pts × {{ s.combo }}</b>
      <b v-if="ui.setup.mode===5">{{ s.objective }}/3 · {{ s.objective===3 ? t('前往终点','Finish') : challenges[s.challenge][ui.prefs.language] }}</b>
      <small v-if="s.event>=0">{{ events[s.event][ui.prefs.language] }}</small>
    </div>
    <div v-if="s.target" class="guide glass">
      <ArrowUp :style="{ transform:'rotate('+s.heading+'rad)' }" />
      {{ length(s.toStop) }}
    </div>
    <div class="speed">
      <div class="clock">{{ duration(s.hour * 60) }} · {{ Math.round(s.y) }} m</div>
      <div class="read">
        <em>{{ Math.round(s.speed*3.6) }}</em>
        <span><span data-testid="distance">{{ length(s.distance) }}</span><br>km/h</span>
      </div>
      <div class="battery" :aria-label="t('体力','Stamina')"><i :style="{width:s.stamina*100+'%'}"></i></div>
      <div class="effort">{{ t('体力','Stamina') }} {{ Math.round(s.stamina*100) }}%<span>{{ Math.round(s.grade*100) }}%</span></div>
    </div>
    <svg class="radar glass" viewBox="-78 -78 156 156" :aria-label="t('导航','Navigation')">
      <g :transform="'rotate('+s.yaw*180/Math.PI+') translate('+(-s.x)+' '+(-s.z)+')'">
        <path :d="roads" stroke="#fff9" stroke-width="4" fill="none" />
        <path v-if="s.target" :d="s.nearby" stroke="var(--acid)" stroke-width="4.5" fill="none" />
        <circle v-for="(bot,i) in s.rivals" :key="i" :cx="bot.x" :cy="bot.z" r="3" fill="#ff7740" />
        <circle v-if="s.target" :cx="s.target.x" :cy="s.target.z" r="5" fill="var(--acid)" />
      </g>
      <path d="M0 -9 7 8 0 5-7 8Z" stroke="#082232" fill="white" stroke-width="1.5" />
    </svg>
    <strong v-if="s.crashed||s.draft>.15||s.gliding||s.wheelie>.4" class="effect">
      {{ s.crashed?t('摔车','Crash'):s.gliding?t('滑翔','Gliding'):s.wheelie>.4?t('翘头','Wheelie'):t('尾流','Drafting') }}
    </strong>
  </template>
  <div v-if="ui.touch" class="pads">
    <div class="steer">
      <button class="glass" :aria-label="t('左转','Left')" @pointerdown="game.touch($event,'KeyA')"><ChevronLeft /></button>
      <button class="glass" :aria-label="t('右转','Right')" @pointerdown="game.touch($event,'KeyD')"><ChevronRight /></button>
    </div>
    <div class="pedals">
      <button v-for="c in controls" :key="c[0]" class="glass" @pointerdown="game.touch($event,c[0])">{{ t(c[1],c[2]) }}</button>
    </div>
  </div>
</template>
<style scoped>
.count { position:absolute; left:50%; top:31%; transform:translateX(-50%); font:italic 800 clamp(66px,15vh,185px)/1 "Barlow Condensed",sans-serif; color:var(--acid); text-shadow:0 6px 32px #071625a3 }
.tools,.objective,.radar,.speed,.effect,.guide,.pedals,.steer { position:absolute; pointer-events:none; text-shadow:0 2px 6px #001521ae }
.tools,.objective,.guide { top:var(--top) }
.tools,.steer,.pedals { display:flex; pointer-events:auto }
.tools { right:var(--edge); border-radius:26px }
.tools .icon { width:42px; height:42px }
.tools svg { width:19px }
.clock { font:700 17px "Barlow Condensed",sans-serif; letter-spacing:.04em }
.objective { border-radius:17px; padding:6px 15px; left:var(--edge); display:grid; grid-template-columns:auto auto; gap:4px 12px; align-items:center; font-size:17px }
.objective b,.objective small { grid-column:1 / -1; color:var(--acid) }
.time { font:700 26px 'Barlow Condensed',sans-serif; font-variant-numeric:tabular-nums }
.guide { left:50%; transform:translateX(-50%); display:flex; gap:9px; align-items:center; padding:10px 20px; border-radius:28px; font-weight:750 }
.guide svg { color:var(--acid) }
.radar,.speed { bottom:var(--bottom) }
.radar { left:var(--edge); border-radius:50%; width:clamp(110px,17vh,180px); overflow:hidden; background:#0b2739a6 }
.speed { right:var(--edge); width:clamp(165px,21vh,224px) }
.read,.effort { display:flex; justify-content:space-between; align-items:end }
.read { gap:8px; line-height:1.55; font-size:14px; font-weight:700; text-align:right }
.read em { font:italic 800 clamp(66px,10vh,106px)/.93 'Barlow Condensed',sans-serif }
.battery { margin:9px 0 5px; background:#0e243e7f; height:7px; transform:skewX(-20deg) }
.battery i { display:block; height:100%; background:var(--acid) }
.effort { font-size:12px; font-weight:700 }
.effect { left:50%; top:22%; transform:translateX(-50%); font-size:23px; color:var(--acid) }
.steer,.pedals { align-items:end; gap:6px; touch-action:none; bottom:var(--bottom) }
.steer { left:var(--edge) }
.pedals { right:var(--edge); display:grid; grid-template-columns:repeat(3,1fr) }
.pads button { font-size:12px; padding:0; border-radius:40px; min-height:40px; width:clamp(46px,8vw,68px); touch-action:none }
.steer button { height:60px; width:60px }
.pedals button:last-child,.pads button:active { background:var(--acid); color:var(--ink) }
.pedals button:last-child:active { background:white }
@media (any-pointer:coarse),(max-width:740px) {
  .tools .icon { width:33px; height:35px; min-height:35px }
  .tools svg { width:16px }
  .objective { font-size:13px; padding:5px 9px; gap:1px 5px; max-width:42vw }
  .clock { font-size:14px }
  .time { font-size:21px }
  .guide { top:calc(var(--top) + 52px); font-size:13px; padding:6px 12px }
  .speed { width:110px; bottom:calc(var(--bottom) + 146px) }
  .read { font-size:10px }
  .read em { font-size:44px }
  .radar { bottom:calc(var(--bottom) + 84px); width:92px }
}
@media (max-height:520px) {
  .speed { right:var(--edge); bottom:calc(var(--bottom) + 121px) }
  .radar { width:80px }
  .guide { top:var(--top) }
  .pads button { min-height:36px }
}
</style>
