import * as T from 'three';
import { riderColor } from './appearance.js';

export function buildExtraVehicle(world, bike, config) {
  const color = riderColor(config.vehicleColor);
  if (config.vehicle === 'plane') return buildPlane(world, bike, color);
  return buildCar(world, bike, { color, truck: config.vehicle === 'truck' });
}

function buildCar(world, bike, { color, truck }) {
  const { orb, rod, mesh } = world;
  const rbox = (c, p, s, par, r) => mesh('roundedBox', c, { p, s, r, parent: par });
  const sbox = (c, p, s, par, r) => mesh('softBox', c, { p, s, r, parent: par });
  const part = (name, obj) => { obj.name = name; return obj; };

  part('chassis', rbox('#263f40', [0, 0.65, 0], [1.4, 0.27, 2.72], bike));
  sbox(color, [0, truck ? 0.92 : 0.87, -0.99], [1.44, truck ? 0.62 : 0.52, 0.76], bike);
  part('hood', orb(color, [0, 1.14, -0.98], [0.7, 0.14, 0.41], bike));

  for (const x of [-0.69, 0.69]) {
    sbox(color, [x, 1.03, 0.06], [0.16, 0.65, 1.38], bike);
    rbox('#afc8be', [x * 1.03, 1.24, -0.02], [0.032, 0.058, 0.26], bike);
  }

  part('seat', sbox('#243f3d', [0, 1.3, 0.42], [0.96, 0.44, 0.24], bike));
  sbox('#243f3d', [0, 1.08, 0.12], [0.92, 0.19, 0.7], bike);

  const screenY = truck ? 1.61 : 1.47;
  part('windshield', rbox('#8dbbc0', [0, screenY, -0.64], [1.18, 0.35, 0.055], bike, [0.14, 0, 0]));
  for (const x of [-0.63, 0.63]) rod('#afc8be', [x, 1.23, -0.67], [x, screenY + 0.19, -0.61], { radius: 0.034, parent: bike });
  rod('#afc8be', [-0.63, screenY + 0.19, -0.61], [0.63, screenY + 0.19, -0.61], { radius: 0.034, parent: bike });

  part('steering-wheel', mesh('torus', '#243f3d', { p: [0, 1.54, -0.44], s: [0.2, 0.2, 0.2], r: [-0.35, 0, 0], parent: bike }));
  rod('#afc8be', [0, 1.22, -0.6], [0, 1.54, -0.44], { radius: 0.03, parent: bike });

  for (const z of [-1.4, 1.4]) sbox('#afc8be', [0, 0.69, z], [1.55, 0.14, 0.12], bike);

  part('grille', sbox('#243f3d', [0, 0.88, -1.37], [0.7, 0.18, 0.04], bike));
  for (const x of [-0.49, 0.49]) {
    mesh('torus', '#afc8be', { p: [x, 1.02, -1.36], s: [0.14, 0.12, 0.12], parent: bike });
    orb('#ffe4a3', [x, 1.02, -1.38], [0.14, 0.115, 0.05], bike);
  }

  if (truck) buildCargo(world, bike, color);
  else {
    part('trunk', sbox(color, [0, 1.02, 1.01], [1.44, 0.52, 0.74], bike));
    rbox('#f3e6ca', [0, 1.29, 1.03], [0.24, 0.045, 0.68], bike);
  }

  addCarTrim(world, bike, { truck, screenY });
  return {
    pose: truck
      ? { birdY: 2, hipY: 1.9, footY: 1.04, footZ: -0.28, kneeY: 1.4, kneeZ: -0.4 }
      : { birdY: 1.83, hipY: 1.73, footY: 0.88, footZ: -0.32, kneeY: 1.25, kneeZ: -0.36 },
    exhaust: { x: 0, y: truck ? 0.7 : 0.6, z: truck ? 1.64 : 1.55, scale: 1.05 },
  };
}

function buildCargo({ mesh, rod }, bike, color) {
  const rbox = (c, p, s, par) => mesh('roundedBox', c, { p, s, parent: par });
  rbox(color, [0, 0.9, 1.0], [1.49, 0.34, 1.18], bike).name = 'cargo-bed';
  for (const x of [-0.71, 0.71]) {
    rbox(color, [x, 1.16, 1.01], [0.11, 0.5, 1.16], bike);
    rod('#536f69', [x, 1.435, 0.46], [x, 1.435, 1.57], { radius: 0.034, parent: bike });
  }
  rbox(color, [0, 1.16, 1.55], [1.49, 0.5, 0.09], bike).name = 'tailgate';
  const crate = rbox('#b88c58', [-0.24, 1.39, 1.18], [0.62, 0.68, 0.63], bike);
  crate.name = 'cargo-crate';
  rbox('#dbb77b', [0.4, 1.29, 1.19], [0.49, 0.48, 0.63], bike);
  for (const x of [-0.44, -0.04, 0.25, 0.54]) {
    rbox('#edd19a', [x, 1.4, x < 0 ? 1.505 : 1.515], [0.065, x < 0 ? 0.63 : 0.4, 0.028], bike);
  }
  for (const [x, y] of [[-0.24, 1.78], [0.4, 1.55]]) {
    rod('#365d51', [x, y, 0.89], [x, y, 1.5], { radius: 0.022, parent: bike });
  }
  rbox('#e7c995', [-0.24, 1.74, 1.18], [0.66, 0.05, 0.66], bike);
  rbox('#365d51', [-0.24, 1.77, 1.18], [0.09, 0.028, 0.68], bike);
  for (const x of [-0.43, 0.43]) rbox('#536f69', [x, 1.0, 1.6], [0.15, 0.07, 0.038], bike);
}

function addCarTrim({ mesh, orb, rod }, bike, { truck, screenY }) {
  const rbox = (c, p, s, par, r) => mesh('roundedBox', c, { p, s, r, parent: par });
  for (const side of [-1, 1]) {
    rod('#afc8be', [side * 0.67, 1.37, -0.57], [side * 0.82, 1.43, -0.63], { radius: 0.023, parent: bike });
    orb('#274e49', [side * 0.85, 1.46, -0.65], [0.088, 0.072, 0.045], bike).name = 'mirror-back';
    orb('#aad0d0', [side * 0.85, 1.46, -0.605], [0.066, 0.052, 0.012], bike);
    rbox('#f3e6ca', [side * 0.74, 0.84, 0.04], [0.028, 0.06, 1.36], bike).name = 'door-trim';
    rbox('#7caaa9', [side * 0.24, screenY, -0.67], [0.045, 0.29, 0.014], bike, [0.14, 0, -0.12]);
    rbox('#284e48', [side * 0.72, 1.12, -0.37], [0.025, 0.31, 0.02], bike).name = 'door-seam';
    rbox('#a33f33', [side * 0.5, 0.94, truck ? 1.604 : 1.384], [0.27, 0.16, 0.045], bike).name = 'tail-lamp';
    rbox('#ffd070', [side * 0.58, 0.97, truck ? 1.628 : 1.41], [0.068, 0.1, 0.022], bike);
  }
  for (const x of [-0.25, -0.125, 0, 0.125, 0.25]) rbox('#c4d1bf', [x, 0.88, -1.39], [0.03, 0.145, 0.02], bike);
  rbox('#fff0cd', [0, 0.76, truck ? 1.608 : 1.458], [0.31, 0.13, 0.028], bike).name = 'license-plate';
  rbox('#345b53', [0, 0.78, truck ? 1.624 : 1.474], [0.13, 0.022, 0.01], bike);
  orb('#e9ca84', [0, 1.27, -1.05], [0.085, 0.028, 0.115], bike).name = 'hood-badge';
}

function buildPlane(world, bike, color) {
  const { mesh, orb, rod } = world;
  const part = (name, obj) => { obj.name = name; return obj; };

  part('fuselage', mesh('pelicanTorso', color, { p: [0, 0.94, 0.12], s: [0.58, 0.4, 1.45], parent: bike }));
  mesh('pelicanTorso', '#f3e6ca', { p: [0, 0.97, -1.25], s: [0.41, 0.32, 0.46], parent: bike });
  part('cockpit', orb('#243f3d', [0, 1.25, 0.12], [0.42, 0.12, 0.59], bike));

  part('wings', mesh('airfoil', color, { p: [0, 0.89, -0.1], s: [2.84, 0.16, 0.72], parent: bike }));
  for (const x of [-1.29, 1.29]) {
    mesh('roundedBox', '#f3e6ca', { p: [x, 0.96, -0.1], s: [0.21, 0.03, 0.62], parent: bike });
  }
  for (const x of [-0.48, 0.48]) rod('#afc8be', [x, 0.25 * 1.13, -0.44], [x * 0.5, 0.83, -0.1], { radius: 0.052, parent: bike });
  rod('#afc8be', [0, 0.17 * 1.13, 1.13], [0, 0.76, 1.15], { radius: 0.038, parent: bike });

  part('tailplane', mesh('airfoil', color, { p: [0, 1.11, 1.25], s: [1.32, 0.12, 0.54], parent: bike }));
  part('tail-fin', mesh('airfoil', color, { p: [0, 1.38, 1.24], s: [0.64, 0.14, 0.54], r: [-0.2, 0, Math.PI / 2], parent: bike }));
  mesh('roundedBox', '#f3e6ca', { p: [0, 1.48, 1.27], s: [0.15, 0.1, 0.42], parent: bike });

  part('windscreen', orb('#8dbbc0', [0, 1.35, -0.43], [0.35, 0.2, 0.12], bike));

  const propeller = new T.Group();
  propeller.name = 'propeller';
  propeller.position.set(0, 0.99, -1.74);
  bike.add(propeller);
  for (const rotation of [0, Math.PI / 2]) {
    const blade = mesh('feather', '#f3e6ca', { p: [0, 0, 0], s: [0.14, 0.055, 1.12], r: [Math.PI / 2, 0, rotation], parent: propeller });
    blade.name = 'prop-blade';
    for (const tip of [-0.49, 0.49]) {
      const mark = mesh('roundedBox', '#d78a43', {
        p: [-Math.sin(rotation) * tip, Math.cos(rotation) * tip, 0],
        s: [0.12, 0.11, 0.06],
        r: [0, 0, rotation],
        parent: propeller,
      });
      mark.name = 'prop-tip';
    }
  }
  mesh('cone', '#e7a343', { p: [0, 0, -0.09], s: [0.13, 0.24, 0.13], r: [-Math.PI / 2, 0, 0], parent: propeller });

  addPlaneTrim(world, bike);
  return {
    pose: { birdY: 1.9, hipY: 1.8, footY: 0.98, footZ: -0.45, kneeY: 1.29, kneeZ: -0.42 },
    exhaust: { x: 0, y: 0.83, z: 1.62, scale: 0.9 },
    animate: ({ dt, moving, boosting }) => { if (moving) propeller.rotation.z += dt * (boosting ? 60 : 36); },
  };
}

function addPlaneTrim({ orb, rod, mesh }, bike) {
  const rbox = (c, p, s, par) => mesh('roundedBox', c, { p, s, parent: par });
  for (const side of [-1, 1]) {
    rbox('#ca9e63', [side * 0.84, 0.96, 0.18], [0.88, 0.025, 0.036], bike).name = 'flap-seam';
    rbox('#fff0cf', [side * 0.7, 0.93, -0.42], [1.34, 0.036, 0.04], bike).name = 'leading-edge';
    rod('#e7d3aa', [side * 0.32, 1.16, 0.2], [side * 1.03, 0.96, -0.1], { radius: 0.025, parent: bike });
    mesh('cylinder', '#fff0cf', { p: [side * 1.01, 0.975, -0.1], s: [0.145, 0.018, 0.145], parent: bike }).name = 'wing-roundel';
    mesh('cylinder', '#39726b', { p: [side * 1.01, 0.986, -0.1], s: [0.075, 0.018, 0.075], parent: bike });
    orb(side < 0 ? '#bd5140' : '#5aaf87', [side * 1.41, 0.91, -0.09], [0.042, 0.048, 0.068], bike).name = 'navigation-lamp';
    rod('#afc8be', [side * 0.08, 0.83, 1.16], [side * 0.52, 1.1, 1.33], { radius: 0.022, parent: bike });
    rbox('#fff0cf', [side * 0.573, 1.0, 0.55], [0.022, 0.075, 0.38], bike).name = 'fuselage-stripe';
  }
  const rudder = mesh('roundedBox', '#eddbad', { p: [0, 1.39, 1.45], s: [0.14, 0.4, 0.12], r: [-0.2, 0, 0], parent: bike });
  rudder.name = 'rudder';
  for (const side of [-1, 1]) orb('#fff0cf', [side * 0.585, 0.98, 0.52], [0.02, 0.105, 0.12], bike);
}
