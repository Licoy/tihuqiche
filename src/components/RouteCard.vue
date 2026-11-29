<script setup>
import { computed, inject } from 'vue';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import { faUmbrellaBeach, faTree, faLandmark, faSun, faSkull, faCity, faToriiGate, faTowerObservation, faClock, faBuilding, faSailboat, faBuildingColumns, faLock, faStar } from '@fortawesome/free-solid-svg-icons';
import { LEVELS } from '../levels.js';

const props = defineProps({ index: { type: Number, required: true } });
const { selected, selectedMode, save, copy, locale, levelName, selectLevel } = inject('app');
const icons = [faUmbrellaBeach, faTree, faLandmark, faSun, faSkull, faCity, faToriiGate, faTowerObservation, faClock, faBuilding, faSailboat, faBuildingColumns];
const level = computed(() => LEVELS[props.index]);
const locked = computed(() => props.index >= save.records[selectedMode.value].unlocked);
const earnedStars = computed(() => save.records[selectedMode.value].stars[props.index] || 0);
const label = computed(() => `${levelName(props.index)} · ${locked.value ? copy.value.unlockHint : (locale.value === 'zh' ? level.value.tag : level.value.tagEn)}`);
const cardStyle = computed(() => ({
  '--route-sky': level.value.sky,
  '--route-sky-top': level.value.zenith || level.value.sky,
  '--route-ground': level.value.sea,
  '--route-ground-deep': level.value.seaDeep || level.value.road,
  '--route-icon': level.value.road,
  '--route-sun': level.value.sunColor || '#fff2c4',
  '--route-accent': level.value.accent || '#ef6f48',
}));
</script>

<template>
  <button
    class="route"
    :style="cardStyle"
    :class="[level.id, { active: selected === index, locked, completed: earnedStars === 3 }]"
    :disabled="locked"
    :aria-pressed="selected === index"
    :aria-label="label"
    :title="label"
    :data-level="index"
    @click="selectLevel(index)"
  >
    <span class="route-art" aria-hidden="true">
      <span class="route-sun"></span>
      <span class="route-number">{{ String(index + 1).padStart(2, '0') }}</span>
      <FontAwesomeIcon :icon="icons[index]" class="route-glyph" />
      <span class="route-horizon-back"></span>
      <span class="route-horizon"></span>
    </span>
    <span class="route-copy">
      <span class="route-name">{{ levelName(index) }}</span>
      <span class="route-state">
        <FontAwesomeIcon v-if="locked" :icon="faLock" />
        <template v-if="locked">{{ copy.locked }}</template>
        <span v-else-if="earnedStars" class="route-stars" :aria-label="`${earnedStars} / 3`">
          <FontAwesomeIcon v-for="star in 3" :key="star" :icon="faStar" :class="{ 'star-off': star > earnedStars }" aria-hidden="true" />
        </span>
        <template v-else><i class="ready-dot" aria-hidden="true"></i>{{ copy.ready }}</template>
      </span>
    </span>
  </button>
</template>
