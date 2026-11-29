import * as T from 'three';

const WEATHER_PRESETS = {
  spray: { color: '#eefcff', size: 0.42, vx: -0.6, vy: 0.25, vz: 5.5, sway: 0.8, opacity: 0.58 },
  fireflies: { color: '#c4ff7a', size: 0.62, vx: 0.3, vy: 0.4, vz: 2.0, sway: 1.5, opacity: 0.85 },
  embers: { color: '#ffad54', size: 0.56, vx: -0.4, vy: 1.35, vz: 3.0, sway: 1.1, opacity: 0.82 },
  sand: { color: '#ffe0a6', size: 0.36, vx: -5.5, vy: -0.25, vz: 7.5, sway: 0.45, opacity: 0.55 },
  mist: { color: '#9cf2e6', size: 0.85, vx: 0.5, vy: 0.3, vz: 2.5, sway: 1.2, opacity: 0.46 },
  lanterns: { color: '#ffd07a', size: 0.62, vx: 0.2, vy: 0.65, vz: 2.2, sway: 0.9, opacity: 0.78 },
  sakura: { color: '#ffb8cf', size: 0.74, vx: -1.9, vy: -1.15, vz: 4.5, sway: 1.85, opacity: 0.9 },
  leaves: { color: '#f2b866', size: 0.58, vx: -1.3, vy: -0.85, vz: 3.8, sway: 1.4, opacity: 0.76 },
  rain: { color: '#d4ecff', size: 0.34, vx: -0.9, vy: -8.5, vz: 6.5, sway: 0.12, opacity: 0.52 },
  city: { color: '#ffe599', size: 0.52, vx: 0.2, vy: 0.35, vz: 3.2, sway: 0.8, opacity: 0.68 },
  gold: { color: '#ffe08a', size: 0.54, vx: -0.8, vy: 0.4, vz: 3.6, sway: 0.9, opacity: 0.72 },
};

// Biome-specific atmospheric particles (sakura petals, fireflies, embers, rain, sand, sea spray).
export function createWorldAtmosphere(scene, particleMap) {
  const count = 170;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const rx = ((i * 73.17) % 100) / 100;
    const ry = ((i * 37.91) % 100) / 100;
    const rz = ((i * 91.53) % 100) / 100;
    seeds[i3] = rx;
    seeds[i3 + 1] = ry;
    seeds[i3 + 2] = rz;
    positions[i3] = (rx - 0.5) * 44;
    positions[i3 + 1] = 0.6 + ry * 14;
    positions[i3 + 2] = 10 - rz * 95;
  }

  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3));

  const material = new T.PointsMaterial({
    color: '#eefcff',
    map: particleMap,
    size: 0.45,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    blending: T.AdditiveBlending,
    sizeAttenuation: true,
  });

  const points = new T.Points(geometry, material);
  points.name = 'ambient-weather';
  points.frustumCulled = false;
  scene.add(points);

  let preset = WEATHER_PRESETS.spray;
  let enabled = true;
  let darkMode = false;

  function setWeather(kind, dark = false) {
    preset = WEATHER_PRESETS[kind] || WEATHER_PRESETS.spray;
    darkMode = dark;
    material.color.set(preset.color);
    material.size = preset.size;
    material.opacity = dark ? Math.min(0.95, preset.opacity * 1.18) : preset.opacity;
    material.blending = (kind === 'sakura' || kind === 'leaves') && !dark ? T.NormalBlending : T.AdditiveBlending;
    material.needsUpdate = true;
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    points.visible = enabled;
  }

  function update(distance, time) {
    if (!enabled) return;
    const pos = geometry.attributes.position.array;
    const { vx, vy, vz, sway } = preset;
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const sx = seeds[i3], sy = seeds[i3 + 1], sz = seeds[i3 + 2];
      let x = (sx - 0.5) * 44 + time * vx + Math.sin(time * 1.4 + sy * 18.0) * sway;
      let y = 0.5 + sy * 14 + time * vy + Math.cos(time * 1.1 + sx * 14.0) * (sway * 0.35);
      let z = 12 - (((sz * 95 - distance * 0.65 - time * vz) % 95) + 95) % 95;

      // Wrap x and y smoothly into the camera corridor
      x = (((x + 22) % 44) + 44) % 44 - 22;
      y = (((y - 0.5) % 14.5) + 14.5) % 14.5 + 0.5;

      pos[i3] = x;
      pos[i3 + 1] = y;
      pos[i3 + 2] = z;
    }
    geometry.attributes.position.needsUpdate = true;
  }

  function dispose() {
    points.removeFromParent();
    geometry.dispose();
    material.dispose();
  }

  return { points, setWeather, setEnabled, update, dispose };
}
