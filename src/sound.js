import { watch } from 'vue';
import { DEFAULT_GAME_SETTINGS } from './game-settings.js';
import { createSoundBgm, createNoiseBuffer } from './sound-bgm.js';

const NOTES = {
  fish: [740, 1100, 0.09],
  jump: [280, 650, 0.15],
  duck: [350, 150, 0.12],
  hit: [140, 45, 0.25],
  shield: [580, 1300, 0.3],
  win: [520, 1040, 0.55],
  move: [210, 280, 0.04],
};

const PROFILES = {
  classic: { wave: 'sine', pitch: 1, attack: 0.008, duration: 1, gain: 1, partials: [1] },
  arcade: { wave: 'square', pitch: 1, attack: 0.002, duration: 0.75, gain: 0.55, partials: [1] },
  bell: { wave: 'sine', pitch: 1, attack: 0.002, duration: 1.8, gain: 0.65, partials: [1, 2.76] },
  soft: { wave: 'triangle', pitch: 0.6, attack: 0.03, duration: 1.3, gain: 0.7, partials: [1] },
};

const COMBO_RATIOS = [1, 1.122, 1.26, 1.498, 1.682, 2.0];

export function createToneVoices(kind, style = 'classic') {
  if (!Object.hasOwn(NOTES, kind)) throw new RangeError(`Unknown sound: ${kind}`);
  if (!Object.hasOwn(PROFILES, style)) throw new RangeError(`Unknown sound style: ${style}`);
  const [from, to, length] = NOTES[kind], profile = PROFILES[style];
  return profile.partials.map((partial, index) => {
    const duration = length * profile.duration * (index ? 0.75 : 1), pitch = profile.pitch * partial;
    return {
      type: kind === 'hit' && style === 'classic' ? 'sawtooth' : profile.wave,
      from: from * pitch,
      to: to * pitch,
      duration,
      attack: Math.min(profile.attack, duration * 0.3),
      peak: 0.095 * profile.gain / (index + 1),
      transition: style === 'arcade' ? 'step' : style === 'bell' ? 'hold' : 'slide',
      attackCurve: style === 'soft' ? 'linear' : 'exponential',
    };
  });
}

export function createSound({ enabled, settings = DEFAULT_GAME_SETTINGS, notify }) {
  let audio = null, master = null, noiseBuffer = null, disposed = false;
  let fishStreak = 0, lastFishAt = 0;
  const lastToneAt = new Map();
  let lastScene = { mode: 'home', themeIndex: 0, boosting: false, speed: 0 };
  const voices = new Map();
  const bgm = createSoundBgm();

  function syncGain() {
    if (!master) return;
    master.gain.setValueAtTime(enabled.value ? settings.volume : 0, audio.currentTime);
    bgm.sync(audio, master, { ...lastScene, audible: enabled.value && settings.volume > 0 });
  }

  const stopWatching = watch(() => [enabled.value, settings.volume], syncGain, { flush: 'sync' });

  function prepare() {
    if (!audio) {
      try {
        audio = new (window.AudioContext || window.webkitAudioContext)();
        // Master gain MUST be the first GainNode created so live volume & tests track it cleanly.
        master = audio.createGain();
        master.connect(audio.destination);
        syncGain();
      } catch (error) {
        console.warn('Audio initialization failed', error);
        master?.disconnect();
        const failed = audio;
        audio = null;
        master = null;
        failed?.close().catch(cause => console.warn('Audio cleanup failed', cause));
        enabled.value = false;
        notify('audioError');
        return false;
      }
    }
    if (audio.state === 'suspended') {
      audio.resume().catch(error => {
        console.warn('Audio resume failed', error);
        notify('audioResume');
      });
    }
    return true;
  }

  function playVoice({ type, from, to, duration, attack, peak, transition, attackCurve }, delay = 0) {
    const time = audio.currentTime + delay;
    const oscillator = audio.createOscillator(), envelope = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, time);
    if (transition === 'step') oscillator.frequency.setValueAtTime(to, time + duration * 0.45);
    else if (transition === 'slide') oscillator.frequency.exponentialRampToValueAtTime(to, time + duration);
    envelope.gain.setValueAtTime(0.0001, time);
    if (attackCurve === 'linear') envelope.gain.linearRampToValueAtTime(peak, time + attack);
    else envelope.gain.exponentialRampToValueAtTime(peak, time + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    oscillator.connect(envelope);
    envelope.connect(master);
    const release = () => {
      oscillator.onended = null;
      oscillator.disconnect();
      envelope.disconnect();
      voices.delete(oscillator);
    };
    voices.set(oscillator, release);
    oscillator.onended = release;
    oscillator.start(time);
    oscillator.stop(time + duration + 0.02);
  }

  function playNoiseBurst({ freq = 1400, q = 1.2, duration = 0.08, peak = 0.05, type = 'bandpass' }) {
    if (!audio || !master) return;
    if (!noiseBuffer) noiseBuffer = bgm.noiseBuffer || createNoiseBuffer(audio, 1.0);
    const now = audio.currentTime;
    const src = audio.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = audio.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, now);
    filter.Q.setValueAtTime(q, now);
    const env = audio.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(env);
    env.connect(master);
    src.start(now, Math.random() * 0.4, duration + 0.02);
  }

  function playLayeredAccent(kind) {
    if (!audio || !master) return;
    if (kind === 'fish') {
      const now = audio.currentTime;
      if (now - lastFishAt < 1.15) fishStreak = Math.min(COMBO_RATIOS.length - 1, fishStreak + 1);
      else fishStreak = 0;
      lastFishAt = now;
      const ratio = COMBO_RATIOS[fishStreak];
      playVoice({ type: 'sine', from: 988 * ratio, to: 1318 * ratio, duration: 0.14, attack: 0.005, peak: 0.055, transition: 'hold', attackCurve: 'exponential' }, 0.03);
    } else if (kind === 'jump') {
      playNoiseBurst({ freq: 1100, q: 0.9, duration: 0.085, peak: 0.03 });
    } else if (kind === 'duck') {
      playNoiseBurst({ freq: 620, q: 1.5, duration: 0.09, peak: 0.032 });
    } else if (kind === 'hit') {
      playNoiseBurst({ freq: 420, q: 0.8, duration: 0.16, peak: 0.085, type: 'lowpass' });
      playVoice({ type: 'sine', from: 110, to: 38, duration: 0.22, attack: 0.004, peak: 0.09, transition: 'slide', attackCurve: 'exponential' });
    } else if (kind === 'shield') {
      for (const [i, freq] of [659.25, 830.61, 987.77, 1318.5].entries()) {
        playVoice({ type: 'sine', from: freq, to: freq * 1.01, duration: 0.24, attack: 0.008, peak: 0.045, transition: 'hold', attackCurve: 'exponential' }, i * 0.045);
      }
    } else if (kind === 'win') {
      for (const [i, freq] of [523.25, 659.25, 783.99, 1046.5, 1318.5].entries()) {
        playVoice({ type: 'triangle', from: freq, to: freq, duration: 0.36, attack: 0.01, peak: 0.065, transition: 'hold', attackCurve: 'exponential' }, i * 0.075);
      }
    }
  }

  function tone(kind) {
    if (disposed) throw new Error('Sound has been disposed');
    const sequence = createToneVoices(kind, settings.soundStyle);
    if (!enabled.value || settings.volume === 0 || !prepare()) return;
    // Prevent tight synchronous bursts or extreme voice pileups from overloading the audio thread.
    const now = audio.currentTime;
    const prev = lastToneAt.get(kind) ?? -1;
    if (now - prev < 0.032 || voices.size > 36) return;
    lastToneAt.set(kind, now);
    sequence.forEach(v => playVoice(v));
    if (lastScene.mode === 'playing' || kind === 'win') playLayeredAccent(kind);
  }

  function fx(kind) {
    if (disposed || !enabled.value || settings.volume === 0 || !audio || !master) return;
    if (kind === 'land') {
      playVoice({ type: 'sine', from: 135, to: 58, duration: 0.075, attack: 0.004, peak: 0.05, transition: 'slide', attackCurve: 'exponential' });
    } else if (kind === 'boost') {
      playVoice({ type: 'triangle', from: 260, to: 880, duration: 0.24, attack: 0.015, peak: 0.06, transition: 'slide', attackCurve: 'exponential' });
      playNoiseBurst({ freq: 1800, q: 0.8, duration: 0.2, peak: 0.045 });
    } else if (kind === 'clear') {
      playVoice({ type: 'sine', from: 920, to: 220, duration: 0.36, attack: 0.01, peak: 0.075, transition: 'slide', attackCurve: 'exponential' });
      playNoiseBurst({ freq: 2400, q: 1.4, duration: 0.32, peak: 0.06 });
    }
  }

  function preview() {
    if (disposed) throw new Error('Sound has been disposed');
    const sequence = createToneVoices('shield', settings.soundStyle);
    if (!enabled.value || settings.volume === 0 || !prepare()) return;
    sequence.forEach(v => playVoice(v));
  }

  function sync(sceneState) {
    if (disposed) return;
    lastScene = { ...lastScene, ...sceneState };
    const audible = enabled.value && settings.volume > 0;
    if (lastScene.mode === 'playing' && audible) prepare();
    bgm.sync(audio, master, { ...lastScene, audible });
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    stopWatching();
    bgm.dispose();
    voices.forEach((release, oscillator) => {
      try { oscillator.stop(); } catch {}
      release();
    });
    master?.disconnect();
    return audio?.close();
  }

  return { tone, fx, preview, sync, get audio() { return audio; }, dispose };
}
