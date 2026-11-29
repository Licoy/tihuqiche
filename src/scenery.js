import * as T from 'three';
import { LEVELS } from './levels.js';
import { createCityScenery } from './city-scenery.js';
import { createSceneryProps } from './scenery-props.js';
import { createSceneryLife } from './scenery-life.js';

const glowCache = new WeakMap();
function glow(obj, emissive, intensity = 0.65, roughness = 0.25) {
  const base = obj.material;
  let byBase = glowCache.get(base);
  if (!byBase) { byBase = new Map(); glowCache.set(base, byBase); }
  const key = `${emissive}|${intensity}|${roughness}`;
  let mat = byBase.get(key);
  if (!mat) {
    mat = base.clone();
    mat.emissive.set(emissive);
    mat.emissiveIntensity = intensity;
    mat.roughness = roughness;
    byBase.set(key, mat);
  }
  obj.material = mat;
  return obj;
}

export function createScenery({ scene, box, orb, rod, mesh }) {
  const cities = createCityScenery({ box, orb, rod, mesh });
  const props = createSceneryProps({ box, orb, rod, mesh });
  const life = createSceneryLife({ scene, box, orb, rod, mesh });

  function palm(parent, x, z, scale = 1, tropical = true) {
    const g = new T.Group();
    g.position.set(x, -1.2, z);
    g.scale.setScalar(scale);
    parent.add(g);
    orb(tropical ? '#ead8ab' : '#658b66', [0, -0.62, 0], [3.0, 0.78, 2.8], g);
    // Gracefully curved 3-segment trunk
    rod('#9f764b', [0, 0, 0], [0.22, 1.8, 0.04], { radius: 0.22, parent: g });
    rod('#ad8253', [0.22, 1.8, 0.04], [0.54, 3.6, 0.08], { radius: 0.19, parent: g });
    rod('#ba8f5d', [0.54, 3.6, 0.08], [0.72, 5.35, 0.1], { radius: 0.15, parent: g });
    for (let y = 0.9; y < 5.0; y += 0.75) {
      mesh('torus', '#88633d', { p: [y * 0.13, y, 0.02 * y], s: [0.2, 0.2, 0.2], r: [Math.PI / 2, 0, 0], parent: g });
    }
    // Lush double-tier arching palm fronds
    for (let j = 0; j < 7; j++) {
      const a = j * (Math.PI * 2) / 7;
      const frond = mesh('sphere', j % 2 ? '#3fa176' : '#267d59', {
        p: [0.72 + Math.sin(a) * 1.25, 5.22, 0.1 + Math.cos(a) * 1.25],
        s: [0.46, 0.14, 1.85],
        parent: g,
      });
      frond.rotation.set(0.28, a, 0);
      const tip = mesh('sphere', '#52b587', {
        p: [0.72 + Math.sin(a) * 2.15, 4.78, 0.1 + Math.cos(a) * 2.15],
        s: [0.34, 0.1, 1.15],
        parent: g,
      });
      tip.rotation.set(0.62, a, 0);
    }
    for (let i = 0; i < 3; i++) {
      orb('#825832', [0.68 + Math.cos(i * 2.1) * 0.26, 4.95, 0.1 + Math.sin(i * 2.1) * 0.26], [0.24, 0.24, 0.24], g);
    }
    return g;
  }

  function temple(parent, x, z, sunset = false) {
    const g = new T.Group();
    g.position.set(x, -1.45, z);
    parent.add(g);
    for (let j = 0; j < 4; j++) {
      box(j % 2 ? (sunset ? '#d1a874' : '#b7a982') : (sunset ? '#e4bf8d' : '#c9be97'), [0, j * 0.52, 0], [4.8 - j * 0.78, 0.55, 4.8 - j * 0.78], g);
    }
    for (const side of [-1, 1]) {
      box(sunset ? '#e6c696' : '#d2c8a2', [side * 0.9, 3.25, 0], [0.58, 2.9, 0.62], g);
      for (const y of [2.4, 3.3, 4.2]) {
        box(sunset ? '#ad7e52' : '#858262', [side * 0.9, y, 0.34], [0.64, 0.13, 0.08], g);
      }
    }
    // Tiered sanctuary roof eaves
    box(sunset ? '#b96945' : '#6c8a6b', [0, 4.75, 0], [3.5, 0.45, 2.0], g);
    box(sunset ? '#e6c999' : '#d9cfab', [0, 5.12, 0], [2.7, 0.36, 1.55], g);
    mesh('cone', sunset ? '#d9894c' : '#7ea076', { p: [0, 5.85, 0], s: [1.3, 1.25, 1.3], r: [0, Math.PI / 4, 0], parent: g });
    const gem = mesh('ico', sunset ? '#ffbe55' : '#5ef2d6', { p: [0, 3.45, 0], s: [0.46, 0.6, 0.46], parent: g });
    glow(gem, sunset ? '#ff9833' : '#2de0be', 0.95, 0.2);
    return g;
  }

  function cactus(parent, x, z) {
    const g = new T.Group();
    g.position.set(x, -1.3, z);
    parent.add(g);
    orb('#deb97a', [0, -0.3, 0], [2.4, 0.42, 2.2], g);
    rod('#4c7d52', [0, 0, 0], [0, 4.9, 0], { radius: 0.4, parent: g });
    orb('#5f915d', [0, 4.9, 0], [0.4, 0.4, 0.4], g);
    for (const side of [-1, 1]) {
      const h = side > 0 ? 2.5 : 1.9;
      rod('#578859', [0, h, 0], [side * 1.35, h, 0], { radius: 0.27, parent: g });
      rod('#578859', [side * 1.35, h, 0], [side * 1.35, h + 1.55, 0], { radius: 0.27, parent: g });
      orb('#689a64', [side * 1.35, h + 1.55, 0], [0.27, 0.27, 0.27], g);
    }
    const bloom = mesh('ico', '#f0786c', { p: [0, 5.32, 0], s: [0.28, 0.22, 0.28], parent: g });
    glow(bloom, '#ff7d6b', 0.3, 0.35);
  }

  function skull(parent, x, z) {
    const g = new T.Group();
    g.position.set(x, 0.7, z);
    parent.add(g);
    // Craggy dark rock pedestal
    mesh('ico', '#45545e', { p: [0, -2.0, -0.2], s: [3.2, 2.2, 2.6], parent: g });
    orb('#dfdcc4', [0, 1.05, 0], [2.55, 2.15, 1.75], g);
    // Glowing eerie emerald-cyan eye sockets
    for (const side of [-1, 1]) {
      orb('#22303c', [side * 0.95, 1.4, 1.45], [0.68, 0.72, 0.3], g);
      const ember = orb('#64f7df', [side * 0.95, 1.42, 1.62], [0.24, 0.26, 0.14], g);
      glow(ember, '#2ae8cc', 1.15, 0.15);
    }
    mesh('cone', '#22303c', { p: [0, 0.45, 1.66], s: [0.36, 0.56, 0.18], r: [0, 0, Math.PI], parent: g });
    for (let i = 0; i < 5; i++) box('#dfdcc4', [(i - 2) * 0.55, -0.65, 1.0], [0.43, 0.72, 0.65], g);
    rod('#8f8b7c', [-1.2, 2.2, 1.15], [-0.5, 1.8, 1.55], { radius: 0.04, parent: g });
    rod('#8f8b7c', [-0.5, 1.8, 1.55], [-0.7, 1.35, 1.6], { radius: 0.04, parent: g });
    for (const side of [-1, 1]) {
      rod('#dfdcc4', [-2.1, -1.75, side * 0.65], [2.1, -1.75, -side * 0.65], { radius: 0.2, parent: g });
    }
  }

  function bundBuilding(parent, x, z, i) {
    const g = new T.Group();
    g.position.set(x, -1.4, z);
    parent.add(g);
    const height = 5.5 + (i % 4) * 1.75;
    box(i % 2 ? '#c4b498' : '#bfa795', [0, height / 2, 0], [4.2, height, 4.2], g);
    // Heritage limestone cornice & Art-Deco crown
    box('#e8d5b7', [0, height, 0], [4.75, 0.45, 4.75], g);
    box('#917c69', [0, height + 0.35, 0], [3.6, 0.28, 3.6], g);
    box('#465452', [0, 1.05, 2.13], [0.95, 2.05, 0.14], g);
    for (const colX of [-1.95, 1.95]) {
      box('#e3cfa9', [colX, height / 2, 2.18], [0.22, height, 0.2], g);
    }
    // Warm illuminated Bund windows
    for (let y = 1.2; y < height - 0.5; y += 1.45) {
      for (const offset of [-1.25, 0, 1.25]) {
        const win = box('#ffdc94', [offset, y, 2.13], [0.62, 0.78, 0.06], g);
        glow(win, '#ffaa44', (i + Math.round(y)) % 3 === 0 ? 0.55 : 0.28, 0.2);
      }
    }
    if (i % 3 === 0) {
      mesh('cone', '#4f6b70', { p: [0, height + 1.35, 0], s: [2.1, 2.1, 2.1], parent: g });
      glow(orb('#ffe29c', [0, height + 2.55, 0], [0.24, 0.24, 0.24], g), '#ffbe55', 0.8);
    }
    // Ornate riverside Bund streetlamp
    const lx = x > 0 ? -3.0 : 3.0;
    rod('#3c5257', [lx, 0, 1.1], [lx, 6.2, 1.1], { radius: 0.09, parent: g });
    orb('#3c5257', [lx, 0.25, 1.1], [0.26, 0.4, 0.26], g);
    const globe = orb('#ffe6a8', [lx, 6.35, 1.1], [0.38, 0.48, 0.38], g);
    glow(globe, '#ffbf54', 0.85, 0.18);
  }

  const decor = [];
  for (let i = 0; i < 11; i++) {
    const segment = new T.Group();
    segment.position.z = -i * 25 + 15;
    scene.add(segment);
    const themes = LEVELS.map(level => {
      const g = new T.Group();
      g.name = level.id;
      segment.add(g);
      return g;
    });

    // Natural themes 0..2 (Coral Coast, Jungle Ruins, Sunset Temple)
    for (let theme = 0; theme < 3; theme++) {
      const g = themes[theme];
      palm(g, 8.2 + (i % 3) * 2.1, 0, 0.86 + (i % 3) * 0.14, theme !== 1);
      if (i % 2 === 0) palm(g, -10.5 - (i % 3), 8, 0.9, theme !== 1);
      mesh('ico', theme === 2 ? '#c49679' : theme === 1 ? '#5e8f6b' : '#8ec4a8', {
        p: [-17 - (i % 4) * 4, -1.2, -4],
        s: [4.5 + (i % 3), 2.5 + (i % 2), 3.8],
        parent: g,
      });
      orb(theme === 2 ? '#cc946e' : '#6fb28f', [18.5, -0.5, 6], [4.6, 1.65, 4.2], g);
      mesh('ico', theme === 2 ? '#9c6e58' : '#3a7d64', { p: [7.4, -0.1, -8], s: [1.45, 1.15, 1.5], parent: g });
      if (theme === 1) {
        palm(g, -8.2, 0, 1.48, false);
        // Glowing jungle rune totem
        if (i % 2 === 1) {
          box('#6c7f67', [14, 0.2, -9], [1.1, 3.2, 1.1], g);
          glow(mesh('ico', '#66f7dc', { p: [14, 2.2, -9], s: [0.35, 0.52, 0.35], parent: g }), '#2ee6c5', 0.85);
        }
      }
      if (theme > 0 && i % 3 === 0) temple(g, -12.5, -5, theme === 2);
    }

    // Desert (3)
    cactus(themes[3], 8.2 + (i % 3) * 2, 0);
    mesh('ico', '#c79558', { p: [-16, -0.8, -4], s: [6.5, 3.2 + (i % 3), 8.2], parent: themes[3] });
    orb('#e5c07d', [19, -1.35, 6], [9.0, 3.2, 10.5], themes[3]);
    if (i % 3 === 2) {
      // Sandstone desert obelisk & caravan lantern
      box('#d8b177', [-11.5, 1.6, 4], [1.2, 5.8, 1.2], themes[3]);
      mesh('cone', '#ebd09a', { p: [-11.5, 5.05, 4], s: [0.88, 1.2, 0.88], r: [0, Math.PI / 4, 0], parent: themes[3] });
      glow(orb('#ffcf6b', [-11.5, 3.5, 4.65], [0.22, 0.22, 0.12], themes[3]), '#ffaa38', 0.75);
    }

    // Skull Island (4)
    skull(themes[4], i % 2 ? -10.5 : 11.2, -2);
    mesh('ico', '#4e5e69', { p: [-19, -0.7, -7], s: [5.5, 5.5 + (i % 3), 6.2], parent: themes[4] });
    rod('#5f574b', [8.2, -1, 4], [8.2, 5.2, 4], { radius: 0.18, parent: themes[4] });
    rod('#5f574b', [8.2, 3.4, 4], [10.3, 4.3, 4], { radius: 0.12, parent: themes[4] });
    // Glowing pirate harbor witch-lantern hanging from post
    rod('#444038', [10.1, 4.2, 4], [10.1, 3.3, 4], { radius: 0.03, parent: themes[4] });
    glow(orb('#6effd8', [10.1, 3.05, 4], [0.28, 0.38, 0.28], themes[4]), '#2ce6b8', 1.15, 0.15);

    // Shanghai Bund (5)
    bundBuilding(themes[5], 9.4, 0, i);
    bundBuilding(themes[5], -11.4, -7, i + 1);

    for (let theme = 0; theme < 5; theme++) props.addNature(themes[theme], LEVELS[theme].id, i);
    for (let theme = 6; theme < LEVELS.length; theme++) cities.roadside(themes[theme], LEVELS[theme].id, i);
    for (let theme = 5; theme < LEVELS.length; theme++) life.addCity(themes[theme], theme, i);

    segment.userData.themes = themes;
    decor.push(segment);
  }

  // City Skylines (5..11)
  const skyline = new T.Group();
  skyline.name = 'city-skyline';
  scene.add(skyline);
  const skylineThemes = LEVELS.map(level => {
    const g = new T.Group();
    g.name = level.id;
    skyline.add(g);
    return g;
  });

  // Enhanced Shanghai Lujiazui & Oriental Pearl Skyline (5)
  const shanghai = skylineThemes[5];
  for (let i = 0; i < 9; i++) {
    const bx = -48 + i * 12.5;
    const bh = 12 + (i % 4) * 6.5;
    box(i % 2 ? '#6e8494' : '#7f939e', [bx, bh / 2 - 2, -172], [6.8, bh, 7.5], shanghai);
    // Glowing architectural neon strips on Lujiazui towers
    const strip = box('#ffd68a', [bx, bh / 2 - 1.5, -168.1], [0.35, bh * 0.72, 0.15], shanghai);
    glow(strip, i % 2 ? '#ffaa55' : '#6be3ff', 0.7, 0.2);
  }
  // SWFC "bottle opener" silhouette + Shanghai Tower spire
  box('#6a8296', [28, 18, -165], [7, 40, 6.5], shanghai);
  glow(box('#80e8ff', [28, 33, -161.6], [4.2, 4.2, 0.2], shanghai), '#54dbff', 0.85);
  box('#7892a6', [42, 22, -168], [6.5, 48, 6.5], shanghai);
  glow(rod('#ffd07a', [42, 0, -164.5], [42, 45, -164.5], { radius: 0.22, parent: shanghai }), '#ffbb4d', 0.8);

  // Oriental Pearl Tower
  rod('#a8b6ba', [4, -2, -160], [4, 38, -160], { radius: 0.6, parent: shanghai });
  for (const y of [12, 26]) {
    const sphere = orb('#d46c86', [4, y, -160], [3.6, 3.6, 3.6], shanghai);
    glow(sphere, '#ff5e8a', 0.78, 0.2);
    const ring = mesh('torus', '#ffd0d8', { p: [4, y, -160], s: [3.75, 3.75, 3.75], r: [Math.PI / 2, 0, 0], parent: shanghai });
    glow(ring, '#ffa8c0', 0.65, 0.2);
  }
  glow(orb('#ff7096', [4, 33.5, -160], [1.45, 1.45, 1.45], shanghai), '#ff4f7d', 0.95);
  for (const x of [-1, 1]) {
    rod('#b4c2be', [4 + x * 5.2, -1, -160], [4, 13.5, -160], { radius: 0.72, parent: shanghai });
  }

  for (let theme = 6; theme < LEVELS.length; theme++) {
    cities.skyline(skylineThemes[theme], LEVELS[theme].id);
  }
  skyline.userData.themes = skylineThemes;

  return { decor, skyline, life };
}
