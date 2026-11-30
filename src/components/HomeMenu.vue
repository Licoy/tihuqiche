<script setup>
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import {
  faArrowRight, faMapLocationDot, faInfinity, faUserGroup, faWandMagicSparkles,
  faStar, faFlagCheckered, faRoute, faShirt, faBicycle, faCamera, faCube, faCircleQuestion, faHandPointer,
} from '@fortawesome/free-solid-svg-icons';
import { computed, inject } from 'vue';
import { LEVELS } from '../levels.js';
import { RIDER_OPTIONS } from '../appearance.js';
import RouteCard from './RouteCard.vue';

const {
  state, selected, selectedMode, save, appearance, copy, locale, t, levelName,
  startRun, selectMode, openWardrobe, setHomePreviewPlayer, helpOpen, isMobile, notify,
  homeView, setHomeView, homePokeCount, homePokeActive, pokeHomePreview,
} = inject('app');

const modeIcons = { campaign: faMapLocationDot, endless: faInfinity, duo: faUserGroup, items: faWandMagicSparkles };
const homeViewKeys = ['hero', 'orbit', 'scenic'];
const best = computed(() => selectedMode.value === 'endless' ? save.records.endless.bestScore : save.records[selectedMode.value].best[selected.value]);
const currentLevel = computed(() => LEVELS[selected.value] || LEVELS[0]);
const totalStars = computed(() => {
  if (selectedMode.value === 'endless') return 0;
  return save.records[selectedMode.value].stars.reduce((sum, n) => sum + n, 0);
});
const unlockedCount = computed(() => selectedMode.value === 'endless' ? LEVELS.length : save.records[selectedMode.value].unlocked);
const maxStars = LEVELS.length * 3;
const destinationTag = computed(() => locale.value === 'zh' ? currentLevel.value.tag : currentLevel.value.tagEn);
const seats = computed(() => selectedMode.value === 'duo' ? [0, 1] : [0]);
const activeSeat = computed(() => selectedMode.value === 'duo' ? state.homePreviewPlayer : 0);
const vehicleName = seat => RIDER_OPTIONS.vehicle.find(option => option.id === appearance.players[seat].vehicle)[locale.value];

const QUIPS = {
  zh: [
    '嘎嘎！全 3D 兜风出发！',
    '给条黄金小鱼就能加速起飞～',
    '拖拽背景 360° 看看我的新座驾！',
    '按 V 键还能切换第一人称视角哦！',
    '迎着海风，十二座城市等你解锁！',
    '点我一下就给你表演原地起跳！',
  ],
  en: [
    'Honk! Ready for a 3D coastal ride!',
    'One golden fish and we blast off!',
    'Drag anywhere to orbit in 360°!',
    'Press V in-game for First-Person view!',
    'Twelve handcrafted worlds await!',
    'Tap me anytime for a joy hop!',
  ],
};
const activeQuip = computed(() => QUIPS[locale.value][homePokeCount.value % QUIPS[locale.value].length]);

function start() {
  if (selectedMode.value === 'duo' && isMobile.value) { notify('mobileDuo'); return; }
  startRun({ gameMode: selectedMode.value, levelIndex: selected.value });
}
</script>

<template>
  <main id="home" class="stage-home" :class="{ 'is-endless': selectedMode === 'endless', 'is-duo': selectedMode === 'duo' }" :hidden="state.mode !== 'home'">
    <!-- Top-Left Cinema Hero Title & 3D Camera Presets (floating freely over live 3D sky) -->
    <section class="stage-hero">
      <div class="hero-kicker">
        <span class="kicker-dot" aria-hidden="true"></span>
        <span>{{ String(selected + 1).padStart(2, '0') }} / {{ LEVELS.length }} · {{ levelName(selected) }}</span>
      </div>
      <h1>
        <span class="hero-lead">{{ copy.headline[0] }}</span>{{ locale === 'en' ? ' ' : '' }}<span class="hero-pop">{{ copy.headline[1] }}</span>
      </h1>
      <p class="intro">{{ copy.intro[0] }} · {{ copy.intro[1] }}</p>

      <div class="hero-meta-row">
        <div v-if="selectedMode !== 'endless'" class="passport-badge" aria-hidden="true">
          <span class="passport-pill passport-stars"><FontAwesomeIcon :icon="faStar" /><b>{{ totalStars }}</b>/{{ maxStars }}</span>
          <span class="passport-pill passport-stops"><FontAwesomeIcon :icon="faFlagCheckered" /><b>{{ unlockedCount }}</b>/{{ LEVELS.length }}</span>
        </div>

        <div class="stage-camera-bar" role="group" :aria-label="copy.cameraLabel">
          <button
            v-for="view in homeViewKeys"
            :key="view"
            class="view-chip"
            :aria-pressed="homeView === view"
            @click="setHomeView(view)"
          >
            <FontAwesomeIcon :icon="view === 'orbit' ? faCube : faCamera" aria-hidden="true" />
            <span>{{ copy.homeViews[view] }}</span>
          </button>
        </div>
      </div>

      <button class="orbit-hint-chip" type="button" @click="pokeHomePreview">
        <FontAwesomeIcon :icon="faHandPointer" aria-hidden="true" />
        <span>{{ copy.orbitTip }}</span>
      </button>
    </section>

    <!-- Center-Top Live 3D Speech Bubble on Pelican Tap -->
    <div class="stage-speech-float" :class="{ show: homePokeActive }" aria-live="polite">
      <FontAwesomeIcon :icon="faWandMagicSparkles" aria-hidden="true" />
      <span>{{ activeQuip }}</span>
    </div>

    <!-- Right-Side Sleek Frosted Launch Console (compact so center 3D pelican shines completely open) -->
    <aside class="stage-dock">
      <div class="mode-picker" :aria-label="copy.modeLabel">
        <button v-for="(label, mode) in copy.modes" :key="mode" :data-mode="mode" :aria-pressed="selectedMode === mode" @click="selectMode(mode)">
          <FontAwesomeIcon :icon="modeIcons[mode]" class="mode-icon" aria-hidden="true" />
          <span>{{ label }}</span>
        </button>
      </div>

      <p class="mode-note">{{ copy.modeNotes[selectedMode] }}</p>
      <p v-if="selectedMode === 'duo'" class="duo-instructions">{{ isMobile ? copy.mobileDuo : copy.duoKeys }}</p>

      <!-- Active Destination Spotlight Card -->
      <div v-if="selectedMode !== 'endless'" class="spotlight-card">
        <div class="spot-top">
          <span class="spot-num">{{ String(selected + 1).padStart(2, '0') }}</span>
          <div class="spot-titles">
            <strong>{{ levelName(selected) }}</strong>
            <span>{{ destinationTag }}</span>
          </div>
          <span class="spot-dist">{{ currentLevel.length }}m</span>
        </div>
        <div class="spot-best" id="best">
          {{ best ? t('best', { score: best }) : copy.journey }}
        </div>
      </div>
      <div v-else class="spotlight-card endless-spot">
        <div class="spot-top">
          <span class="spot-num"><FontAwesomeIcon :icon="faRoute" /></span>
          <div class="spot-titles">
            <strong>{{ copy.modes.endless }}</strong>
            <span>{{ copy.endlessRoute }}</span>
          </div>
        </div>
        <div class="endless-dots" aria-hidden="true">
          <i v-for="level in LEVELS" :key="level.id" :style="{ background: level.accent || level.sea }"></i>
        </div>
        <div class="spot-best" id="best">
          {{ best ? t('endlessBest', { score: best }) : copy.journey }}
        </div>
      </div>

      <!-- 3D Garage / Wardrobe Entry -->
      <div id="rider-entry" class="garage-card">
        <div v-if="selectedMode === 'duo'" class="garage-seats" :aria-label="copy.previewPlayer">
          <button v-for="seat in seats" :key="seat" class="seat-pill" :aria-pressed="activeSeat === seat" @click="setHomePreviewPlayer(seat)">P{{ seat + 1 }}</button>
        </div>
        <div v-for="seat in seats" :key="seat" class="garage-row">
          <div class="garage-info">
            <span class="garage-icon"><FontAwesomeIcon :icon="faBicycle" aria-hidden="true" /></span>
            <div>
              <small>{{ selectedMode === 'duo' ? `P${seat + 1} · ` : '' }}{{ appearance.players[seat].identity.toUpperCase() }}</small>
              <strong>{{ vehicleName(seat) }}</strong>
            </div>
          </div>
          <button :id="`wardrobe-open-${seat}`" class="garage-btn" @click="openWardrobe(seat)">
            <FontAwesomeIcon :icon="faShirt" aria-hidden="true" />
            <span>{{ copy.garageBtn }}</span>
          </button>
        </div>
      </div>

      <!-- Hero Launch CTA -->
      <button id="start" class="primary launch-btn" @click="start">
        <span class="launch-copy">{{ copy.start }}</span>
        <span class="launch-go" aria-hidden="true"><FontAwesomeIcon :icon="faArrowRight" /></span>
      </button>

      <div class="dock-footer">
        <button id="help-open" class="text-btn" @click="helpOpen = true">
          <FontAwesomeIcon :icon="faCircleQuestion" aria-hidden="true" />
          <span>{{ copy.helpOpen }}</span>
        </button>
      </div>
    </aside>

    <!-- Bottom Full-Width Scenic 12-Stop Filmstrip Route Selector -->
    <section v-if="selectedMode !== 'endless'" class="stage-filmstrip" :aria-label="copy.routes">
      <div id="routes" class="routes-strip">
        <RouteCard v-for="(_, index) in LEVELS" :key="LEVELS[index].id" :index="index" />
      </div>
    </section>
  </main>
</template>
