<script setup>
import { computed, nextTick, onMounted, onUnmounted, provide, reactive, ref, toRef, watch } from 'vue';
import TopBar from './components/TopBar.vue';
import HomeMenu from './components/HomeMenu.vue';
import GameCanvas from './components/GameCanvas.vue';
import GameHud from './components/GameHud.vue';
import GameControls from './components/GameControls.vue';
import GameOverlays from './components/GameOverlays.vue';
import GameSettings from './components/GameSettings.vue';
import SpeedWind from './components/SpeedWind.vue';
import { LEVELS } from './levels.js';
import { messages, translate } from './locales.js';
import { createPreferences } from './preferences.js';
import { createGameSettings } from './game-settings.js';
import { emptyAppearance, readAppearance, writeAppearance, emptySave, readSave } from './storage.js';
import { initialGameState } from './game.js';
import { isMobileDevice } from './input.js';
import Wardrobe from './components/Wardrobe.vue';
import { finishBoot, failBoot } from './boot.js';

const props = defineProps({ initialLocale: { type: String, default: 'zh' } });
const state = reactive(initialGameState()), save = reactive(emptySave());
const selected = ref(0), helpOpen = ref(false), settingsOpen = ref(false), hitFlash = ref(0);
const ready = ref(false), error = ref(null), toastData = ref(null);
const toastElement = ref(null), toastHeight = ref(0);
const selectedMode = ref('campaign'), saveWritable = ref(true), appearance = reactive(emptyAppearance());
const isMobile = ref(false), wardrobeOpen = ref(false), wardrobeSeat = ref(0), wardrobeDraft = ref(null);
const wardrobeScene = ref(true), wardrobeAuto = ref(true);
const cameraMode = ref('chase');
const homeView = ref('hero');
const cameraBanner = ref('');
const homePokeCount = ref(0);
const homePokeActive = ref(false);
const popups = ref([]);
let popupSeq = 0;
let engine, toastTimer, toastObserver, cameraBannerTimer, homePokeTimer, homePreviewCanvas = null, wardrobePreviewCanvas = null;
let resolveEngine;
const engineConnected = new Promise(resolve => { resolveEngine = resolve; });
const preferences = createPreferences(props.initialLocale, notify);
const gameSettings = createGameSettings(notify);
const { settings, setSetting, error: settingsError } = gameSettings;
const soundEnabled = toRef(settings, 'soundEnabled');
const { locale, dark } = preferences;
const copy = computed(() => messages[locale.value]);
const t = (key, values) => translate(locale.value, key, values);
const levelName = index => locale.value === 'zh' ? LEVELS[index].name : LEVELS[index].en;

const activeBiome = computed(() => {
  const index = state.mode === 'home'
    ? selected.value
    : (state.gameMode === 'endless' ? Math.floor(state.distance / 1000) % LEVELS.length : state.level);
  return LEVELS[index] || LEVELS[0];
});

const biomeStyle = computed(() => ({
  '--notice-height': `${toastHeight.value}px`,
  '--biome-accent': dark.value ? (activeBiome.value.accentDark || '#ff9671') : (activeBiome.value.accent || '#ef6f48'),
  '--biome-sky': dark.value ? activeBiome.value.night : activeBiome.value.sky,
  '--biome-sea': activeBiome.value.sea,
}));

let popupTimer = null;
function pushPopup({ kind, label, playerId = 0 }) {
  const id = ++popupSeq;
  clearTimeout(popupTimer);
  popups.value = [{ id, kind, label, playerId }];
  popupTimer = setTimeout(() => { popups.value = []; }, 760);
}

function showCameraBanner(label) {
  clearTimeout(cameraBannerTimer);
  cameraBanner.value = label;
  cameraBannerTimer = setTimeout(() => { cameraBanner.value = ''; }, 1500);
}

function onHomePoke() {
  homePokeCount.value += 1;
  homePokeActive.value = false;
  requestAnimationFrame(() => { homePokeActive.value = true; });
  clearTimeout(homePokeTimer);
  homePokeTimer = setTimeout(() => { homePokeActive.value = false; }, 1900);
}

const toastMessage = computed(() => {
  if (!toastData.value) return '';
  const { key, values, tip } = toastData.value;
  const current = key === 'stageToast' ? { ...values, name: levelName(values.number - 1) } : values;
  return t(key, current) + (tip ? `\n${t(tip)}` : '');
});
function clearToast() { clearTimeout(toastTimer); toastData.value = null; }
function notify(key, values = {}, tip) {
  clearTimeout(toastTimer); toastData.value = { key, values, tip };
  toastTimer = setTimeout(clearToast, key.endsWith('Error') ? 4500 : 3500);
}
function closeHelp() { helpOpen.value = false; }
function openSettings() { if (state.mode === 'home' && !wardrobeOpen.value && !helpOpen.value) settingsOpen.value = true; }
function closeSettings() { settingsOpen.value = false; }
const modalOpen = computed(() => helpOpen.value || wardrobeOpen.value || settingsOpen.value || ['paused', 'won', 'lost', 'ended'].includes(state.mode));
const app = {
  selectedMode, saveWritable, appearance, isMobile, wardrobeOpen, wardrobeSeat, wardrobeDraft, wardrobeScene, wardrobeAuto, openWardrobe, cancelWardrobe, saveWardrobe,
  state, save, selected, helpOpen, soundEnabled, hitFlash, ready, error, copy, t, levelName, notify, clearToast, closeHelp,
  settings, setSetting, settingsError, settingsOpen, openSettings, closeSettings,
  activeBiome, popups, pushPopup,
  cameraMode, homeView, cameraBanner, homePokeCount, homePokeActive, onHomePoke,
  ...preferences,
  selectLevel: index => engine.selectLevel(index), startLevel: index => engine.startLevel(index),
  selectMode: mode => engine.selectMode(mode), startRun: options => engine.startRun(options),
  attachHomePreview: canvas => { homePreviewCanvas = canvas; if (engine) engine.attachHomePreview(canvas); },
  attachWardrobePreview: canvas => { wardrobePreviewCanvas = canvas; if (engine) engine.attachWardrobePreview(canvas); },
  rotateWardrobePreview: delta => engine.rotateWardrobePreview(delta),
  setHomePreviewPlayer: seat => engine.setHomePreviewPlayer(seat),
  rotateHomePreview: delta => engine.rotateHomePreview(delta),
  setHomePreviewAuto: enabled => engine.setHomePreviewAuto(enabled),
  pokeHomePreview: () => engine?.pokeHomePreview?.(),
  setCameraMode: mode => {
    if (engine?.setCameraMode?.(mode)) showCameraBanner(copy.value.cameras[mode]);
  },
  cycleCameraMode: () => {
    if (engine?.cycleCameraMode?.()) showCameraBanner(copy.value.cameras[cameraMode.value]);
  },
  setHomeView: preset => { engine?.setHomeView?.(preset); },
  cycleHomeView: () => { engine?.cycleHomeView?.(); },
  endRun: () => engine.endRun(), previewRider: options => engine.previewRider(options),
  goHome: () => engine.goHome(), pauseGame: () => engine.pauseGame(), resumeGame: () => engine.resumeGame(),
  action: payload => engine.action(payload), toggleSound: () => engine.toggleSound(), previewSound: () => engine.previewSound(),
};
function openWardrobe(seat) {
  wardrobeSeat.value = seat; wardrobeDraft.value = { ...appearance.players[seat] };
  wardrobeScene.value = true; wardrobeAuto.value = true; wardrobeOpen.value = true;
  engine.previewRider({ playerId: seat, config: wardrobeDraft.value });
}
function cancelWardrobe() { engine.restoreRiders(); wardrobeOpen.value = false; wardrobeDraft.value = null; }
function saveWardrobe() {
  const next = { version: 1, players: appearance.players.map((config, seat) => ({ ...(seat === wardrobeSeat.value ? wardrobeDraft.value : config) })) };
  if (!writeAppearance(next, notify)) return false;
  Object.assign(appearance, next); engine.restoreRiders(); wardrobeOpen.value = false;
  wardrobeDraft.value = null; notify('appearanceSaved'); return true;
}
provide('app', app);
function connected(value) { engine = value; engine.attachHomePreview(homePreviewCanvas); engine.attachWardrobePreview(wardrobePreviewCanvas); ready.value = true; resolveEngine(); }
watch(dark, value => {
  document.documentElement.dataset.theme = value ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', value ? '#0b1826' : '#7acbd0');
  engine?.setAppearance();
});
watch(locale, () => engine?.setLanguage());
watch(settings, () => engine?.applySettings(), { deep: true });
watch(cameraMode, mode => {
  if (state.mode === 'playing') showCameraBanner(copy.value.cameras[mode]);
});
watch(error, value => {
  if (value) failBoot(new Error(value.detail || copy.value[value.description]), {
    ...copy.value, errorTitle: copy.value[value.title], errorHelp: copy.value[value.description],
  });
}, { flush: 'sync' });
watch(() => state.mode, mode => {
  document.body.classList.toggle('playing', mode !== 'home');
  if (mode !== 'playing') { clearTimeout(popupTimer); popups.value = []; clearTimeout(cameraBannerTimer); cameraBanner.value = ''; }
});
onMounted(async () => {
  toastObserver = new ResizeObserver(() => { toastHeight.value = toastElement.value.offsetHeight; });
  toastObserver.observe(toastElement.value);
  preferences.init();
  gameSettings.init();
  const loaded = readSave(notify);
  Object.assign(save, loaded.save); saveWritable.value = loaded.writable;
  Object.assign(appearance, readAppearance(notify)); isMobile.value = isMobileDevice();
  selected.value = save.records.campaign.unlocked - 1;
  await engineConnected;
  engine.restoreRiders();
  engine.applySettings();
  engine?.selectLevel(selected.value);
  engine?.setAppearance(); engine?.setLanguage();
  document.documentElement.dataset.theme = dark.value ? 'dark' : 'light';
  await nextTick();
  if (!error.value) await finishBoot(engine, copy.value);
});
onUnmounted(() => {
  toastObserver.disconnect(); preferences.dispose(); clearToast();
  clearTimeout(cameraBannerTimer); clearTimeout(homePokeTimer);
  document.body.classList.remove('playing');
});
</script>

<template>
  <GameCanvas @ready="connected" />
  <div id="shade" :style="biomeStyle" aria-hidden="true"></div>
  <div id="hitflash" :style="{ opacity: hitFlash }" aria-hidden="true"></div>
  <SpeedWind />
  <div :class="{ 'has-notice': toastData }" :style="biomeStyle" :data-biome="activeBiome.id" :hidden="wardrobeOpen" :inert="modalOpen || !ready || Boolean(error)">
    <TopBar />
    <HomeMenu />
    <GameHud />
    <GameControls />
  </div>
  <GameOverlays />
  <Wardrobe />
  <GameSettings />
  <div id="toast" ref="toastElement" role="status" aria-live="polite" :class="{ show: toastData }">{{ toastMessage }}</div>
</template>
