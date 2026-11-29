import * as T from 'three';
import { LEVELS } from './levels.js';

export function createSceneryLife({ scene, box, orb, rod, mesh }) {
  const actors = LEVELS.map(() => []), signals = LEVELS.map(() => []), birds = [];
  const flock = new T.Group();
  flock.name = 'ambient-birds';
  scene.add(flock);
  let enabled = true, themeIndex = 0, lastTime = -1;
  let featherMaterial, wingMaterial;

  function bird(i) {
    const g = new T.Group();
    g.name = 'flying-bird';
    flock.add(g);
    const body = orb('#fff5d8', [0, 0, 0], [0.23, 0.22, 0.65], g);
    if (!featherMaterial) featherMaterial = body.material.clone();
    body.material = featherMaterial;
    const head = orb('#fff5d8', [0, 0.13, -0.55], [0.19, 0.19, 0.21], g);
    head.material = featherMaterial;
    mesh('cone', '#ebba5c', { p: [0, 0.1, -0.82], s: [0.09, 0.34, 0.09], r: [Math.PI / 2, 0, 0], parent: g });
    const wings = [];
    for (const side of [-1, 1]) {
      const hinge = new T.Group();
      hinge.position.x = side * 0.13;
      g.add(hinge);
      const wing = orb('#dce6dc', [side * 0.65, 0, 0.03], [0.92, 0.055, 0.3], hinge);
      if (!wingMaterial) wingMaterial = wing.material.clone();
      wing.material = wingMaterial;
      wings.push(hinge);
    }
    g.scale.setScalar(0.85 + (i % 3) * 0.2);
    g.rotation.y = -Math.PI / 2;
    g.traverse(node => { if (node.isMesh) node.castShadow = false; });
    birds.push({ g, wings, phase: i * 19.7, height: 9.5 + (i % 3) * 3.2, depth: -46 - (i % 4) * 18 });
  }
  for (let i = 0; i < 8; i++) bird(i);

  function pedestrian(parent, options) {
    const { index, x, z, phase, playing = false } = options;
    const g = new T.Group();
    g.name = playing ? 'park-ball-player' : 'city-pedestrian';
    g.position.set(x, playing ? -1.25 : -1.45, z);
    parent.add(g);
    const shirt = ['#e37a58', '#4f8bb8', '#e3be54', '#5aa67e'][Math.floor(phase) % 4];
    box(shirt, [0, 1.05, 0], [0.55, 0.68, 0.33], g);
    orb('#deb388', [0, 1.64, 0], [0.24, 0.25, 0.23], g);
    orb('#4c4138', [0, 1.79, 0.025], [0.25, 0.13, 0.24], g);
    box('#e6c294', [0, 1.58, -0.24], [0.11, 0.11, 0.1], g);
    const legs = [], arms = [];
    for (const side of [-1, 1]) {
      const leg = new T.Group();
      leg.position.set(side * 0.15, 0.7, 0);
      g.add(leg);
      legs.push(leg);
      rod('#4f5e70', [0, 0, 0], [0, -0.53, 0], { radius: 0.1, parent: leg });
      box('#48443c', [0, -0.61, -0.06], [0.22, 0.18, 0.38], leg);
      const arm = new T.Group();
      arm.position.set(side * 0.33, 1.31, 0);
      g.add(arm);
      arms.push(arm);
      rod(shirt, [0, 0, 0], [0, -0.31, 0], { radius: 0.095, parent: arm });
      orb('#deb388', [0, -0.46, 0], [0.09, 0.17, 0.09], arm);
    }
    const actor = { g, legs, arms, x, z, phase, playing, kind: 'person' };
    actors[index].push(actor);
    return actor;
  }

  function bench(parent, x, z) {
    const g = new T.Group();
    g.name = 'park-bench';
    g.position.set(x, -1.25, z);
    parent.add(g);
    for (let j = 0; j < 3; j++) box('#ba8e5f', [0, 0.62, (j - 1) * 0.25], [2.8, 0.12, 0.19], g);
    for (const y of [0.95, 1.2]) box('#ba8e5f', [0, y, 0.42], [2.8, 0.19, 0.12], g);
    for (const bx of [-1, 1]) {
      for (const bz of [-0.25, 0.3]) rod('#435e5e', [bx, 0, bz], [bx, 0.65, bz], { radius: 0.065, parent: g });
      rod('#435e5e', [bx, 0.35, 0.4], [bx, 1.35, 0.4], { radius: 0.06, parent: g });
    }
  }

  function park(parent, index, i) {
    const lawn = box('#7ea36f', [12.8, -1.35, 8], [10, 0.2, 7], parent);
    lawn.name = 'city-pocket-park';
    bench(parent, 15.7, 8.3);
    for (const z of [5.6, 10.4]) {
      box('#c29d76', [17, -0.92, z], [1.2, 0.66, 1.2], parent);
      orb('#529463', [17, -0.36, z], [0.82, 0.56, 0.82], parent);
      for (const fx of [16.6, 17.3]) orb(i % 2 ? '#f59c80' : '#f7d15c', [fx, -0.02, z], [0.18, 0.19, 0.18], parent);
    }
    pedestrian(parent, { index, x: 10.7, z: 6.3, phase: i + 0.4, playing: true });
    const second = pedestrian(parent, { index, x: 10.7, z: 9.7, phase: i + Math.PI, playing: true });
    second.g.rotation.y = Math.PI;
    const ball = orb('#f2aa52', [10.7, -0.9, 8], [0.29, 0.29, 0.29], parent);
    ball.name = 'park-bouncing-ball';
    actors[index].push({ kind: 'ball', g: ball, phase: i });
  }

  function setSignal(signal, active) {
    if (signal.active === active) return;
    signal.active = active;
    signal.g.userData.active = active;
    for (let i = 0; i < signal.bulbs.length; i++) {
      const bulb = signal.bulbs[i], on = i === active;
      bulb.material.color.setHex(on ? signal.colors[i] : 0x324240);
      bulb.material.emissiveIntensity = on ? 1.55 : 0;
    }
  }

  function trafficLight(parent, index, i) {
    const x = i % 2 ? -6.85 : 6.85, g = new T.Group();
    g.name = 'traffic-light';
    g.position.set(x, -1.45, -9);
    parent.add(g);
    box('#8c9991', [0, 0.13, 0], [0.6, 0.26, 0.6], g);
    rod('#465956', [0, 0.2, 0], [0, 3.85, 0], { radius: 0.09, parent: g });
    box('#2e4544', [0, 3.05, 0.05], [0.64, 1.75, 0.52], g);
    const colors = [0xff5a4f, 0xffc440, 0x52e088], bulbs = [];
    for (let j = 0; j < 3; j++) {
      const bulb = orb(colors[j], [0, 3.59 - j * 0.54, 0.34], [0.2, 0.2, 0.08], g);
      bulb.name = ['traffic-red', 'traffic-yellow', 'traffic-green'][j];
      bulb.material = bulb.material.clone();
      bulb.material.emissive.setHex(colors[j]);
      bulbs.push(bulb);
      box('#2e4544', [0, 3.82 - j * 0.54, 0.36], [0.54, 0.07, 0.38], g);
    }
    const signal = { g, colors, bulbs, phase: i * 0.7, active: -1 };
    setSignal(signal, 2);
    signals[index].push(signal);
  }

  function addCity(parent, index, i) {
    if (i % 4 === 0) pedestrian(parent, { index, x: i % 8 ? -7.3 : 7.3, z: 6, phase: i });
    if (i % 4 === 1) trafficLight(parent, index, i);
    if (i % 4 === 2) park(parent, index, i);
  }

  function updateBirds(time) {
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i], flap = Math.sin(time * 5.4 + i * 0.85);
      b.g.position.set(
        ((time * (2.6 + (i % 2) * 0.65) + b.phase) % 164) - 82,
        b.height + Math.sin(time * 0.8 + i) * 0.85,
        b.depth,
      );
      b.wings[0].rotation.z = -0.18 - flap * 0.52;
      b.wings[1].rotation.z = 0.18 + flap * 0.52;
      b.g.rotation.z = Math.sin(time * 0.45 + i) * 0.09;
    }
  }

  function updatePeople(time) {
    const current = actors[themeIndex];
    for (let i = 0; i < current.length; i++) {
      const actor = current[i], phase = time * 3 + actor.phase;
      if (actor.kind === 'ball') {
        actor.g.position.y = -1 + Math.abs(Math.sin(phase)) * 1.15;
        actor.g.position.z = 8 + Math.sin(phase * 0.5) * 1.1;
        actor.g.rotation.x = phase;
        continue;
      }
      const stride = actor.playing ? Math.sin(phase) * 0.12 : Math.sin(phase) * 0.48;
      actor.legs[0].rotation.x = stride;
      actor.legs[1].rotation.x = -stride;
      actor.arms[0].rotation.x = actor.playing ? -0.7 + Math.sin(phase) * 0.45 : -stride;
      actor.arms[1].rotation.x = actor.playing ? -0.7 - Math.sin(phase) * 0.45 : stride;
      if (!actor.playing) {
        actor.g.position.z = actor.z + Math.sin(time * 0.4 + actor.phase) * 2;
        actor.g.rotation.y = Math.cos(time * 0.4 + actor.phase) > 0 ? Math.PI : 0;
      }
    }
  }

  function update(time) {
    if (!enabled || time === lastTime) return;
    lastTime = time;
    updateBirds(time);
    updatePeople(time);
    const current = signals[themeIndex];
    for (let i = 0; i < current.length; i++) {
      const phase = (time + current[i].phase) % 12;
      setSignal(current[i], phase < 6 ? 2 : phase < 8 ? 1 : 0);
    }
  }

  function setEnabled(value) {
    if (typeof value !== 'boolean') throw new TypeError('Ambient life setting must be boolean');
    if (value === enabled) return;
    enabled = value;
    flock.visible = value;
    lastTime = -1;
    for (let theme = 0; theme < actors.length; theme++) {
      for (let i = 0; i < actors[theme].length; i++) actors[theme][i].g.visible = value;
      if (!value) for (let i = 0; i < signals[theme].length; i++) setSignal(signals[theme][i], 2);
    }
  }

  function setTheme(index) {
    themeIndex = index;
    lastTime = -1;
    featherMaterial.color.set(index === 1 ? '#57b887' : index === 3 ? '#9a8668' : index === 4 ? '#788f99' : index === 6 ? '#ffe6ee' : '#fff5d8');
    wingMaterial.color.set(index === 1 ? '#459e67' : index === 3 || index === 4 ? '#4d615c' : index === 6 ? '#f5b8cb' : '#dce6dc');
  }

  update(0);
  return { addCity, update, setEnabled, setTheme, flock };
}
