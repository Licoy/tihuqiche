<script setup>
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import { faArrowRight, faMapLocationDot, faInfinity, faUserGroup, faWandMagicSparkles, faStar, faFlagCheckered, faCompass, faRoute } from '@fortawesome/free-solid-svg-icons';
import { computed, inject } from 'vue';
import { LEVELS } from '../levels.js';
import HomeRiderCard from './HomeRiderCard.vue';
import RouteCard from './RouteCard.vue';

const { state, selected, selectedMode, save, copy, locale, t, levelName, startRun, selectMode, helpOpen, isMobile, notify } = inject('app');
const modeIcons = { campaign: faMapLocationDot, endless: faInfinity, duo: faUserGroup, items: faWandMagicSparkles };
const best = computed(() => selectedMode.value === 'endless' ? save.records.endless.bestScore : save.records[selectedMode.value].best[selected.value]);
const currentLevel = computed(() => LEVELS[selected.value] || LEVELS[0]);
const totalStars = computed(() => {
  if (selectedMode.value === 'endless') return 0;
  return save.records[selectedMode.value].stars.reduce((sum, n) => sum + n, 0);
});
const unlockedCount = computed(() => selectedMode.value === 'endless' ? LEVELS.length : save.records[selectedMode.value].unlocked);
const maxStars = LEVELS.length * 3;
const destinationTag = computed(() => locale.value === 'zh' ? currentLevel.value.tag : currentLevel.value.tagEn);

function start() {
  if (selectedMode.value === 'duo' && isMobile.value) { notify('mobileDuo'); return; }
  startRun({ gameMode: selectedMode.value, levelIndex: selected.value });
}
</script>

<template>
  <main id="home" :hidden="state.mode !== 'home'">
    <div class="home-intro">
      <div class="hero-title-wrap">
        <h1>
          <span class="hero-lead">{{ copy.headline[0] }}</span>{{ locale === 'en' ? ' ' : '' }}<br v-if="locale === 'en'">
          <span class="hero-pop">{{ copy.headline[1] }}</span>
        </h1>
      </div>
      <div class="hero-aside">
        <p class="intro">{{ copy.intro[0] }}<br>{{ copy.intro[1] }}</p>
        <div v-if="selectedMode !== 'endless'" class="passport-badge" aria-hidden="true">
          <span class="passport-pill passport-stars"><FontAwesomeIcon :icon="faStar" /><b>{{ totalStars }}</b>/{{ maxStars }}</span>
          <span class="passport-pill passport-stops"><FontAwesomeIcon :icon="faFlagCheckered" /><b>{{ unlockedCount }}</b>/{{ LEVELS.length }}</span>
        </div>
      </div>
    </div>

    <div class="mode-picker" :aria-label="copy.modeLabel">
      <button v-for="(label, mode) in copy.modes" :key="mode" :data-mode="mode" :aria-pressed="selectedMode === mode" @click="selectMode(mode)">
        <FontAwesomeIcon :icon="modeIcons[mode]" class="mode-icon" aria-hidden="true" />
        <span>{{ label }}</span>
      </button>
    </div>

    <p class="mode-note">{{ copy.modeNotes[selectedMode] }}</p>
    <p v-if="selectedMode === 'duo'" class="duo-instructions">{{ isMobile ? copy.mobileDuo : copy.duoKeys }}</p>

    <template v-if="selectedMode !== 'endless'">
      <div class="route-header">
        <div class="route-caption"><FontAwesomeIcon :icon="faCompass" aria-hidden="true" /><span>{{ copy.routes }}</span></div>
        <div class="route-spotlight" aria-hidden="true">
          <span class="spot-num">{{ String(selected + 1).padStart(2, '0') }}</span>
          <span class="spot-tag">{{ destinationTag }}</span>
          <span class="spot-dist">{{ currentLevel.length }}m</span>
        </div>
      </div>
      <div id="routes" class="routes"><RouteCard v-for="(_, index) in LEVELS" :key="LEVELS[index].id" :index="index" /></div>
    </template>
    <div v-else class="endless-card">
      <div class="endless-card-art" aria-hidden="true">
        <FontAwesomeIcon :icon="faRoute" />
      </div>
      <div class="endless-card-copy">
        <p class="endless-route">{{ copy.endlessRoute }}</p>
        <div class="endless-dots" aria-hidden="true">
          <i v-for="level in LEVELS" :key="level.id" :style="{ background: level.accent || level.sea }" :title="locale === 'zh' ? level.name : level.en"></i>
        </div>
      </div>
      <span class="endless-badge" aria-hidden="true">{{ locale === 'zh' ? '∞ 12 站循环' : '∞ 12-Stop Loop' }}</span>
    </div>

    <button id="start" class="primary launch-btn" @click="start">
      <span class="launch-copy">{{ copy.start }}</span>
      <span class="launch-go" aria-hidden="true"><FontAwesomeIcon :icon="faArrowRight" /></span>
    </button>

    <div class="home-bottom">
      <span id="best">{{ best ? t(selectedMode === 'endless' ? 'endlessBest' : 'best', { score: best }) : copy.journey }}</span>
      <button id="help-open" class="text-btn" @click="helpOpen = true">{{ copy.helpOpen }}</button>
    </div>
  </main>
  <HomeRiderCard />
</template>
