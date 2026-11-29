import * as T from 'three';

const glowCache = new WeakMap();
function glow(obj, emissive, intensity = 0.75, roughness = 0.22) {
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

// Scattered natural route details outside the road railings (all using MeshStandardMaterial).
export function createSceneryProps({ box, orb, rod, mesh }) {
  function group(parent, name, position) {
    const g = new T.Group();
    g.name = name;
    g.position.set(...position);
    parent.add(g);
    return g;
  }

  function boat(parent, x, z, wreck = false) {
    const g = group(parent, wreck ? 'shipwreck' : 'moored-boat', [x, -2.05, z]);
    orb(wreck ? '#6c5140' : '#e2b374', [0, 0.14, 0], [1.5, 0.62, 3.6], g);
    box(wreck ? '#4a4339' : '#fff5de', [0, 0.46, 0], [2.15, 0.18, 5.4], g);
    for (const y of [-1.45, 1.45]) box('#d9ba82', [0, 0.72, y], [2.2, 0.16, 0.55], g);
    for (const side of [-1, 1]) {
      rod(wreck ? '#8a6246' : '#bf8456', [side * 1.15, 0.52, -2.15], [side * 1.15, 0.52, wreck ? 0.95 : 2.15], { radius: 0.12, parent: g });
    }
    rod('#765d45', [0, 0.5, 0], [wreck ? 0.65 : 0, 4.4, 0], { radius: 0.1, parent: g });
    if (wreck) {
      box('#4c4545', [0.95, 3.8, 0], [1.55, 0.9, 0.06], g);
      for (const sx of [0.35, 0.92]) mesh('cone', '#e3d9b8', { p: [sx, 3.8, 0.07], s: [0.13, 0.3, 0.05], parent: g });
      rod('#d8cda4', [0, 0.5, 2], [0.65, 4.4, 0], { radius: 0.025, parent: g });
      // Eerie glowing lantern on shipwreck stern
      glow(orb('#66f7dc', [0, 1.35, 2.35], [0.22, 0.28, 0.22], g), '#2ce6be', 1.15);
    } else {
      mesh('cone', '#fff5e0', { p: [0.68, 2.45, 0], s: [1.18, 3.4, 0.09], r: [0, 0, -0.18], parent: g });
      mesh('cone', '#ef7952', { p: [-0.36, 2.1, 0], s: [0.62, 2.4, 0.07], r: [0, 0, 0.14], parent: g });
      mesh('torus', '#ef7349', { p: [1.3, 0.68, 0.6], s: [0.48, 0.48, 0.48], r: [0, Math.PI / 2, 0], parent: g });
      glow(orb('#ffe499', [0, 4.45, 0], [0.16, 0.16, 0.16], g), '#ffc44d', 0.75);
    }
  }

  function dock(parent, i) {
    const g = group(parent, 'coastal-dock', [-10.2, -1.45, 4]);
    for (let j = 0; j < 8; j++) {
      box(j % 2 ? '#b88d5b' : '#cfa774', [0, 0.3, j * 0.7 - 2.5], [6.2, 0.22, 0.62], g);
    }
    for (const x of [-2.5, 2.5]) {
      for (const z of [-2.4, 2.4]) {
        rod('#856749', [x, -1, z], [x, 1.4, z], { radius: 0.16, parent: g });
        mesh('torus', '#dfd0a4', { p: [x, 0.92, z], s: [0.25, 0.25, 0.25], r: [Math.PI / 2, 0, 0], parent: g });
      }
    }
    // Warm glowing dock bollard lantern
    glow(orb('#ffe29c', [-2.5, 1.56, 2.4], [0.22, 0.28, 0.22], g), '#ffba42', 0.9);
    rod('#dfd0a4', [-2.5, 1.0, -2.4], [-2.5, 1.0, 2.4], { radius: 0.035, parent: g });
    boat(parent, -15.5, 4 + (i % 2));
  }

  function beach(parent, i) {
    const g = group(parent, 'beach-umbrella', [12.2, -1.45, 6]);
    rod('#b8956b', [0, 0, 0], [0, 3.9, 0], { radius: 0.09, parent: g });
    mesh('cone', i % 2 ? '#ef7f58' : '#3fb5a8', { p: [0, 3.7, 0], s: [2.8, 1.15, 2.8], parent: g });
    for (let j = 0; j < 6; j++) {
      const a = j * Math.PI / 3;
      rod('#fff5da', [0, 4.28, 0], [Math.cos(a) * 2.65, 3.14, Math.sin(a) * 2.65], { radius: 0.07, parent: g });
    }
    for (const x of [-1, 1]) {
      box('#fff4d6', [x, 0.4, 0.1], [0.76, 0.13, 2.45], g);
      const back = box(i % 2 ? '#ef926c' : '#58bfb3', [x, 0.88, -0.76], [0.72, 1.2, 0.11], g);
      back.rotation.x = -0.3;
      for (const z of [-0.8, 0.8]) box('#826d52', [x, 0.15, z], [0.65, 0.3, 0.09], g);
    }
    // Upright tropical surfboard + beach towel & ball
    const board = orb(i % 2 ? '#45bfb4' : '#f2c357', [-2.35, 1.35, -0.4], [0.36, 1.35, 0.09], g);
    board.rotation.z = 0.14;
    box('#e7b985', [2.05, 0.03, 1], [1.45, 0.05, 1.85], g);
    orb('#ef7e5c', [2.05, 0.28, 1], [0.27, 0.27, 0.27], g);
    // Cozy beach tiki torch
    rod('#7c5b3e', [2.8, 0, -0.6], [2.8, 2.1, -0.6], { radius: 0.06, parent: g });
    glow(mesh('ico', '#ffbe58', { p: [2.8, 2.35, -0.6], s: [0.16, 0.32, 0.16], parent: g }), '#ff9233', 0.95);
  }

  function fern(parent, x, z) {
    const g = group(parent, 'rainforest-fern', [x, -1.45, z]);
    orb('#467554', [0, -0.2, 0], [2.3, 0.48, 2.1], g);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI * 2 / 8;
      rod('#4b8f62', [0, 0, 0], [Math.sin(a) * 1.8, 1.55, Math.cos(a) * 1.8], { radius: 0.04, parent: g });
      const leaf = orb(i % 2 ? '#58a875' : '#2a7856', [Math.sin(a) * 1.05, 1.05, Math.cos(a) * 1.05], [0.42, 0.12, 1.72], g);
      leaf.rotation.set(-0.58, a, 0);
    }
    // Exotic scarlet tropical bloom at fern heart
    glow(orb('#ff745c', [0, 0.65, 0], [0.25, 0.22, 0.25], g), '#ff583d', 0.35);
  }

  function jungle(parent, i) {
    fern(parent, 9.2, 7);
    fern(parent, -11.2, -8);
    const g = group(parent, 'jungle-fallen-log', [13.2, -1.45, -5]);
    rod('#6e5137', [-2.5, 0.52, 0], [2.5, 0.52, 0], { radius: 0.56, parent: g });
    mesh('cylinder', '#caa878', { p: [-2.52, 0.52, 0], s: [0.48, 0.04, 0.48], r: [0, 0, Math.PI / 2], parent: g });
    // Glowing bioluminescent forest mushrooms
    for (let j = 0; j < 4; j++) {
      const mx = j * 0.85 - 1.25;
      rod('#f0dfad', [mx, 0.88, 0.15], [mx, 1.24 + (j % 2) * 0.18, 0.15], { radius: 0.07, parent: g });
      const cap = orb(j % 2 ? '#78f5c8' : '#ffab5e', [mx, 1.26 + (j % 2) * 0.18, 0.15], [0.34, 0.15, 0.3], g);
      glow(cap, j % 2 ? '#38e6ad' : '#ff8c38', 0.65);
    }
    if (i % 2 === 0) {
      const vines = group(parent, 'hanging-vines', [-12.2, -1.45, 1]);
      orb('#5c7e57', [0, -0.35, 0], [3.5, 0.35, 2.3], vines);
      rod('#6f593c', [-2.5, 0, 0], [-2.5, 6.5, 0], { radius: 0.24, parent: vines });
      rod('#6f593c', [-2.5, 6.3, 0], [2.5, 6.3, 0], { radius: 0.16, parent: vines });
      for (const vx of [-2, 0, 2]) {
        rod('#3e7849', [vx, 6.2, 0], [vx + 0.4, 3.0, 0.2], { radius: 0.045, parent: vines });
        for (const vy of [3.2, 4.2, 5.2]) {
          orb('#4e945d', [vx + 0.3, vy, 0.2], [0.28, 0.12, 0.5], vines);
        }
      }
    }
  }

  function templeDetail(parent, i) {
    const g = group(parent, 'temple-carved-shrine', [12.2, -1.45, 6]);
    for (let j = 0; j < 3; j++) {
      box(j % 2 ? '#c6a26d' : '#e0c290', [0, j * 0.32 + 0.16, 0], [4.5 - j * 0.72, 0.32, 3.7 - j * 0.52], g);
    }
    box('#b3956c', [0, 2.15, 0], [1.45, 2.55, 1.55], g);
    box('#e6c895', [0, 3.6, 0], [2.35, 0.42, 2.35], g);
    // Glowing golden sun emblem carved into shrine
    glow(orb('#ffd478', [0, 2.4, 0.8], [0.35, 0.35, 0.08], g), '#ff9c38', 0.8);
    box('#8c7456', [0, 1.75, 0.8], [0.68, 0.14, 0.07], g);
    for (const side of [-1, 1]) {
      mesh('cylinder', '#827055', { p: [side * 1.7, 1.4, 0], s: [0.36, 1.55, 0.36], parent: g });
      mesh('cone', '#d49654', { p: [side * 1.7, 2.25, 0], s: [0.58, 0.52, 0.58], r: [0, 0, Math.PI], parent: g });
      const flame = mesh('ico', '#ffcc66', { p: [side * 1.7, 2.75, 0], s: [0.26, 0.68, 0.26], parent: g });
      glow(flame, '#ff8f2b', 1.2, 0.15);
    }
    if (i % 2 === 0) {
      const flags = group(parent, 'temple-prayer-flags', [-10.8, -1.45, 7]);
      orb('#c5af88', [0, -0.35, 0], [3.1, 0.35, 2.1], flags);
      for (const x of [-2, 2]) rod('#8f6e4e', [x, 0, 0], [x, 3.8, 0], { radius: 0.085, parent: flags });
      rod('#dfb98c', [-2, 3.5, 0], [2, 3.5, 0], { radius: 0.028, parent: flags });
      const colors = ['#e26d4f', '#f0be54', '#4fa394', '#e88b5a', '#f5dca0'];
      for (let j = 0; j < 5; j++) {
        box(colors[j % colors.length], [j * 0.72 - 1.44, 3.1, 0], [0.5, 0.68, 0.06], flags);
      }
    }
  }

  function cactus(parent, i) {
    const g = group(parent, 'desert-spiny-cactus', [-12.2, -1.45, -4]);
    orb('#dfb775', [0, -0.45, 0], [4.7, 0.45, 4], g);
    rod('#4b7a4f', [0, 0, 0], [0, 5.5 + (i % 2), 0], { radius: 0.48, parent: g });
    orb('#689456', [0, 5.5 + (i % 2), 0], [0.48, 0.48, 0.48], g);
    for (const side of [-1, 1]) {
      const h = side === 1 ? 3.1 : 2.1;
      rod('#5c8654', [0, h, 0], [side * 1.65, h, 0], { radius: 0.3, parent: g });
      rod('#5c8654', [side * 1.65, h, 0], [side * 1.65, h + 1.75, 0], { radius: 0.3, parent: g });
      orb('#729a60', [side * 1.65, h + 1.75, 0], [0.3, 0.3, 0.3], g);
    }
    for (let j = 0; j < 5; j++) {
      for (const side of [-1, 1]) {
        rod('#ecd99d', [side * 0.38, 1 + j * 0.8, 0.26], [side * 0.66, 1.18 + j * 0.8, 0.34], { radius: 0.025, parent: g });
      }
    }
    glow(mesh('ico', '#ef7a6b', { p: [0, 5.9 + (i % 2), 0], s: [0.32, 0.24, 0.32], parent: g }), '#ff7866', 0.35);
  }

  function boots(parent) {
    const g = group(parent, 'lost-desert-boots', [8.4, -1.45, 8]);
    for (const x of [-0.4, 0.4]) {
      box('#574c40', [x, 0.1, 0.1], [0.55, 0.18, 1], g);
      box('#a8794d', [x, 0.55, -0.15], [0.5, 0.9, 0.55], g);
      orb('#ba925d', [x, 0.3, 0.26], [0.28, 0.23, 0.55], g);
      box('#674f3c', [x, 1.01, -0.15], [0.39, 0.05, 0.4], g);
      for (const y of [0.4, 0.58, 0.76]) box('#d5bd83', [x, y, 0.14], [0.3, 0.035, 0.045], g);
    }
  }

  function scorpion(parent) {
    const g = group(parent, 'desert-scorpion', [8.2, -1.45, -8]);
    orb('#765138', [0, 0.2, 0], [0.45, 0.23, 0.75], g);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        rod('#8b633e', [side * 0.25, 0.15, i * 0.35 - 0.25], [side * 0.9, 0.05, i * 0.5 - 0.4], { radius: 0.055, parent: g });
      }
      rod('#8b633e', [side * 0.25, 0.2, -0.4], [side * 0.65, 0.25, -1], { radius: 0.09, parent: g });
      orb('#765138', [side * 0.65, 0.25, -1.15], [0.19, 0.14, 0.26], g);
    }
    for (let i = 0; i < 4; i++) orb('#986c42', [0, 0.3 + i * 0.25, 0.6 + Math.sin(i * 0.8) * 0.45], [0.17 - i * 0.02, 0.2, 0.17], g);
    mesh('cone', '#624c37', { p: [0, 1.15, 0.55], s: [0.1, 0.45, 0.1], r: [Math.PI / 3, 0, 0], parent: g });
  }

  function treasure(parent) {
    const g = group(parent, 'pirate-treasure', [8.6, -1.45, 7]);
    box('#734c35', [0, 0.45, 0], [1.85, 0.92, 1.32], g);
    const lid = box('#966a40', [0, 1.22, -0.5], [1.85, 0.22, 1.32], g);
    lid.rotation.x = -0.72;
    for (const x of [-0.62, 0.62]) box('#d9a954', [x, 0.48, 0.68], [0.16, 0.96, 0.09], g);
    for (let i = 0; i < 6; i++) {
      const coin = orb('#ffd25c', [((i % 3) - 1) * 0.42, 0.9 + (i % 2) * 0.1, 0.15 + (i % 2) * 0.15], [0.24, 0.11, 0.24], g);
      glow(coin, '#ffba38', 0.75, 0.2);
    }
    glow(mesh('ico', '#5cf7dc', { p: [0, 1.12, 0.2], s: [0.2, 0.26, 0.2], parent: g }), '#2ae6c2', 1.1);
    for (const x of [-1.3, 1.4]) {
      rod('#dfd6b8', [x, 0.08, -0.5], [x + 0.3, 0.08, 1.1], { radius: 0.12, parent: g });
      orb('#e6ddbe', [x + 0.3, 0.08, 1.1], [0.2, 0.17, 0.17], g);
    }
  }

  function addNature(parent, id, i) {
    if (id === 'coast') {
      if (i % 2 === 0) dock(parent, i);
      else beach(parent, i);
    }
    if (id === 'jungle') jungle(parent, i);
    if (id === 'temple') templeDetail(parent, i);
    if (id === 'desert') {
      if (i % 2 === 0) cactus(parent, i);
      if (i % 3 === 0) boots(parent);
      if (i % 3 === 1) scorpion(parent);
      orb('#e5c68d', [9.5, -1.75, 8], [2.9, 0.3, 2.6], parent);
    }
    if (id === 'skull') {
      if (i % 2 === 0) boat(parent, -12.2, 5, true);
      else treasure(parent);
    }
  }

  return { addNature };
}
