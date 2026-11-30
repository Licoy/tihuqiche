<script setup>
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import {
  faFish, faHeart, faInfinity, faBolt, faShieldHalved, faMagnet, faStar,
  faWandMagicSparkles, faVideo, faBicycle,
} from '@fortawesome/free-solid-svg-icons';
import { computed, inject } from 'vue';
import { LEVELS } from '../levels.js';
import { BOOST_FISH_PER_SECOND } from '../rules.js';

const { state, copy, t, levelName, action, popups, cameraMode, cameraBanner, setCameraMode } = inject('app');
const active = computed(() => state.mode !== 'home');
const endless = computed(() => state.gameMode === 'endless');
const progress = computed(() => endless.value ? 0 : Math.min(100, state.distance / LEVELS[state.level].length * 100));
const itemIcons = { shield: faShieldHalved, magnet: faMagnet, double: faStar, clear: faWandMagicSparkles };
const cameraModes = ['chase', 'action', 'cockpit', 'cinematic', 'drone'];
const fuelPct = player => Math.min(100, Math.max(0, (player.fishBalance / BOOST_FISH_PER_SECOND - player.boostElapsed) / 5 * 100));
const speedKmh = player => Math.round(player.speed * 3.6);
// SVG arc gauge circumference (240° sweep on radius 44 => arcLength = 184.3)
const ARC_MAX = 184.3;
const speedArc = player => {
  const ratio = Math.min(1, Math.max(0, (speedKmh(player) - 35) / 105));
  return ARC_MAX * (1 - ratio);
};
</script>

<template>
  <div id="hud" :hidden="!active" :class="{ 'duo-hud': state.gameMode === 'duo' }">
    <!-- Top-Center Sleek Telemetry Progress Ribbon -->
    <div class="stage-panel">
      <div class="stage-top">
        <b id="level-name">{{ copy.modes[state.gameMode] }}<template v-if="!endless"> · {{ levelName(state.level) }}</template></b>
        <span id="stage-count"><span v-if="endless" :aria-label="copy.modes.endless" role="img"><FontAwesomeIcon :icon="faInfinity" aria-hidden="true" /></span><template v-else>{{ state.level + 1 }} / {{ LEVELS.length }}</template></span>
      </div>
      <div v-if="!endless" class="progress" role="progressbar" :aria-label="levelName(state.level)" :aria-valuenow="Math.floor(state.distance)" :aria-valuemax="LEVELS[state.level].length" aria-valuemin="0">
        <div id="progress" :style="{ width: `${progress}%` }"></div>
        <span class="progress-rider" :style="{ left: `${progress}%` }" aria-hidden="true"><FontAwesomeIcon :icon="faBicycle" /></span>
      </div>
      <div class="distance">
        <span id="distance">{{ Math.floor(state.distance) }} m</span>
        <span id="destination"><span v-if="endless" :aria-label="copy.modes.endless" role="img"><FontAwesomeIcon :icon="faInfinity" aria-hidden="true" /></span><template v-else>{{ LEVELS[state.level].length }} m</template></span>
      </div>
    </div>

    <!-- Floating Quick 3D Camera Switcher Strip (Desktop right edge during active ride) -->
    <div v-if="state.mode === 'playing'" class="hud-camera-dock" role="group" :aria-label="copy.cameraLabel">
      <span class="dock-cam-title"><FontAwesomeIcon :icon="faVideo" aria-hidden="true" /><span>3D</span></span>
      <button
        v-for="mode in cameraModes"
        :key="mode"
        class="cam-chip"
        :data-cam="mode"
        :aria-pressed="cameraMode === mode"
        @click="setCameraMode(mode); $event.currentTarget.blur()"
      >
        {{ copy.cameras[mode] }}
      </button>
    </div>

    <!-- Camera Switch Cinematic Banner -->
    <div v-if="cameraBanner" class="camera-banner" role="status" aria-live="polite">
      <FontAwesomeIcon :icon="faVideo" aria-hidden="true" />
      <span>{{ cameraBanner }}</span>
    </div>

    <!-- Bottom Racing Telemetry Tachometer & Boost Consoles -->
    <div class="player-counters">
      <section v-for="player in state.players" :key="player.id" class="counters" :class="{ 'is-boosting': player.boosting }" :data-player="player.id">
        <b v-if="state.gameMode === 'duo'" class="duo-player-badge">P{{ player.id + 1 }} · {{ copy.statuses[player.status] }}</b>

        <div class="cluster-top">
          <!-- Racing Radial Speedometer -->
          <div class="speedo" :class="{ boosting: player.boosting }">
            <svg viewBox="0 0 110 100" aria-hidden="true">
              <defs>
                <linearGradient :id="`spd-grad-${player.id}`" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stop-color="#3de5c6" />
                  <stop offset="55%" stop-color="#ffcf54" />
                  <stop offset="100%" stop-color="#ff5e3a" />
                </linearGradient>
              </defs>
              <circle class="speedo-track" cx="55" cy="56" r="44" stroke-dasharray="184.3 300" transform="rotate(150 55 56)" />
              <circle
                class="speedo-arc"
                cx="55" cy="56" r="44"
                :stroke="`url(#spd-grad-${player.id})`"
                stroke-dasharray="184.3 300"
                :stroke-dashoffset="speedArc(player)"
                transform="rotate(150 55 56)"
              />
            </svg>
            <div class="speedo-readout">
              <strong>{{ speedKmh(player) }}</strong>
              <span>KM/H</span>
            </div>
          </div>

          <div class="cluster-stats">
            <div class="fish-counter">
              <FontAwesomeIcon :icon="faFish" class="fish-icon" aria-hidden="true" />
              <span :id="player.id === 0 ? 'fish' : 'fish-p2'" :aria-label="`${copy.fishStat}: ${player.fishCollected}`">{{ player.fishCollected }}</span>
            </div>
            <div :id="player.id === 0 ? 'hearts' : 'hearts-p2'" class="hearts" :aria-label="t('hp', { hp: player.hp })">
              <FontAwesomeIcon v-for="heart in 3" :key="heart" :icon="faHeart" :class="{ 'empty-heart': heart > player.hp }" aria-hidden="true" />
            </div>
            <div :id="player.id === 0 ? 'speed' : 'speed-p2'" class="speed">{{ speedKmh(player) }} KM/H · {{ Math.floor(player.distance) }} m</div>
          </div>
        </div>

        <div class="cluster-effects">
          <div v-if="player.shield" :id="player.id === 0 ? 'shield' : 'shield-p2'" class="player-effect effect-shield">{{ copy.shield }}</div>
          <div v-if="player.catchupBonus > 0" class="player-effect effect-catchup">{{ copy.catchup }}</div>
          <div v-if="player.magnetRemaining > 0" class="player-effect effect-magnet">{{ copy.items.magnet }} {{ Math.ceil(player.magnetRemaining) }}s</div>
          <div v-if="player.doubleRemaining > 0" class="player-effect effect-double">{{ copy.items.double }} {{ Math.ceil(player.doubleRemaining) }}s</div>
        </div>

        <div class="cluster-actions">
          <button
            class="boost-control"
            :class="{ 'boost-ready': !player.boosting && player.fishBalance > 0 }"
            :style="{ '--fuel-pct': `${fuelPct(player)}%` }"
            :data-boost-player="player.id"
            :disabled="state.mode !== 'playing' || player.status !== 'running' || !player.boosting && player.fishBalance === 0"
            :title="copy.chargeNote"
            :aria-pressed="player.boosting"
            @click="action({ playerId: player.id, type: 'boost' })"
          >
            <span class="boost-head"><FontAwesomeIcon :icon="faBolt" class="boost-bolt" aria-hidden="true" />{{ player.boosting ? copy.stopBoost : copy.boost }} · {{ player.fishBalance }}</span>
            <small>{{ t('boostFuel', { seconds: Math.max(0, player.fishBalance / BOOST_FISH_PER_SECOND - player.boostElapsed).toFixed(1) }) }}</small>
          </button>
          <button
            v-if="state.gameMode === 'items'"
            class="item-control"
            :class="{ 'item-ready': Boolean(player.itemSlot) }"
            :disabled="state.mode !== 'playing' || !player.itemSlot || (player.itemSlot === 'shield' && player.shield)"
            @click="action({ playerId: player.id, type: 'item' })"
          >
            <span class="item-label"><FontAwesomeIcon v-if="player.itemSlot" :icon="itemIcons[player.itemSlot]" aria-hidden="true" />{{ player.itemSlot ? copy.items[player.itemSlot] : copy.emptySlot }}</span>
            <kbd>E</kbd>
          </button>
        </div>
      </section>
    </div>
  </div>

  <div v-if="active && popups.length" class="hud-popups" aria-hidden="true">
    <span v-for="item in popups" :key="item.id" class="hud-popup" :class="`popup-${item.kind}`">{{ item.label }}</span>
  </div>

  <template v-if="active && state.gameMode === 'duo'">
    <span v-for="marker in state.markers" :key="marker.id" class="rider-marker" :hidden="!marker.visible" :style="{ left: `${marker.x}px`, top: `${marker.y}px` }">P{{ marker.id + 1 }}</span>
  </template>
</template>
