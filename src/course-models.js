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
  gleam(group.children[0], '#ffae24', 0.42, 0.38, 0.22);
  gleam(group.children[1], '#ff9d1a', 0.35, 0.3, 0.25);
  mesh('cone', '#e89b24', { p: [0.035, 0.215, 0], s: [0.12, 0.18, 0.038], r: [0, 0, -0.4], parent: group }).name = 'fish-dorsal-fin';
  mesh('cone', '#f0aa2c', { p: [0.07, -0.19, 0], s: [0.09, 0.11, 0.032], r: [0, 0, Math.PI + 0.4], parent: group });
  orb('#3b3622', [-0.17, 0.045, -0.122], [0.032, 0.036, 0.022], group).name = 'fish-eye:back';
  for (const side of [-1, 1]) rod('#d98d22', [-0.075, 0.095, side * 0.13], [-0.035, -0.075, side * 0.13], { radius: 0.013, parent: group });
  rod('#ffefad', [0.035, 0.11, 0.105], [0.2, 0.085, 0.085], { radius: 0.016, parent: group });
}

function shieldDetails({ material, rod, orb }, group) {
  const [ring, crest] = group.children;
  ring.name = 'shield-medallion';
  ring.material = material('#e6ae3c');
  gleam(ring, '#ffb938', 0.65, 0.5, 0.2);
  crest.name = 'shield-crest';
  crest.material = material('#78f7dc');
  crest.scale.set(0.3, 0.38, 0.1);
  gleam(crest, '#38f0c8', 0.85, 0.3, 0.15);
  for (const side of [-1, 1]) {
    rod('#fff5c7', [-0.14, 0.12, side * 0.14], [0, -0.14, side * 0.14], { radius: 0.028, parent: group });
    rod('#fff5c7', [0, -0.14, side * 0.14], [0.14, 0.12, side * 0.14], { radius: 0.028, parent: group });
  }
  const crown = orb('#fff5b8', [0, 0.49, 0], [0.065, 0.065, 0.065], group);
  crown.name = 'shield-crown';
  gleam(crown, '#ffd959', 0.95);
}

function itemDetails({ box, rod, orb }, group) {
  group.children[0].name = 'item-box';
  gleam(group.children[0], '#2c9ad6', 0.42, 0.35, 0.25);
  box('#1d5661', [0, 1.35, 0.435], [0.62, 0.62, 0.026], group).name = 'item-question-panel';
  const path = [[-0.11, 1.49], [-0.05, 1.56], [0.09, 1.54], [0.12, 1.45], [0, 1.35], [0, 1.29]];
  for (let i = 0; i < path.length - 1; i++) {
    const seg = rod('#fff3ba', [...path[i], 0.462], [...path[i + 1], 0.462], { radius: 0.028, parent: group });
    seg.name = 'item-question-stroke';
    gleam(seg, '#ffd452', 0.85);
  }
  const dot = orb('#fff3ba', [0, 1.19, 0.464], [0.036, 0.036, 0.022], group);
  dot.name = 'item-question-dot';
  gleam(dot, '#ffd452', 0.85);
  for (const x of [-0.36, 0.36]) {
    for (const y of [0.99, 1.71]) box('#c2e8e0', [x, y, 0.435], [0.12, 0.12, 0.048], group);
  }
}

function hurdleDetails({ box, orb }, group) {
  group.children[2].name = 'hurdle-crossbar';
  for (const stripe of group.children.slice(3, 6)) stripe.rotation.z = -0.3;
  for (const x of [-0.98, 0.98]) {
    box('#48665e', [x, 0.075, 0], [0.44, 0.15, 0.72], group).name = 'hurdle-foot';
    box('#6b6a4e', [x, 0.53, 0], [0.22, 0.43, 0.29], group);
    for (const y of [0.72, 0.94]) orb('#535d4e', [x, y, 0.18], [0.038, 0.038, 0.016], group);
    // Side reflector dot for crisp night visibility
    gleam(orb('#ffe499', [x, 1.12, 0.14], [0.06, 0.06, 0.04], group), '#ffaa38', 0.75);
  }
  box('#fae0a8', [0, 1.09, 0], [2.4, 0.048, 0.3], group);
}

function gateDetails({ box, rod, orb }, group) {
  group.children[2].name = 'gate-crossbar';
  for (const side of [-1, 1]) {
    const x = side * 1.18;
    box('#2d5959', [x, 0.065, 0], [0.42, 0.14, 0.62], group).name = 'gate-foot';
    box('#c8d9c7', [x, 0.44, 0], [0.23, 0.68, 0.27], group);
    rod('#7fb0a8', [x, 2.6, -0.06], [side * 0.7, 2.96, -0.06], { radius: 0.038, parent: group });
    const lamp = orb('#7ef5e2', [x, 3.03, 0.22], [0.07, 0.07, 0.04], group);
    gleam(lamp, '#38e8cc', 0.9);
  }
  for (const x of [-0.6, -0.2, 0.2, 0.6]) {
    const stripe = box('#f2e0a2', [x, 3.03, 0.205], [0.16, 0.44, 0.028], group);
    stripe.rotation.z = -0.3;
  }
}

function crateDetails({ box, orb }, group) {
  group.children[0].name = 'crate-body';
  for (let i = 0; i < 4; i++) {
    box(i % 2 ? '#d6aa6d' : '#c7995e', [-0.8 + i * 0.53, 2.805, 0], [0.49, 0.048, 1.58], group).name = 'crate-top-plank';
  }
  for (const side of [-1, 1]) {
    for (const y of [0.48, 1.4, 2.32]) box('#cc9c64', [side * 1.12, y, 0], [0.038, 0.85, 1.56], group).name = 'crate-side-plank';
    for (const z of [-0.78, 0.78]) box('#5d5849', [side * 1.14, 1.4, z], [0.052, 2.75, 0.095], group).name = 'crate-corner';
    for (const y of [0.17, 2.64]) orb('#69614b', [side * 0.97, y, 0.98], [0.045, 0.045, 0.022], group).name = 'crate-rivet';
  }
}
