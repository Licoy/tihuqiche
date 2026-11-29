import * as T from 'three';
import { LEVELS } from './levels.js';

function createSailGeometry() {
  const vertices = [-0.55, 1, -0.1], indices = [], segments = 10, rows = 5;
  for (let row = 1; row <= rows; row++) {
    const t = row / rows;
    for (let i = 0; i <= segments; i++) {
      const angle = i * Math.PI / segments;
      vertices.push(-0.55 * (1 - t) + Math.cos(angle) * t, 1 - t + Math.sin(t * Math.PI) * 0.14, -0.1 + Math.sin(angle) * 0.9 * t);
    }
  }
  for (let i = 0; i < segments; i++) indices.push(0, i + 1, i + 2);
  for (let row = 0; row < rows - 1; row++) {
    for (let i = 0; i < segments; i++) {
      const a = 1 + row * (segments + 1) + i, b = a + segments + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.name = 'pointed-city-sail';
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const glowCache = new WeakMap();
function glow(obj, emissive, intensity = 0.65, roughness = 0.22) {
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

// Static city landmarks & roadside scenery (all meshes use MeshStandardMaterial).
export function createCityScenery({ box, orb, rod, mesh }) {
  const roofGeometry = new T.CylinderGeometry(0.62, 1, 1, 4);

  function tokyo(g) {
    g.name = 'tokyo-tower';
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) {
        rod('#e64b3c', [x * 5.2, 0, z * 4.2], [x * 1.25, 20.5, z], { radius: 0.46, parent: g });
        rod('#fff2dc', [x * 1.25, 20.5, z], [0, 32, 0], { radius: 0.24, parent: g });
      }
    }
    for (let y = 4; y < 22; y += 4) {
      const width = 5.2 - y * 0.175;
      box(y % 8 ? '#fff0d6' : '#e64b3c', [0, y, 0], [width * 2, 0.68, width * 1.6], g);
      for (const side of [-1, 1]) {
        rod('#e64b3c', [-width, y, side * width * 0.8], [width - 0.65, y + 4, side * (width - 0.65) * 0.8], { radius: 0.16, parent: g });
      }
    }
    // Illuminated main & upper observation decks
    box('#e64b3c', [0, 15, 0], [7.2, 2.2, 5.8], g);
    glow(box('#fff2cf', [0, 15.2, 2.95], [6.0, 0.9, 0.16], g), '#ffbe6b', 0.78);
    for (const x of [-2.2, -1.1, 0, 1.1, 2.2]) glow(box('#ffd58a', [x, 15.2, 3.08], [0.65, 0.52, 0.08], g), '#ffaa44', 0.85);
    box('#fff0d6', [0, 23.8, 0], [3.4, 1.4, 3.0], g);
    glow(box('#ffe4a8', [0, 23.8, 1.56], [2.6, 0.6, 0.1], g), '#ffb85c', 0.85);
    box('#f8e0be', [0, 6.8, 0], [9.2, 0.38, 6.8], g);
    rod('#e64b3c', [0, 27, 0], [0, 36, 0], { radius: 0.16, parent: g });
    glow(orb('#ff6859', [0, 36.2, 0], [0.42, 0.42, 0.42], g), '#ff3b2e', 1.25);
  }

  function paris(g) {
    g.name = 'eiffel-tower';
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) {
        rod('#8c7157', [x * 6.2, 0, z * 4.2], [x * 2.75, 10.2, z * 1.9], { radius: 0.56, parent: g });
        rod('#997c5f', [x * 2.75, 10.2, z * 1.9], [x * 1.12, 20.5, z * 0.8], { radius: 0.36, parent: g });
        rod('#a6886a', [x * 1.12, 20.5, z * 0.8], [0, 30.8, 0], { radius: 0.22, parent: g });
      }
    }
    for (const [y, width] of [[9.2, 8.2], [18.4, 4.7], [27.4, 2.2]]) {
      box('#bfa073', [0, y, 0], [width, 0.85, width * 0.72], g);
      glow(box('#ffe39c', [0, y + 0.1, width * 0.38], [width * 0.85, 0.25, 0.12], g), '#ffc25c', 0.75);
    }
    for (let y = 10; y < 26; y += 3) {
      const width = 3.4 - y * 0.1;
      for (const side of [-1, 1]) {
        rod('#8c7157', [-width, y, side * width * 0.7], [width - 0.3, y + 3, side * (width - 0.3) * 0.7], { radius: 0.12, parent: g });
      }
    }
    rod('#a6886a', [0, 29.5, 0], [0, 34.2, 0], { radius: 0.14, parent: g });
    glow(orb('#ffe89e', [0, 34.4, 0], [0.55, 0.55, 0.55], g), '#ffcc55', 1.35);
    mesh('torus', '#a88a64', { p: [0, 3.4, 2.15], s: [3.5, 2.8, 0.72], parent: g });
    box('#8c7157', [0, 0.35, 0], [13.2, 0.72, 9.2], g);
  }

  function london(g) {
    g.name = 'big-ben';
    box('#bda57c', [0, 11, 0], [5.2, 22, 5.2], g);
    for (const x of [-2.35, 2.35]) box('#e2c99c', [x, 11, 2.7], [0.46, 22, 0.52], g);
    for (let y = 3; y < 18; y += 3) {
      for (const x of [-1.15, 1.15]) {
        glow(box('#ffe2a0', [x, y, 2.66], [0.52, 1.65, 0.12], g), '#ffba52', 0.42);
      }
    }
    box('#e2c99c', [0, 20, 0], [6.4, 4.7, 6.4], g);
    const clock = mesh('cylinder', '#fff5d4', { p: [0, 20, 3.3], s: [1.8, 0.14, 1.8], r: [Math.PI / 2, 0, 0], parent: g });
    clock.name = 'clock-face';
    glow(clock, '#ffd878', 0.85, 0.2);
    rod('#3c4647', [0, 20, 3.42], [0, 21.3, 3.42], { radius: 0.085, parent: g });
    rod('#3c4647', [0, 20, 3.42], [1.05, 19.45, 3.42], { radius: 0.085, parent: g });
    mesh('torus', '#d9bd7e', { p: [0, 20, 3.4], s: [1.86, 1.86, 0.52], parent: g });
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      rod('#69604d', [Math.sin(angle) * 1.32, 20 + Math.cos(angle) * 1.32, 3.42], [Math.sin(angle) * 1.56, 20 + Math.cos(angle) * 1.56, 3.42], { radius: 0.04, parent: g });
    }
    mesh('cone', '#4e6f6e', { p: [0, 26.2, 0], s: [4.2, 7.2, 4.2], r: [0, Math.PI / 4, 0], parent: g });
    rod('#e0c072', [0, 28, 0], [0, 32.5, 0], { radius: 0.18, parent: g });
    glow(orb('#ffe599', [0, 32.7, 0], [0.34, 0.34, 0.34], g), '#ffc44d', 1.0);
  }

  function newyork(g) {
    g.name = 'statue-of-liberty';
    box('#bca58b', [0, 3, 0], [7.2, 6, 6.2], g);
    box('#d0bd9b', [0, 6.1, 0], [8.2, 1.05, 7.2], g);
    box('#bda887', [0, 0.3, 0], [9.2, 0.65, 8.2], g);
    for (const x of [-2.2, 0, 2.2]) box('#847b69', [x, 3, 3.15], [0.82, 2.65, 0.1], g);
    mesh('cone', '#6aa89b', { p: [0, 12.2, 0], s: [3.25, 12.2, 2.85], parent: g });
    orb('#6aa89b', [0, 19.2, 0], [1.58, 2.05, 1.38], g);
    for (let i = 0; i < 7; i++) {
      const angle = (i - 3) * 0.4;
      rod('#78b8aa', [Math.sin(angle), 20.2, 0.3], [Math.sin(angle) * 2.9, 20.2 + Math.cos(angle) * 2.1, 0.3], { radius: 0.13, parent: g });
    }
    rod('#6aa89b', [1.2, 16.2, 0], [4.0, 24.2, 0], { radius: 0.65, parent: g });
    rod('#6aa89b', [-1.2, 16.2, 0], [-2.1, 12.2, 1], { radius: 0.65, parent: g });
    box('#518a80', [-1.8, 12.2, 1.5], [2.2, 3.2, 0.6], g);
    for (const x of [-1.4, -0.6, 0.3, 1.1]) {
      rod('#528d80', [x * 1.5, 6.8, 1.4], [x * 0.65, 15.3, 1], { radius: 0.1, parent: g });
    }
    box('#cf9f55', [4, 24.7, 0], [2.25, 1.05, 2.25], g);
    const flame = orb('#ffdb78', [4, 26.3, 0], [0.95, 1.65, 0.95], g);
    glow(flame, '#ffaa33', 1.25, 0.12);
  }

  const sailGeometry = createSailGeometry();
  function sydney(g) {
    g.name = 'sydney-opera-house';
    box('#cba880', [0, 1, 0], [22.4, 2.1, 11.2], g);
    for (let j = 0; j < 3; j++) box('#dbc29b', [0, 0.2 + j * 0.36, 6.2 - j * 0.45], [23.2 - j * 0.5, 0.36, 0.9], g);
    for (let i = 0; i < 5; i++) {
      const height = 7.4 + (2 - Math.abs(i - 2)) * 3.1;
      const sail = mesh(sailGeometry, i % 2 ? '#fffaf0' : '#ecefe6', {
        p: [(i - 2) * 3.55, 2.05, i % 2 ? -1.5 : 1.0],
        s: [4.6, height, 6.1],
        parent: g,
      });
      sail.material = sail.material.clone();
      sail.material.side = T.DoubleSide;
      sail.material.roughness = 0.32;
      sail.material.metalness = 0.08;
      // Warm illuminated glass foyer beneath each white sail
      const foyer = box('#ffe0a0', [(i - 2) * 3.55, 2.85, 4.05], [2.85, 1.55, 0.22], g);
      glow(foyer, '#ffbe66', 0.65, 0.2);
      for (const x of [-0.85, 0, 0.85]) box('#d8dac6', [(i - 2) * 3.55 + x, 2.85, 4.2], [0.06, 1.55, 0.08], g);
    }
  }

  function dubai(g) {
    g.name = 'burj-khalifa';
    for (let i = 0; i < 7; i++) {
      const width = 8 - i;
      const tier = box(i % 2 ? '#8eb4c2' : '#b2cdd4', [(i % 2) * 0.7, 2.5 + i * 5, 0], [width, 5.2, width * 0.75], g);
      tier.material = tier.material.clone();
      tier.material.roughness = 0.28;
      tier.material.metalness = 0.35;
      const band = box('#e5edf0', [(i % 2) * 0.7, 5 + i * 5, 0], [width + 0.28, 0.36, width * 0.75 + 0.28], g);
      glow(band, '#a6ecff', 0.48, 0.2);
      for (const x of [-0.3, 0.3]) {
        box('#5b8496', [(i % 2) * 0.7 + x * width, 2.5 + i * 5, width * 0.375 + 0.04], [0.16, 4.7, 0.08], g);
      }
    }
    rod('#e5ecea', [0, 34, 0], [0, 45, 0], { radius: 0.2, parent: g });
    glow(orb('#ffe699', [0, 44.8, 0], [0.35, 0.35, 0.35], g), '#ffc44d', 1.15);

    // Burj Al Arab sail hotel beside Burj Khalifa
    box('#d8c29e', [13, 0.5, 0], [9, 1, 9], g);
    const sail = mesh(sailGeometry, '#fff6e6', { p: [11, 1, 0], s: [6, 19, 4], r: [0, 0, -0.13], parent: g });
    sail.material = sail.material.clone();
    sail.material.side = T.DoubleSide;
    sail.material.roughness = 0.3;
    rod('#bad0d8', [11, 1, 0], [11, 23, 0], { radius: 0.3, parent: g });
    for (const y of [4, 7, 10, 13]) {
      glow(box('#80d4e0', [12.5, y, 1.4], [3.6, 0.2, 0.22], g), '#4fd4eb', 0.65);
    }
    mesh('cylinder', '#d2dfd4', { p: [10.2, 18, 1], s: [2, 0.22, 2], parent: g });
  }

  function parkedVehicle(g, id, x) {
    const bus = id === 'london', height = bus ? 3.7 : 1.6;
    const platform = box(LEVELS.find(level => level.id === id).ground, [x, -1.9, 0], [4.4, 0.9, 8], g);
    platform.name = 'vehicle-platform';
    const vehicle = new T.Group();
    vehicle.name = bus ? 'roadside-bus' : 'roadside-taxi';
    g.add(vehicle);
    box(bus ? '#d43d3d' : '#f2bd3a', [x, height / 2, 0], [2.8, height, 6], vehicle);
    for (const y of bus ? [1.4, 2.9] : [1.25]) {
      const frontWin = box('#9ad0db', [x, y, 3.04], [2.3, 0.7, 0.1], vehicle);
      glow(frontWin, '#ffe4a8', 0.22, 0.15);
      for (const z of [-1.9, 0, 1.9]) {
        const sideWin = box('#9ad0db', [x - Math.sign(x) * 1.43, y, z], [0.1, 0.7, 1.1], vehicle);
        glow(sideWin, '#ffe4a8', 0.28, 0.15);
      }
    }
    for (const z of [-1.8, 1.8]) {
      for (const side of [-1, 1]) {
        mesh('cylinder', '#313f47', { p: [x + side * 1.35, 0.1, z], s: [0.5, 0.25, 0.5], r: [0, 0, Math.PI / 2], parent: vehicle });
      }
    }
    if (!bus) {
      glow(box('#fff29c', [x, 2, 0], [0.92, 0.35, 0.72], vehicle), '#ffd44d', 0.85);
    } else {
      // Iconic white Routemaster mid-band stripe
      box('#fff6de', [x, 2.15, 0], [2.84, 0.2, 6.02], vehicle);
    }
    box('#4b585c', [x, 0.15, 3.07], [2.4, 0.2, 0.16], vehicle);
    for (const side of [-1, 1]) {
      glow(box('#fff0ba', [x + side * 0.95, 0.52, 3.08], [0.38, 0.25, 0.08], vehicle), '#ffd870', 0.95);
    }
    box('#f2ddb8', [x, 0.6, 3.09], [0.55, 0.22, 0.05], vehicle);
    vehicle.position.y = new T.Box3().setFromObject(platform).max.y - new T.Box3().setFromObject(vehicle).min.y;
  }

  function roadside(g, id, i) {
    const x = i % 2 ? -10 : 10;
    if (id === 'tokyo') {
      // Sculpted blooming cherry blossom tree
      rod('#755846', [x, -1.4, 0], [x, 4.1, 0], { radius: 0.23, parent: g });
      for (const side of [-1, 1]) rod('#755846', [x, 2.5, 0], [x + side * 1.8, 4.1, 0], { radius: 0.13, parent: g });
      for (const [ox, oy, oz, col, sz] of [
        [0, 5.2, 0, '#ffd4e0', [2.5, 1.9, 2.3]],
        [-1.7, 4.1, 0.3, '#f7aec4', [2.2, 1.65, 2.0]],
        [1.7, 4.2, -0.2, '#f9bcd0', [2.2, 1.7, 2.0]],
        [0.4, 4.6, 1.1, '#ffe3eb', [1.6, 1.3, 1.5]],
      ]) orb(col, [x + ox, oy, oz], sz, g);

      // Vermilion Shinto Torii gate with glowing chochin lanterns
      for (const side of [-1, 1]) rod('#d6483b', [-x + side * 1.55, -1.4, -4], [-x + side * 1.55, 4.65, -4], { radius: 0.2, parent: g });
      box('#e25646', [-x, 4.65, -4], [4.6, 0.5, 0.66], g);
      box('#3b4147', [-x, 5.15, -4], [5.3, 0.26, 0.82], g);
      box('#b5463a', [-x, 3.7, -4], [3.8, 0.22, 0.46], g);
      for (const side of [-1, 1]) {
        box('#6e6556', [-x + side * 1.55, -1.25, -4], [0.76, 0.42, 0.76], g);
        rod('#4c4540', [-x + side * 0.85, 3.75, -4], [-x + side * 0.85, 2.95, -4], { radius: 0.035, parent: g });
        glow(orb('#ff9d78', [-x + side * 0.85, 2.68, -4], [0.3, 0.48, 0.3], g), '#ff6842', 0.95);
      }
    } else if (id === 'london' || id === 'newyork') {
      parkedVehicle(g, id, x);
      if (id === 'london' && i % 2 === 0) {
        // Iconic red British telephone box opposite the bus
        const bx = -x * 0.92;
        box('#cf3838', [bx, 0.1, -3], [1.35, 3.1, 1.35], g);
        orb('#cf3838', [bx, 1.72, -3], [0.72, 0.26, 0.72], g);
        glow(box('#ffe7a8', [bx, 0.25, -2.28], [0.88, 1.9, 0.08], g), '#ffca66', 0.55);
      }
      if (id === 'newyork' && i % 2 === 1) {
        // Illuminated Manhattan storefront building opposite the yellow cab
        const nx = -x * 1.08;
        box('#828d99', [nx, 3.6, -3], [4.2, 10, 4.2], g);
        for (const wy of [0.5, 2.5, 4.5, 6.5]) {
          for (const wo of [-1.1, 0, 1.1]) {
            glow(box('#ffe399', [nx + wo, wy, -0.86], [0.62, 0.95, 0.08], g), '#ffbb52', 0.5);
          }
        }
      }
    } else if (id === 'paris') {
      box('#d9c7af', [x, 2.6, 0], [4.1, 8.1, 4.1], g);
      mesh(roofGeometry, '#5c6f7d', { p: [x, 7.5, 0], s: [3.2, 1.65, 3.2], r: [0, Math.PI / 4, 0], parent: g });
      box('#a0907a', [x + 1.1, 8.5, -0.5], [0.55, 1.6, 0.65], g);
      box('#5f6d6d', [x, -0.35, 2.1], [0.92, 2.1, 0.1], g);
      for (const y of [2.5, 4.3, 6.0]) {
        for (const offset of [-1.1, 1.1]) {
          const win = box('#ffe0a0', [x + offset, y, 2.1], [0.76, 1.22, 0.1], g);
          glow(win, '#ffb754', 0.42, 0.2);
          box('#e5d2b3', [x + offset, y + 0.68, 2.17], [0.98, 0.14, 0.22], g);
        }
      }
      for (let j = 0; j < 3; j++) box(['#46729c', '#f5eedc', '#d15e57'][j], [x + j - 1, 1.32, 2.38], [1.02, 0.35, 1.5], g);
      rod('#3e5556', [-x, -1.4, 0], [-x, 5.7, 0], { radius: 0.13, parent: g });
      glow(orb('#ffe499', [-x, 5.8, 0], [0.6, 0.85, 0.6], g), '#ffc052', 0.9);
    } else {
      // Sydney & Dubai sunlit waterfront palms + boats / futuristic glass towers
      box(id === 'dubai' ? '#cfb897' : '#dbc49b', [x, -0.6, 0], [5.1, 1.4, 5.1], g);
      rod('#ad885e', [x, 0, 0], [x + 0.5, 5.2, 0], { radius: 0.2, parent: g });
      for (let j = 0; j < 6; j++) {
        mesh('sphere', j % 2 ? '#45a17e' : '#328264', { p: [x + 0.5, 5.2, 0], s: [0.42, 0.18, 2.85], r: [0.16, j * Math.PI / 6, 0], parent: g });
      }
      if (id === 'sydney') {
        box('#faf0d7', [-x, -1.5, 0], [1.85, 0.52, 4.1], g);
        rod('#8c755b', [-x, -1.3, 0], [-x, 3.8, 0], { radius: 0.075, parent: g });
        mesh('cone', '#fff8e8', { p: [-x + 0.58, 1.15, 0], s: [1.3, 4.2, 0.1], parent: g });
        mesh('cone', '#38b5c2', { p: [-x - 0.35, 0.85, 0], s: [0.65, 2.8, 0.08], parent: g });
      } else {
        const tower = box('#92b4c2', [-x, 4.2, 0], [4.1, 11.4, 4.1], g);
        tower.material = tower.material.clone();
        tower.material.roughness = 0.28;
        tower.material.metalness = 0.32;
        for (const y of [0, 2.1, 4.2, 6.3, 8.4]) {
          glow(box('#8ce6f2', [-x, y, 2.1], [3.7, 0.22, 0.1], g), '#52d4eb', 0.6);
        }
        for (const offset of [-1.1, 1.1]) box('#dce3dc', [-x + offset, 4.2, 2.14], [0.12, 11.2, 0.12], g);
      }
    }
  }

  const landmarks = { tokyo, paris, london, newyork, sydney, dubai };
  function skyline(parent, id) {
    const g = new T.Group();
    g.position.set(id === 'sydney' ? -24 : -21, -1.4, -115);
    parent.add(g);
    landmarks[id](g);
    if (id === 'sydney') g.scale.setScalar(1.25);
    if (id === 'dubai') g.scale.setScalar(0.72);

    // Extra iconic horizon silhouettes alongside each main landmark
    if (id === 'tokyo') {
      // Snow-capped Mount Fuji on the distant right horizon
      mesh('cone', '#6b7fa6', { p: [48, 12, -195], s: [38, 30, 26], parent });
      mesh('cone', '#fff6f8', { p: [48, 22.8, -195], s: [13, 9.5, 10], parent });
    } else if (id === 'london') {
      // Gleaming London Eye Ferris wheel silhouette on the right horizon
      const eye = mesh('torus', '#dce6eb', { p: [34, 15, -148], s: [11, 11, 1.6], parent });
      glow(eye, '#9cd8ff', 0.55);
      for (let s = 0; s < 8; s++) {
        const a = s * Math.PI / 4;
        rod('#b8cad4', [34, 15, -148], [34 + Math.cos(a) * 10.8, 15 + Math.sin(a) * 10.8, -148], { radius: 0.14, parent });
      }
      for (const side of [-1, 1]) rod('#8c9ea8', [34 + side * 6, -2, -148], [34, 15, -148], { radius: 0.45, parent });
    } else if (id === 'sydney') {
      // Sweeping Sydney Harbour Bridge steel arch behind the Opera House
      mesh('torus', '#7a94a0', { p: [24, 3, -155], s: [24, 16, 2.2], parent });
      box('#627b87', [24, 5.5, -155], [50, 1.2, 2.4], parent);
      for (const side of [-1, 1]) box('#b8a991', [24 + side * 24, 6, -155], [3.5, 16, 4], parent);
    }

    // Illuminated background city skyline towers
    for (let i = 0; i < 6; i++) {
      const bx = 13 + i * 9.2;
      const height = 10 + (i % 3) * 4.8;
      box(id === 'dubai' ? '#92b4c2' : '#7b919c', [bx, 3.2 + (i % 3) * 2.3, -146], [5.2, height, 6], parent);
      for (const offset of [-1.35, 1.35]) {
        const accent = box('#d6e0d8', [bx + offset, 3.2 + (i % 3) * 2.3, -142.92], [0.22, height - 1.2, 0.08], parent);
        glow(accent, id === 'dubai' ? '#7ce2ff' : '#ffd88a', 0.45);
      }
      box('#bac7bf', [bx, 8.2 + (i % 3) * 4.6, -146], [4.2, 0.38, 5.2], parent);
    }
  }

  return { roadside, skyline };
}
