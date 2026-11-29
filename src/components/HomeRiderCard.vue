<script setup>
import { computed, inject, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import { faShirt, faRotate, faWandMagicSparkles, faBicycle } from '@fortawesome/free-solid-svg-icons';
import RiderPreview from './RiderPreview.vue';
import { RIDER_OPTIONS } from '../appearance.js';
import { LEVELS } from '../levels.js';

const { state, selected, selectedMode, appearance, copy, locale, ready, wardrobeOpen, isMobile, levelName, openWardrobe,
  attachHomePreview, setHomePreviewPlayer, rotateHomePreview, setHomePreviewAuto, pokeHomePreview } = inject('app');

const wide = ref(false);
const seats = computed(() => selectedMode.value === 'duo' ? [0, 1] : [0]);
const activeSeat = computed(() => selectedMode.value === 'duo' ? state.homePreviewPlayer : 0);
const showPreview = computed(() => wide.value && !isMobile.value);
const vehicleName = seat => RIDER_OPTIONS.vehicle.find(option => option.id === appearance.players[seat].vehicle)[locale.value];
const currentLevel = computed(() => LEVELS[selected.value] || LEVELS[0]);

const QUIPS = {
  zh: [
    '嘎嘎！点我跳一个！',
    '给条小鱼就能起飞～',
    '海风刚好，快去兜风！',
    '这身穿搭全场最拉风！',
    '别光看我，出发骑车啦！',
    '下一站去环游世界！',
  ],
  en: [
    'Honk! Tap me for a hop!',
    'One fish and we blast off!',
    'Sea breeze feels amazing!',
    'Looking sharp on wheels!',
    'Let’s hit the coastal road!',
    'Next stop: around the world!',
  ],
};

const quipIndex = ref(0);
const pokePop = ref(false);
let pokeTimer = null;
const activeQuip = computed(() => QUIPS[locale.value][quipIndex.value % QUIPS[locale.value].length]);

function handlePoke() {
  pokeHomePreview?.();
  quipIndex.value = (quipIndex.value + 1) % QUIPS.zh.length;
  pokePop.value = false;
  requestAnimationFrame(() => { pokePop.value = true; });
  clearTimeout(pokeTimer);
  pokeTimer = setTimeout(() => { pokePop.value = false; }, 650);
}

let media;
const previewActive = computed(() => ready.value && showPreview.value && state.mode === 'home' && !wardrobeOpen.value);
function resize() { wide.value = media.matches; }
watch(selectedMode, mode => { if (ready.value && mode !== 'duo') setHomePreviewPlayer(0); });
onMounted(() => {
  media = window.matchMedia('(min-width: 701px) and (min-height: 501px)');
  resize(); media.addEventListener('change', resize);
});
onBeforeUnmount(() => { media.removeEventListener('change', resize); clearTimeout(pokeTimer); });
</script>

<template>
  <aside id="rider-entry" :class="{ 'home-rider-large': showPreview }" :hidden="state.mode !== 'home'" :aria-label="copy.wardrobe">
    <section class="home-rider-card">
      <div v-show="showPreview" class="home-rider-showcase">
        <header class="home-rider-heading">
          <div class="heading-title-wrap">
            <h2>{{ copy.riderPreview }}</h2>
            <span class="dest-stamp" aria-hidden="true">{{ String(selected + 1).padStart(2, '0') }} · {{ levelName(selected) }}</span>
          </div>
          <div v-if="selectedMode === 'duo'" class="home-rider-seats" :aria-label="copy.previewPlayer">
            <button v-for="seat in seats" :key="seat" class="small-btn" :aria-pressed="activeSeat === seat" @click="setHomePreviewPlayer(seat)">P{{ seat + 1 }}</button>
          </div>
        </header>

        <div class="preview-stage" :class="{ 'stage-hop': pokePop }">
          <div class="stage-speech" :class="{ 'speech-pop': pokePop }" aria-hidden="true">
            <FontAwesomeIcon :icon="faWandMagicSparkles" />
            <span>{{ activeQuip }}</span>
          </div>
          <RiderPreview
            id="home-rider-preview"
            :active="previewActive"
            :label="`${copy.rotateHint} · ${copy.rotateKeys}`"
            @attach="attachHomePreview"
            @rotate="rotateHomePreview"
            @poke="handlePoke"
          />
          <div class="stage-pedestal" aria-hidden="true"></div>
        </div>

        <div class="home-rider-preview-tools">
          <p>{{ copy.rotateHint }}<small>{{ copy.rotateKeys }}</small></p>
          <button class="small-btn" :aria-pressed="state.homePreviewAuto" @click="setHomePreviewAuto(!state.homePreviewAuto)">
            <FontAwesomeIcon :icon="faRotate" aria-hidden="true" />
            <span>{{ copy.autoRotate }}</span>
          </button>
        </div>
      </div>

      <div class="home-rider-outfits">
        <div v-for="seat in seats" :key="seat" class="home-rider-outfit" :class="{ 'preview-selected': activeSeat === seat }">
          <b class="outfit-summary">
            <FontAwesomeIcon :icon="faBicycle" class="outfit-summary-icon" aria-hidden="true" />
            <span>{{ selectedMode === 'duo' ? `P${seat + 1} · ` : '' }}{{ appearance.players[seat].identity.toUpperCase() }} · {{ vehicleName(seat) }}</span>
          </b>
          <button :id="`wardrobe-open-${seat}`" :class="showPreview ? 'primary wardrobe-cta' : 'small-btn wardrobe-cta-compact'" @click="openWardrobe(seat)">
            <FontAwesomeIcon :icon="faShirt" aria-hidden="true" />
            <span>{{ copy.wardrobe }}{{ selectedMode === 'duo' ? ` · P${seat + 1}` : '' }}</span>
          </button>
        </div>
      </div>
    </section>
  </aside>
</template>
