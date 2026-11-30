import * as T from 'three';
import { riderColor } from './appearance.js';
import { createBicycleDrive } from './bicycle-drive.js';
import { buildExtraVehicle } from './rider-vehicle-extra.js';
import { addFootDetails } from './rider-details.js';

export function createVehicle(world, parent, config) {
  const { mesh, orb, rod } = world;
  const rbox = (c, p, s, par, r) => mesh('roundedBox', c, { p, s, r, parent: par });
  const sbox = (c, p, s, par, r) => mesh('softBox', c, { p, s, r, parent: par });
  const color = riderColor(config.vehicleColor);

  const bike = new T.Group();
  parent.add(bike);
  bike.name = 'vehicle:' + config.vehicle;

  const pedalVehicle = ['bicycle', 'tricycle'].includes(config.vehicle);
  const extraVehicle = ['car', 'truck', 'plane'].includes(config.vehicle);
  const scooter = config.vehicle === 'scooter';
  const wheelSize = scooter ? 0.32 : config.vehicle === 'motorcycle' ? 0.61 : 0.52;

  let layout = [[0, -1.03, wheelSize], [0, 1.03, wheelSize]];
  if (config.vehicle === 'tricycle') layout = [[0, -1.03, 0.52], [-0.69, 1.03, 0.52], [0.69, 1.03, 0.52]];
  if (config.vehicle === 'car' || config.vehicle === 'truck') layout = [[-0.69, -0.92, 0.38], [0.69, -0.92, 0.38], [-0.69, 0.92, 0.38], [0.69, 0.92, 0.38]];
  if (config.vehicle === 'plane') layout = [[-0.48, -0.44, 0.25], [0.48, -0.44, 0.25], [0, 1.13, 0.17]];

  const wheels = layout.map(([x, z, radius], i) => buildWheel(world, bike, {
    x, z, radius, index: i, vehicle: config.vehicle, axleEnd: pedalVehicle && z > 0 ? 0.215 : 0.1,
  }));
  if (config.vehicle !== 'plane') {
    layout.forEach(([x, z, radius]) => addMudguard(world, bike, { x, z, radius, color, pedalVehicle }));
  }

  if (pedalVehicle) {
    const framePoints = [
      [0, 0.57, 1.03], [0, 1.42, 0.43], [0, 0.62, 0.03],
      [0, 0.57, 1.03], [0, 1.42, 0.43], [0, 1.39, -0.67],
      [0, 0.62, 0.03], [0, 1.39, -0.67], [0, 0.57, -1.03],
    ];
    for (let i = 0; i < framePoints.length - 1; i++) {
      rod(color, framePoints[i], framePoints[i + 1], { radius: 0.056, parent: bike });
    }
    rod('#afc8be', [0, 1.36, -0.66], [0, 1.5, -0.71], { radius: 0.068, parent: bike });
    rod(color, [0.015, 1.46, 0.37], [0.015, 1.43, -0.64], { radius: 0.02, parent: bike });
    rod('#254c48', [0, 1.33, 0.43], [0, 1.68, 0.46], { radius: 0.046, parent: bike });
    mesh('saddle', '#243f3d', { p: [0, 1.7, 0.47], s: [0.46, 0.14, 0.54], parent: bike }).name = 'saddle';
    rod('#afc8be', [0, 1.39, -0.67], [0, 1.96, -0.89], { radius: 0.044, parent: bike });
    buildHandlebar(world, bike, false);

    // Vintage round chrome headlamp with glowing glass lens
    const lamp = mesh('cylinder', '#f2ead4', {
      p: [0, 1.84, -0.99],
      s: [0.115, 0.16, 0.115],
      r: [Math.PI / 2, 0, 0],
      parent: bike,
    });
    lamp.name = 'front-lamp';
    mesh('torus', '#afc8be', { p: [0, 1.84, -1.06], s: [0.105, 0.105, 0.12], parent: bike });
    orb('#ffe29c', [0, 1.84, -1.065], [0.092, 0.092, 0.04], bike);

    sbox('#c75140', [0, 1.29, 1.41], [0.22, 0.12, 0.05], bike).name = 'rear-reflector';

    rod('#254c48', [0, 0.8, -0.02], [0, 1.18, -0.32], { radius: 0.064, parent: bike });
    mesh('capsule', '#fff0c6', { p: [0, 1.03, -0.21], s: [0.14, 0.18, 0.14], r: [-0.65, 0, 0], parent: bike });
  } else if (!extraVehicle) {
    buildMotorBody(world, bike, config, color);
  }

  const extra = extraVehicle ? buildExtraVehicle(world, bike, config) : {};

  // Sculpted three-toed webbed pelican feet (local min.y === -0.5 for exact pedal contact)
  const feet = [];
  for (const side of [-1, 1]) {
    const foot = mesh('webbedFoot', '#e7a343', { p: [side * 0.3, 0.71, 0.05], s: [0.28, 0.1, 0.36], parent: bike });
    foot.name = 'foot:' + feet.length;
    feet.push(foot);
    addFootDetails(world, foot);
  }

  if (pedalVehicle) {
    const tricycle = config.vehicle === 'tricycle';
    const basket = rbox('#f5cc85', [0, 1.18, 1.16], [tricycle ? 1.24 : 0.55, 0.37, 0.46], bike);
    basket.name = 'basket';
    rbox('#b8834b', [0, 1.36, 1.16], [tricycle ? 1.28 : 0.59, 0.05, 0.5], bike);
    for (const x of tricycle ? [-0.5, -0.25, 0, 0.25, 0.5] : [-0.19, 0, 0.19]) {
      rbox('#cc9460', [x, 1.18, 1.397], [0.028, 0.33, 0.024], bike);
    }
    if (tricycle) {
      rod('#536361', [-0.69, 0.52 * 1.13, 1.03], [0.69, 0.52 * 1.13, 1.03], { radius: 0.072, parent: bike }).name = 'rear-axle';
      for (const x of [-0.59, 0.59]) rod(color, [0, 0.62, 0.03], [x, 0.65, 1.03], { radius: 0.052, parent: bike });
      for (const z of [0.94, 1.38]) rod('#845d3c', [-0.6, 1.39, z], [0.6, 1.39, z], { radius: 0.026, parent: bike });
      for (const x of [-0.6, 0.6]) rod('#845d3c', [x, 1.39, 0.94], [x, 1.39, 1.38], { radius: 0.026, parent: bike });
      for (const x of [-0.38, 0.38]) rbox('#845d3c', [x, 1.19, 1.403], [0.05, 0.31, 0.028], bike);
      rbox('#f6e1aa', [0, 1.4, 1.14], [0.5, 0.065, 0.24], bike).name = 'basket-lid';
    }
  }

  const drive = pedalVehicle ? createBicycleDrive(world, bike, wheels) : null;
  const handlebar = bike.getObjectByName('handlebar');
  const steeringWheel = bike.getObjectByName('steering-wheel');

  function setSteering(angle) {
    const turn = T.MathUtils.clamp(angle, -0.30, 0.30);
    wheels.forEach(wheel => { wheel.rotation.y = wheel.position.z < 0 ? turn : 0; });
    if (handlebar) handlebar.rotation.y = turn;
    if (steeringWheel) steeringWheel.rotation.z = -turn * 2;
  }

  return { bike, wheels, feet, drive, setSteering, exhaust: { x: 0, y: 0.65, z: 1.52, scale: 1 }, ...extra };
}

function buildWheel({ mesh, rod }, bike, { x, z, radius, index, axleEnd, vehicle }) {
  const wheel = new T.Group();
  wheel.name = 'wheel:' + index;
  wheel.rotation.order = 'YXZ';
  wheel.position.set(x, radius * 1.13, z);
  bike.add(wheel);

  const capped = vehicle === 'car' || vehicle === 'truck';
  const wire = vehicle === 'bicycle' || vehicle === 'tricycle';
  const depth = capped ? 0.95 : vehicle === 'motorcycle' ? 0.78 : radius;

  mesh('torus', '#263f40', { s: [radius, radius, depth], r: [0, Math.PI / 2, 0], parent: wheel }).name = 'tire';
  mesh('torus', '#a8b9ac', { s: [radius * 0.8, radius * 0.8, radius * 0.42], r: [0, Math.PI / 2, 0], parent: wheel }).name = 'rim';
  if (wire) {
    mesh('torus', '#e8dec5', { s: [radius * 0.89, radius * 0.89, radius * 0.56], r: [0, Math.PI / 2, 0], parent: wheel });
  }

  const count = wire ? 8 : vehicle === 'plane' ? 3 : 5;
  if (!capped) {
    for (let i = 0; i < count; i++) {
      const a = i * 2 * Math.PI / count;
      rod('#bdcbbb', [0, 0, 0], [0, Math.sin(a) * radius * 0.8, Math.cos(a) * radius * 0.8], {
        radius: wire ? 0.013 : 0.028,
        parent: wheel,
      }).name = 'spoke:' + i;
    }
  }

  for (const side of [-1, 1]) {
    const face = side * (depth * 0.13 + 0.012);
    mesh('cylinder', capped ? '#e7dec5' : '#536f69', {
      p: [face, 0, 0],
      s: [radius * (capped ? 0.66 : 0.22), 0.038, radius * (capped ? 0.66 : 0.22)],
      r: [0, 0, Math.PI / 2],
      parent: wheel,
    }).name = 'hub:' + side;
    if (capped) {
      mesh('cylinder', vehicle === 'truck' ? '#536f69' : '#98aba1', {
        p: [face + side * 0.024, 0, 0],
        s: [radius * 0.28, 0.028, radius * 0.28],
        r: [0, 0, Math.PI / 2],
        parent: wheel,
      });
      for (let i = 0; i < 5; i++) {
        const angle = i * 2 * Math.PI / 5;
        const vent = mesh('roundedBox', '#536f69', {
          p: [face + side * 0.021, Math.sin(angle) * radius * 0.46, Math.cos(angle) * radius * 0.46],
          s: [0.018, radius * 0.11, radius * 0.2],
          r: [-angle, 0, 0],
          parent: wheel,
        });
        vent.name = 'hub-vent:' + side + ':' + i;
      }
    }
  }

  rod('#d6c8a6', [-0.1, 0, 0], [axleEnd, 0, 0], { radius: 0.068, parent: wheel });
  return wheel;
}

function addMudguard({ mesh }, bike, { x, z, radius, color, pedalVehicle }) {
  const arch = radius * 1.18;
  const baseY = radius * 1.13;
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.15 + i * 0.14);
    const b = a + Math.PI * 0.14;
    const ay = Math.sin(a) * arch, az = Math.cos(a) * arch;
    const by = Math.sin(b) * arch, bz = Math.cos(b) * arch;
    const panel = mesh('softBox', color, {
      p: [x, baseY + (ay + by) / 2, z + (az + bz) / 2],
      s: [pedalVehicle ? 0.19 : 0.36, 0.068, Math.hypot(by - ay, bz - az) + 0.04],
      r: [-Math.atan2(by - ay, bz - az), 0, 0],
      parent: bike,
    });
    panel.name = 'mudguard';
  }
}

function buildHandlebar({ mesh, rod, orb }, bike, mirrors) {
  const bar = new T.Group();
  bar.name = 'handlebar';
  bar.position.set(0, 1.98, -0.91);
  bike.add(bar);

  mesh('handlebarTube', '#afc8be', { s: [1.04, 1.0, 1.0], parent: bar });

  for (const side of [-1, 1]) {
    mesh('capsule', '#243f3d', {
      p: [side * 0.47, -0.015, 0.07],
      s: [0.095, 0.14, 0.095],
      r: [0, side * 0.25, Math.PI / 2],
      parent: bar,
    });
    rod('#bdcbbb', [side * 0.38, -0.018, -0.04], [side * 0.54, -0.042, 0.02], { radius: 0.016, parent: bar });
    if (mirrors) {
      rod('#afc8be', [side * 0.39, 0.02, 0], [side * 0.58, 0.31, -0.1], { radius: 0.018, parent: bar });
      orb('#243f3d', [side * 0.59, 0.34, -0.11], [0.11, 0.088, 0.04], bar).name = 'mirror-back';
      orb('#a9ced1', [side * 0.59, 0.34, -0.072], [0.088, 0.068, 0.014], bar).name = 'mirror-glass';
    }
  }
  mesh('cylinder', '#e8c474', { p: [0.2, 0.06, -0.01], s: [0.048, 0.045, 0.048], parent: bar });
  mesh('softBox', '#ddd6bb', { p: [0, 0.035, -0.02], s: [0.15, 0.075, 0.13], parent: bar });
}

function buildMotorBody(world, bike, config, color) {
  const { mesh, orb, rod } = world;
  const rbox = (c, p, s, par, r) => mesh('roundedBox', c, { p, s, r, parent: par });
  const sbox = (c, p, s, par, r) => mesh('softBox', c, { p, s, r, parent: par });
  const scooter = config.vehicle === 'scooter';
  const motorcycle = config.vehicle === 'motorcycle';
  const part = (name, obj) => { obj.name = name; return obj; };

  if (scooter) {
    part('deck', sbox(color, [0, 0.48, 0.05], [0.56, 0.16, 1.76], bike));
    rod(color, [0, 0.42, -1.03], [0, 2.0, -0.88], { radius: 0.068, parent: bike });
    rod('#afc8be', [0, 1.05, -0.96], [0, 1.6, -0.91], { radius: 0.074, parent: bike });
    rbox('#243f3d', [0, 0.57, 0.12], [0.38, 0.03, 1.24], bike);
  } else {
    part('seat', mesh('saddle', '#243f3d', { p: [0, 1.65, 0.45], s: [0.68, 0.22, 1.08], parent: bike }));
    if (motorcycle) {
      sbox('#263f40', [0, 1.08, 0.18], [0.32, 0.2, 1.32], bike);
      for (const side of [-1, 1]) {
        orb(color, [side * 0.24, 1.27, 0.58], [0.13, 0.2, 0.42], bike).name = 'side-fairing';
        rod(color, [side * 0.23, 0.63, 0.76], [side * 0.23, 0.62, -0.42], { radius: 0.055, parent: bike });
        rod(color, [side * 0.23, 0.62, -0.42], [side * 0.23, 1.26, -0.69], { radius: 0.055, parent: bike });
        rod(color, [side * 0.23, 0.63, 0.76], [side * 0.23, 1.28, 0.5], { radius: 0.055, parent: bike });
      }
      part('fuel-tank', mesh('pelicanTorso', color, { p: [0, 1.5, -0.42], s: [0.42, 0.34, 0.62], parent: bike }));
      orb('#afc8be', [0, 1.79, -0.45], [0.075, 0.03, 0.075], bike);
      rod('#243f3d', [-0.48, 0.74, 0.13], [0.48, 0.74, 0.13], { radius: 0.04, parent: bike });
      part('engine', rbox('#536361', [0, 0.84, 0.1], [0.65, 0.42, 0.65], bike));
      for (let i = 0; i < 4; i++) rbox('#afc8be', [0, 0.72 + i * 0.09, 0.1], [0.69, 0.036, 0.69], bike);
      rod('#afc8be', [0.4, 0.75, 0.1], [0.4, 0.78, 1.32], { radius: 0.092, parent: bike });
      mesh('torus', '#243f3d', { p: [0.4, 0.78, 1.33], s: [0.082, 0.082, 0.08], parent: bike });
    } else {
      part('rear-fairing', orb(color, [0, 1.12, 0.64], [0.36, 0.36, 0.58], bike));
      part('battery', sbox(color, [0, 1.18, -0.57], [0.66, 0.86, 0.34], bike));
      part('floorboard', rbox('#243f3d', [0, 0.65, -0.2], [0.76, 0.14, 0.92], bike));
      sbox('#f3e6ca', [0, 1.8, 1.04], [0.66, 0.44, 0.52], bike);
    }
    for (const z of [-1.03, 1.03]) rod('#afc8be', [0, 0.6, z], [0, 1.4, z * 0.7], { radius: 0.055, parent: bike });
    rod('#afc8be', [0, 1.25, -0.7], [0, 2, -0.88], { radius: 0.068, parent: bike });
    mesh('torus', '#afc8be', { p: [0, 1.74, -1.01], s: [0.22, 0.2, 0.16], parent: bike });
    part('headlight', orb('#ffe4a3', [0, 1.74, -1.03], [0.21, 0.19, 0.11], bike));
  }

  buildHandlebar(world, bike, !scooter);
  sbox('#b94336', [0, scooter ? 0.54 : 1.41, 1.35], [scooter ? 0.22 : 0.36, 0.12, 0.08], bike).name = 'rear-lamp';
  if (!scooter) {
    rbox('#f3e6ca', [0, 1.1, 1.37], [0.29, 0.16, 0.03], bike).name = 'rear-plate';
    for (const z of [-0.3, 0.05, 0.4]) rbox('#345b53', [0, 1.67, z], [0.5, 0.025, 0.025], bike);
  }
}
