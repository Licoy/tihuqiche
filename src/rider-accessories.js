import * as T from 'three';
import { riderColor } from './appearance.js';

export const SKIN_COLORS = Object.freeze({
  cream: ['#fff9e8', '#e3e9dc', '#d8e1d5', '#fffdf0', '#eaf0e4', '#dce7db'],
  silver: ['#d9e0e5', '#adbcc7', '#99aab9', '#edf1f5', '#c2ced8', '#aabcc9'],
  brown: ['#d9b99a', '#b8977b', '#a8876a', '#efdbc5', '#cfaf91', '#bda184'],
  pink: ['#f4d2d7', '#dbafb9', '#c798a6', '#ffe8e9', '#ebc3cf', '#d8abba'],
});

export function addAccessories(world, bird, head, config) {
  const { orb, rod, mesh } = world;
  const rbox = (color, p, s, parent, r) => mesh('roundedBox', color, { p, s, r, parent });
  const group = (parent, name) => { const g = new T.Group(); g.name = name; parent.add(g); return g; };

  // Hat / aerodynamic helmet with smooth beveled dome & details
  const hat = group(head, 'hat:' + config.hat);
  const hc = riderColor(config.hatColor);
  if (config.hat !== 'none') {
    mesh('domeCap', hc, { p: [0, 0.15, 0.015], s: [0.425, 0.365, 0.435], parent: hat });
    if (config.hat === 'helmet') {
      mesh('torus', '#345b53', { p: [0, 0.245, 0.015], s: [0.392, 0.392, 0.095], r: [Math.PI / 2, 0, 0], parent: hat }).name = 'helmet-rim';
      // Aerodynamic center stripe & twin vents
      rbox('#ffdab1', [0, 0.515, 0.015], [0.095, 0.022, 0.31], hat);
      for (const side of [-1, 1]) {
        rbox('#345b53', [side * 0.18, 0.47, 0.015], [0.06, 0.022, 0.22], hat, [0, 0, -side * 0.33]);
        rod('#345b53', [side * 0.36, 0.13, -0.06], [side * 0.26, -0.25, 0.08], { radius: 0.021, parent: hat });
        rbox('#f3e6ca', [side * 0.275, -0.2, 0.06], [0.055, 0.055, 0.042], hat);
      }
      rbox('#fff1c7', [0, 0.32, 0.405], [0.2, 0.075, 0.032], hat).name = 'helmet-reflector';
    } else {
      // Sculpted curved cap visor with underbrim & embroidered patch
      orb(hc, [0, 0.28, -0.43], [0.36, 0.042, 0.32], hat).name = 'cap-visor';
      orb('#d6b48a', [0, 0.252, -0.46], [0.325, 0.016, 0.275], hat);
      orb(hc, [0, 0.515, 0.015], [0.058, 0.036, 0.058], hat);
      rbox('#fff2d3', [0, 0.37, -0.378], [0.165, 0.092, 0.024], hat).name = 'cap-patch';
    }
  }

  // Sculpted flowing scarf with curved ribbon tails
  const scarf = group(bird, 'scarf:' + config.scarf);
  const sc = riderColor(config.scarfColor);
  const scarfTail = group(scarf, 'scarf-tail');
  scarfTail.position.set(0.2, 0.68, 0.01);
  if (config.scarf !== 'none') {
    mesh('torus', sc, { p: [0, 0.66, -0.29], s: [0.32, 0.32, 0.34], r: [Math.PI / 2, 0, 0], parent: scarf });
    const length = config.scarf === 'long' ? 0.94 : 0.42;
    orb(sc, [0.18, 0.66, -0.45], [0.11, 0.11, 0.12], scarf);
    for (const side of [-1, 1]) {
      const tailLength = length - (side === 1 ? 0.1 : 0);
      mesh('scarfRibbon', sc, {
        p: [side * 0.068, 0, 0],
        s: [1.0, 1.0, tailLength],
        r: [0, side * 0.08, 0],
        parent: scarfTail,
      });
      rbox('#F3E6CA', [side * 0.068, 0.002, tailLength - 0.04], [0.125, 0.062, 0.065], scarfTail);
    }
  }

  // Glasses / reflective sunglasses with sculpted chrome frames
  const glasses = group(head, 'glasses:' + config.glasses);
  const gc = riderColor(config.glassesColor);
  if (config.glasses !== 'none') {
    for (const side of [-1, 1]) {
      const lens = group(glasses, 'lens');
      lens.position.set(side * 0.48, 0.065, -0.23);
      lens.rotation.y = side * Math.PI / 2;
      mesh('torus', gc, { s: [0.162, 0.182, 0.125], parent: lens });
      if (config.glasses === 'sunglasses') {
        orb('#233e3d', [0, 0, 0.016], [0.148, 0.168, 0.028], lens);
      } else {
        orb('#a9ced1', [0, 0, 0.014], [0.145, 0.165, 0.012], lens);
      }
      rod(gc, [side * 0.48, 0.12, -0.2], [side * 0.36, 0.13, 0.18], { radius: 0.023, parent: glasses });
    }
    rod(gc, [-0.48, 0.17, -0.32], [0.48, 0.17, -0.32], { radius: 0.02, parent: glasses });
  }

  // Tailored cycling vest / jersey hugging the sculpted torso
  const clothes = group(bird, 'clothes:' + config.clothes);
  const cc = riderColor(config.clothesColor);
  if (config.clothes !== 'none') {
    mesh('pelicanTorso', cc, { p: [0, -0.02, 0.07], s: [0.64, 0.5, 0.85], parent: clothes });
    rbox('#f3e6ca', [0, 0.09, -0.745], [0.032, 0.52, 0.028], clothes);
    if (config.clothes === 'jersey') {
      for (const side of [-1, 1]) {
        const sleeve = orb(cc, [side * 0.48, 0.19, -0.28], [0.22, 0.285, 0.35], clothes);
        sleeve.rotation.x = -0.35;
      }
    }
    const number = group(clothes, 'riding-number');
    number.position.set(0, 0.1, 0.905);
    rbox('#fff2d3', [0, 0, 0], [0.27, 0.26, 0.024], number);
    rbox('#345b53', [0, 0.075, 0.016], [0.12, 0.033, 0.014], number);
    rbox('#345b53', [0.008, -0.012, 0.017], [0.032, 0.16, 0.014], number, [0, 0, -0.3]);
    for (const side of [-1, 1]) rbox('#f3e6ca', [side * 0.28, -0.09, 0.842], [0.13, 0.042, 0.028], clothes);
  }

  if (config.identity === 'mm') {
    for (const side of [-1, 1]) {
      const blush = orb('#e89fa6', [side * 0.366, -0.145, -0.24], [0.038, 0.072, 0.088], head);
      blush.name = 'identity:mm';
      rod('#233e3d', [side * 0.4, 0.17, -0.23], [side * 0.465, 0.235, -0.24], { radius: 0.013, parent: head });
      rod('#233e3d', [side * 0.395, 0.15, -0.27], [side * 0.455, 0.2, -0.29], { radius: 0.011, parent: head });
    }
  }

  return scarfTail;
}
