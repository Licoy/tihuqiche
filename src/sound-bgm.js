// 100% procedural WebAudio BGM + biome ambience + boost wind engine (zero external assets).
// 12 musical arrangements tailored to each island and world city.
const BIOME_TRACKS = [
  // 0: Coral Coast — Sunny tropical marimba C major pentatonic
  { bpm: 120, root: 261.63, scale: [0, 2, 4, 7, 9, 12, 14, 16], wave: 'triangle', bassWave: 'sine',
    melody: [0, 2, 4, 5, 4, 2, 3, 2, 0, 4, 5, 7, 5, 4, 2, 1], bass: [0, -1, 0, 3, -5, -1, -5, -3], ambFreq: 380, ambQ: 0.7 },
  // 1: Jungle Ruins — Rhythmic kalimba D Dorian
  { bpm: 124, root: 293.66, scale: [0, 2, 3, 5, 7, 9, 10, 12], wave: 'triangle', bassWave: 'triangle',
    melody: [0, 3, 4, 2, 5, 4, 3, 0, 2, 4, 7, 5, 4, 3, 2, 0], bass: [0, 0, -2, 0, -5, -5, -2, -2], ambFreq: 680, ambQ: 1.2 },
  // 2: Sunset Temple — Warm golden G Lydian harp
  { bpm: 112, root: 196.0, scale: [0, 2, 4, 6, 7, 9, 11, 12], wave: 'sine', bassWave: 'sine',
    melody: [0, 2, 4, 7, 6, 4, 2, 4, 5, 7, 6, 4, 2, 1, 0, -1], bass: [0, -1, 4, -1, 2, -1, -5, -1], ambFreq: 320, ambQ: 0.9 },
  // 3: Desert Dunes — Exotic Hijaz plucked groove
  { bpm: 120, root: 220.0, scale: [0, 1, 4, 5, 7, 8, 11, 12], wave: 'sawtooth', bassWave: 'triangle',
    melody: [0, 1, 4, 5, 4, 1, 2, 0, 4, 5, 7, 5, 4, 1, 0, -1], bass: [0, -1, 0, 0, -5, -1, -4, -1], ambFreq: 520, ambQ: 1.8 },
  // 4: Skull Island — Playful pirate shanty A minor
  { bpm: 124, root: 220.0, scale: [0, 2, 3, 5, 7, 8, 10, 12], wave: 'triangle', bassWave: 'sawtooth',
    melody: [0, 2, 3, 4, 3, 2, 0, -1, 4, 5, 7, 4, 3, 2, 1, 0], bass: [0, -1, -5, -1, -4, -1, -5, -2], ambFreq: 280, ambQ: 1.1 },
  // 5: Shanghai Bund — Smooth riverfront jazz-pop Eb major 9
  { bpm: 122, root: 311.13, scale: [0, 2, 4, 7, 9, 11, 12, 14], wave: 'sine', bassWave: 'triangle',
    melody: [0, 2, 4, 6, 5, 4, 2, 4, 3, 4, 6, 7, 5, 4, 2, 0], bass: [0, -1, 2, -1, -3, -1, -5, -2], ambFreq: 420, ambQ: 0.8 },
  // 6: Tokyo Blossom — Sparkling Yo-scale koto Shibuya pop
  { bpm: 128, root: 293.66, scale: [0, 2, 5, 7, 9, 12, 14, 17], wave: 'triangle', bassWave: 'sine',
    melody: [0, 2, 3, 5, 4, 3, 2, 1, 2, 4, 5, 7, 5, 4, 3, 2], bass: [0, 0, 2, 2, 3, 3, 2, 0], ambFreq: 560, ambQ: 0.9 },
  // 7: Paris Seine — Charming sunlit musette F major
  { bpm: 120, root: 261.63, scale: [0, 2, 4, 5, 7, 9, 11, 12], wave: 'triangle', bassWave: 'sine',
    melody: [4, 2, 0, 2, 4, 5, 4, 2, 5, 4, 2, 4, 7, 5, 4, 2], bass: [0, 4, 0, 4, -3, 2, -5, 2], ambFreq: 460, ambQ: 0.8 },
  // 8: London Thames — Bright indie chime E major
  { bpm: 124, root: 329.63, scale: [0, 2, 4, 5, 7, 9, 11, 12], wave: 'triangle', bassWave: 'triangle',
    melody: [0, 4, 2, 4, 5, 4, 2, 0, 2, 5, 4, 2, 4, 7, 5, 4], bass: [0, -1, -3, -1, -5, -1, -7, -1], ambFreq: 760, ambQ: 0.6 },
  // 9: New York Liberty — Upbeat metropolitan funk-pop Bb major
  { bpm: 128, root: 233.08, scale: [0, 2, 4, 5, 7, 9, 10, 12], wave: 'sawtooth', bassWave: 'triangle',
    melody: [0, 0, 2, 4, -1, 4, 5, 7, 6, 4, 2, 4, 5, 4, 2, 0], bass: [0, 0, 3, 0, 5, 0, 3, 2], ambFreq: 440, ambQ: 0.9 },
  // 10: Sydney Harbour — Breezy sunlit coastal synth-pop D major
  { bpm: 126, root: 293.66, scale: [0, 2, 4, 7, 9, 12, 14, 16], wave: 'triangle', bassWave: 'sine',
    melody: [0, 2, 4, 5, 7, 5, 4, 2, 4, 5, 7, 5, 4, 2, 1, 2], bass: [0, -1, 4, -1, 2, -1, -3, -1], ambFreq: 400, ambQ: 0.7 },
  // 11: Dubai Skyline — Glittering skyline arpeggio A Lydian
  { bpm: 130, root: 220.0, scale: [0, 2, 4, 6, 7, 9, 11, 12], wave: 'sawtooth', bassWave: 'sine',
    melody: [0, 2, 4, 7, 6, 7, 4, 2, 0, 3, 6, 7, 6, 4, 3, 2], bass: [0, 0, 4, 4, 2, 2, -3, -1], ambFreq: 480, ambQ: 1.0 },
];

const semi = (base, semitones) => base * Math.pow(2, semitones / 12);

export function createNoiseBuffer(audio, duration = 2) {
  const length = Math.floor(audio.sampleRate * duration);
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    // Soft pink-tinted noise for warm wind & surf
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.950 * b2 + white * 0.048;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.09) * 1.8));
  }
  return buffer;
}

export function createSoundBgm() {
  let audio = null, bgmGain = null, bgmFilter = null;
  let noiseBuf = null, ambSource = null, ambFilter = null, ambGain = null;
  let boostSource = null, boostFilter = null, boostGain = null;
  let timer = null, stepIndex = 0, nextNoteTime = 0;
  let active = false, themeIndex = 0, boosting = false, disposed = false;

  function init(ctx, master) {
    if (audio || disposed) return;
    audio = ctx;
    noiseBuf = createNoiseBuffer(audio, 2.2);

    bgmFilter = audio.createBiquadFilter();
    bgmFilter.type = 'lowpass';
    bgmFilter.frequency.setValueAtTime(1900, audio.currentTime);
    bgmFilter.Q.setValueAtTime(0.6, audio.currentTime);

    bgmGain = audio.createGain();
    bgmGain.gain.setValueAtTime(0.0001, audio.currentTime);
    bgmFilter.connect(bgmGain);
    bgmGain.connect(master);

    // Subtle biome ambient air / surf bed
    ambSource = audio.createBufferSource();
    ambSource.buffer = noiseBuf;
    ambSource.loop = true;
    ambFilter = audio.createBiquadFilter();
    ambFilter.type = 'bandpass';
    ambFilter.frequency.setValueAtTime(420, audio.currentTime);
    ambFilter.Q.setValueAtTime(0.8, audio.currentTime);
    ambGain = audio.createGain();
    ambGain.gain.setValueAtTime(0.0001, audio.currentTime);
    ambSource.connect(ambFilter);
    ambFilter.connect(ambGain);
    ambGain.connect(master);
    ambSource.start();

    // Dynamic continuous wind-rush bed when boosting
    boostSource = audio.createBufferSource();
    boostSource.buffer = noiseBuf;
    boostSource.loop = true;
    boostFilter = audio.createBiquadFilter();
    boostFilter.type = 'bandpass';
    boostFilter.frequency.setValueAtTime(980, audio.currentTime);
    boostFilter.Q.setValueAtTime(1.1, audio.currentTime);
    boostGain = audio.createGain();
    boostGain.gain.setValueAtTime(0.0001, audio.currentTime);
    boostSource.connect(boostFilter);
    boostFilter.connect(boostGain);
    boostGain.connect(master);
    boostSource.start();
  }

  function scheduleNote(time, step) {
    const track = BIOME_TRACKS[themeIndex % BIOME_TRACKS.length];
    const stepDur = 60 / track.bpm / 2; // eighth note

    // 1. Melodic lead pluck (every step except rests -1)
    const degree = track.melody[step % track.melody.length];
    if (degree >= 0) {
      const freq = semi(track.root * 2, track.scale[degree % track.scale.length] + (degree >= track.scale.length ? 12 : 0));
      const osc = audio.createOscillator();
      const env = audio.createGain();
      osc.type = track.wave;
      osc.frequency.setValueAtTime(freq, time);
      const peak = track.wave === 'sawtooth' ? 0.042 : 0.062;
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(peak, time + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, time + stepDur * 0.92);
      osc.connect(env);
      env.connect(bgmFilter);
      osc.start(time);
      osc.stop(time + stepDur + 0.03);

      // Sparkling octave shimmer during boost on offbeats
      if (boosting && step % 2 === 1) {
        const hi = audio.createOscillator();
        const hiEnv = audio.createGain();
        hi.type = 'sine';
        hi.frequency.setValueAtTime(freq * 2, time);
        hiEnv.gain.setValueAtTime(0.0001, time);
        hiEnv.gain.linearRampToValueAtTime(0.028, time + 0.008);
        hiEnv.gain.exponentialRampToValueAtTime(0.0001, time + stepDur * 0.65);
        hi.connect(hiEnv);
        hiEnv.connect(bgmFilter);
        hi.start(time);
        hi.stop(time + stepDur * 0.72);
      }
    }

    // 2. Warm bouncy bassline (every 2 steps)
    if (step % 2 === 0) {
      const bDeg = track.bass[(step / 2) % track.bass.length];
      if (bDeg !== -1) {
        const bFreq = semi(track.root * 0.5, bDeg);
        const osc = audio.createOscillator();
        const env = audio.createGain();
        osc.type = track.bassWave;
        osc.frequency.setValueAtTime(bFreq, time);
        env.gain.setValueAtTime(0.0001, time);
        env.gain.linearRampToValueAtTime(0.085, time + 0.015);
        env.gain.exponentialRampToValueAtTime(0.0001, time + stepDur * 1.75);
        osc.connect(env);
        env.connect(bgmFilter);
        osc.start(time);
        osc.stop(time + stepDur * 1.85);
      }
    }

    // 3. Soft warm chord pad on downbeat every 8 steps
    if (step % 8 === 0) {
      for (const offset of [0, 4, 7]) {
        const pFreq = semi(track.root, offset);
        const osc = audio.createOscillator();
        const env = audio.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(pFreq, time);
        env.gain.setValueAtTime(0.0001, time);
        env.gain.linearRampToValueAtTime(0.022, time + 0.14);
        env.gain.exponentialRampToValueAtTime(0.0001, time + stepDur * 7.6);
        osc.connect(env);
        env.connect(bgmFilter);
        osc.start(time);
        osc.stop(time + stepDur * 7.8);
      }
    }

    // 4. Crisp subtle percussion pulse (soft kick on 0/4, brushed shaker on offbeats)
    if (step % 4 === 0) {
      const kick = audio.createOscillator();
      const kEnv = audio.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(118, time);
      kick.frequency.exponentialRampToValueAtTime(44, time + 0.09);
      kEnv.gain.setValueAtTime(0.0001, time);
      kEnv.gain.linearRampToValueAtTime(boosting ? 0.095 : 0.068, time + 0.005);
      kEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
      kick.connect(kEnv);
      kEnv.connect(bgmGain);
      kick.start(time);
      kick.stop(time + 0.14);
    }
    if (step % 2 === 1 && noiseBuf) {
      const hat = audio.createBufferSource();
      hat.buffer = noiseBuf;
      const hFilt = audio.createBiquadFilter();
      hFilt.type = 'highpass';
      hFilt.frequency.setValueAtTime(5200, time);
      const hEnv = audio.createGain();
      hEnv.gain.setValueAtTime(0.0001, time);
      hEnv.gain.linearRampToValueAtTime(boosting ? 0.028 : 0.015, time + 0.003);
      hEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
      hat.connect(hFilt);
      hFilt.connect(hEnv);
      hEnv.connect(bgmGain);
      hat.start(time, (step * 0.11) % 1.2, 0.06);
    }
  }

  function tick() {
    if (!active || !audio || disposed || audio.state !== 'running') return;
    const track = BIOME_TRACKS[themeIndex % BIOME_TRACKS.length];
    const stepDur = 60 / (track.bpm * (boosting ? 1.07 : 1.0)) / 2;
    const ahead = audio.currentTime + 0.14;
    if (nextNoteTime < audio.currentTime - 0.1) nextNoteTime = audio.currentTime + 0.02;
    while (nextNoteTime < ahead) {
      scheduleNote(nextNoteTime, stepIndex++);
      nextNoteTime += stepDur;
    }
  }

  function sync(ctx, master, state) {
    if (disposed) return;
    const shouldPlay = state.mode === 'playing' && state.audible;
    themeIndex = state.themeIndex || 0;
    boosting = Boolean(state.boosting);

    if (shouldPlay && ctx && master) {
      init(ctx, master);
    }
    if (!audio || !bgmGain) return;

    const now = audio.currentTime;
    const track = BIOME_TRACKS[themeIndex % BIOME_TRACKS.length];

    if (shouldPlay) {
      if (!active) {
        active = true;
        nextNoteTime = now + 0.04;
        if (!timer) timer = setInterval(tick, 55);
      }
      bgmGain.gain.setTargetAtTime(0.56, now, 0.14);
      bgmFilter.frequency.setTargetAtTime(boosting ? 3200 : 1950, now, 0.18);
      ambFilter.frequency.setTargetAtTime(track.ambFreq, now, 0.25);
      ambFilter.Q.setTargetAtTime(track.ambQ, now, 0.25);
      ambGain.gain.setTargetAtTime(0.032, now, 0.25);
      boostGain.gain.setTargetAtTime(boosting ? 0.075 : 0.0001, now, 0.09);
      boostFilter.frequency.setTargetAtTime(boosting ? 1350 : 650, now, 0.12);
    } else {
      active = false;
      bgmGain.gain.setTargetAtTime(0.0001, now, 0.08);
      ambGain.gain.setTargetAtTime(0.0001, now, 0.08);
      boostGain.gain.setTargetAtTime(0.0001, now, 0.06);
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    active = false;
    if (timer) { clearInterval(timer); timer = null; }
    try { ambSource?.stop(); } catch {}
    try { boostSource?.stop(); } catch {}
    bgmFilter?.disconnect();
    bgmGain?.disconnect();
    ambFilter?.disconnect();
    ambGain?.disconnect();
    boostFilter?.disconnect();
    boostGain?.disconnect();
    audio = null;
  }

  return { sync, dispose, get noiseBuffer() { return noiseBuf; } };
}
