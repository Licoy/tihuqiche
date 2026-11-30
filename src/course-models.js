// Geometry belongs to the world pool; course teardown only detaches these nodes.
export function addEntityDetails(world, group, type) {
  switch (type) {
    case 'fish': return fishDetails(world, group);
    case 'shield': return shieldDetails(world, group);
    case 'item': return itemDetails(world, group);
    case 'hurdle': return hurdleDetails(world, group);
    case 'gate': return gateDetails(world, group);
    case 'crate': return crateDetails(world, group);
    default: throw new RangeError(`Unknown course model: ${type}`);
  }
}

const gleamCache = new WeakMap();
function gleam(obj, emissive, intensity = 0.45, metalness = 0.35, roughness = 0.25) {
  const base = obj.material;
  let byBase = gleamCache.get(base);
  if (!byBase) { byBase = new Map(); gleamCache.set(base, byBase); }
  const key = `${emissive}|${intensity}|${metalness}|${roughness}`;
  let mat = byBase.get(key);
  if (!mat) {
    mat = base.clone();
    mat.emissive.set(emissive);
    mat.emissiveIntensity = intensity;
    mat.metalness = metalness;
    mat.roughness = roughness;
    byBase.set(key, mat);
  }
  obj.material = mat;
  return obj;
}

function fishDetails({ mesh, orb, rod }, group) {
  group.children[0].name = 'fish-body';
  group.children[1].name = 'fish-tail';
  group.children[2].name = 'fish-eye:front';
  gleam(group.children[0], '#ffae24', 0.46, 0.45, 0.2);
  gleam(group.children[1], '#ff9d1a', 0.38, 0.35, 0.24);
  // Sculpted curved dorsal & ventral fins + shimmering specular highlights
  const dorsal = mesh('fishFin', '#e89b24', { p: [0.03, 0.25, 0], s: [0.24, 0.18, 0.04], parent: group });
  dorsal.name = 'fish-dorsal-fin';
  gleam(dorsal, '#ff9d1a', 0.32, 0.3, 0.24);
  mesh('fishFin', '#f0aa2c', { p: [0.06, -0.22, 0], s: [0.16, 0.12, 0.035], r: [Math.PI, 0, 0], parent: group });
  orb('#1f2620', [-0.18, 0.05, -0.125], [0.036, 0.04, 0.025], group).name = 'fish-eye:back';
  // Bright eye catchlights on both sides
  for (const side of [-1, 1]) {
    orb('#ffffff', [-0.195, 0.065, side * 0.145], [0.014, 0.014, 0.01], group);
    rod('#d98d22', [-0.075, 0.1, side * 0.138], [-0.035, -0.08, side * 0.138], { radius: 0.013, parent: group });
  }
  rod('#ffefad', [0.02, 0.12, 0.11], [0.2, 0.09, 0.09], { radius: 0.018, parent: group });
}

function shieldDetails({ material, mesh, rod, orb }, group) {
  const [ring, crest] = group.children;
  ring.name = 'shield-medallion';
  ring.material = material('#e6ae3c');
  gleam(ring, '#ffb938', 0.68, 0.58, 0.18);
  crest.name = 'shield-crest';
  crest.material = material('#78f7dc');
  crest.scale.set(0.32, 0.4, 0.2);
  gleam(crest, '#38f0c8', 0.9, 0.35, 0.14);
  // Secondary angled outer orbit halo
  const halo = mesh('torus', '#78f7dc', { s: [0.62, 0.62, 0.18], r: [0.6, 0.4, 0], parent: group });
  gleam(halo, '#38f0c8', 0.65, 0.4, 0.2);
  for (const side of [-1, 1]) {
    rod('#fff5c7', [-0.14, 0.12, side * 0.14], [0, -0.14, side * 0.14], { radius: 0.026, parent: group });
    rod('#fff5c7', [0, -0.14, side * 0.14], [0.14, 0.12, side * 0.14], { radius: 0.026, parent: group });
  }
  const crown = orb('#fff5b8', [0, 0.52, 0], [0.072, 0.072, 0.072], group);
  crown.name = 'shield-crown';
  gleam(crown, '#ffd959', 0.95);
}

function itemDetails({ mesh, rod, orb }, group) {
  group.children[0].name = 'item-box';
  gleam(group.children[0], '#2c9ad6', 0.48, 0.42, 0.2);
  mesh('roundedBox', '#1d5661', { p: [0, 1.35, 0.455], s: [0.62, 0.62, 0.032], parent: group }).name = 'item-question-panel';
  const path = [[-0.11, 1.49], [-0.05, 1.56], [0.09, 1.54], [0.12, 1.45], [0, 1.35], [0, 1.29]];
  for (let i = 0; i < path.length - 1; i++) {
    const seg = rod('#fff3ba', [...path[i], 0.48], [...path[i + 1], 0.48], { radius: 0.03, parent: group });
    seg.name = 'item-question-stroke';
    gleam(seg, '#ffd452', 0.9);
  }
  const dot = orb('#fff3ba', [0, 1.19, 0.482], [0.038, 0.038, 0.026], group);
  dot.name = 'item-question-dot';
  gleam(dot, '#ffd452', 0.9);
  for (const x of [-0.37, 0.37]) {
    for (const y of [0.98, 1.72]) {
      mesh('roundedBox', '#c2e8e0', { p: [x, y, 0.45], s: [0.13, 0.13, 0.055], parent: group });
    }
  }
}

function hurdleDetails({ mesh, orb }, group) {
  group.children[2].name = 'hurdle-crossbar';
  for (const stripe of group.children.slice(3, 6)) stripe.rotation.z = -0.3;
  for (const x of [-0.98, 0.98]) {
    mesh('softBox', '#48665e', { p: [x, 0.08, 0], s: [0.46, 0.16, 0.74], parent: group }).name = 'hurdle-foot';
    mesh('cylinder', '#6b6a4e', { p: [x, 0.53, 0], s: [0.13, 0.44, 0.13], parent: group });
    for (const y of [0.72, 0.94]) orb('#535d4e', [x, y, 0.18], [0.04, 0.04, 0.02], group);
    gleam(orb('#ffe499', [x, 1.16, 0.14], [0.068, 0.068, 0.05], group), '#ffaa38', 0.85);
  }
  mesh('roundedBox', '#fae0a8', { p: [0, 1.09, 0], s: [2.44, 0.055, 0.32], parent: group });
}

function gateDetails({ mesh, rod, orb }, group) {
  group.children[2].name = 'gate-crossbar';
  for (const side of [-1, 1]) {
    const x = side * 1.18;
    mesh('softBox', '#2d5959', { p: [x, 0.07, 0], s: [0.44, 0.15, 0.64], parent: group }).name = 'gate-foot';
    mesh('cylinder', '#c8d9c7', { p: [x, 0.44, 0], s: [0.14, 0.68, 0.14], parent: group });
    rod('#7fb0a8', [x, 2.6, -0.06], [side * 0.7, 2.96, -0.06], { radius: 0.04, parent: group });
    const lamp = orb('#7ef5e2', [x, 3.03, 0.23], [0.078, 0.078, 0.048], group);
    gleam(lamp, '#38e8cc', 0.95);
  }
  // Glowing teal clearance strip under the arch beam
  const led = mesh('roundedBox', '#7ef5e2', { p: [0, 2.76, 0.18], s: [2.1, 0.05, 0.05], parent: group });
  gleam(led, '#38e8cc', 0.9);
  for (const x of [-0.6, -0.2, 0.2, 0.6]) {
    const stripe = mesh('roundedBox', '#f2e0a2', { p: [x, 3.03, 0.215], s: [0.16, 0.42, 0.032], parent: group });
    stripe.rotation.z = -0.3;
  }
}

function crateDetails({ mesh, orb }, group) {
  group.children[0].name = 'crate-body';
  for (let i = 0; i < 4; i++) {
    mesh('roundedBox', i % 2 ? '#d6aa6d' : '#c7995e', { p: [-0.8 + i * 0.53, 2.805, 0], s: [0.49, 0.05, 1.58], parent: group }).name = 'crate-top-plank';
  }
  for (const side of [-1, 1]) {
    for (const y of [0.48, 1.4, 2.32]) {
      mesh('roundedBox', '#cc9c64', { p: [side * 1.12, y, 0], s: [0.045, 0.84, 1.56], parent: group }).name = 'crate-side-plank';
    }
    for (const z of [-0.78, 0.78]) {
      mesh('roundedBox', '#5d5849', { p: [side * 1.14, 1.4, z], s: [0.06, 2.74, 0.1], parent: group }).name = 'crate-corner';
    }
    for (const y of [0.17, 2.64]) orb('#69614b', [side * 0.97, y, 0.98], [0.048, 0.048, 0.025], group).name = 'crate-rivet';
  }
  // Subtle amber warning strip across crate top edge
  gleam(mesh('roundedBox', '#ffe499', { p: [0, 2.64, 0.94], s: [1.6, 0.075, 0.04], parent: group }), '#ffaa38', 0.65);
}
