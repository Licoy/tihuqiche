import * as T from 'three';
import { createModelShapes } from './model-shapes.js';

const V = (...values) => new T.Vector3(...values);

// Material finish classification based on semantic palette so every surface has rich PBR response
const CHROME_HEX = new Set(['#afc8be', '#bdcbbb', '#d6c8a6', '#a8b9ac', '#c4d1bf', '#98aba1', '#d8e4e0', '#e2ece8']);
const RUBBER_HEX = new Set(['#263f40', '#243f3d', '#233e3d', '#183c38', '#1d2d30']);
const GLASS_HEX = new Set(['#8dbbc0', '#a9ced1', '#aad0d0', '#9fd8e3', '#bfe9f2']);
const EMISSIVE_HEX = new Map([
  ['#ffe29c', { emissive: '#ffbf47', intensity: 0.72 }],
  ['#ffe4a3', { emissive: '#ffc24d', intensity: 0.78 }],
  ['#ffe499', { emissive: '#ffaa38', intensity: 0.75 }],
  ['#fff5b8', { emissive: '#ffd959', intensity: 0.85 }],
  ['#7ef5e2', { emissive: '#38e8cc', intensity: 0.85 }],
  ['#69f7d6', { emissive: '#38f0c8', intensity: 0.75 }],
  ['#c75140', { emissive: '#ff4838', intensity: 0.45 }],
  ['#b94336', { emissive: '#ff3d2e', intensity: 0.5 }],
  ['#a33f33', { emissive: '#ff4030', intensity: 0.48 }],
]);
const FEATHER_HEX = new Set([
  '#fff9e8', '#e3e9dc', '#d8e1d5', '#fffdf0', '#eaf0e4', '#dce7db',
  '#d9e0e5', '#adbcc7', '#99aab9', '#edf1f5', '#c2ced8', '#aabcc9',
  '#d9b99a', '#b8977b', '#a8876a', '#efdbc5', '#cfaf91', '#bda184',
  '#f4d2d7', '#dbafb9', '#c798a6', '#ffe8e9', '#ebc3cf', '#d8abba',
]);
const PAINT_HEX = new Set([
  '#ea7a56', '#3a7a88', '#4a9b80', '#f0b84b', '#d95b5b', '#e2849e', '#766cb0', '#f4ebd4',
  '#df6848', '#2f8295', '#5aa469', '#efb84a', '#7c6fb0', '#d85b6a', '#243f3d',
]);

// Shared by the live world and CPU-side Three.js model tests.
// Segment counts divisible by 4 keep exact bounding boxes for grounded wheels.
export function createModelPrimitives(scene) {
  const mats = new Map();
  const geos = {
    box: new T.BoxGeometry(1, 1, 1),
    sphere: new T.SphereGeometry(1, 28, 20),
    ico: new T.IcosahedronGeometry(1, 1),
    cylinder: new T.CylinderGeometry(1, 1, 1, 20),
    cone: new T.ConeGeometry(1, 1, 20),
    torus: new T.TorusGeometry(1, 0.13, 16, 44),
    ...createModelShapes(),
  };

  function buildMaterial(color) {
    const key = typeof color === 'string' ? color.toLowerCase() : String(color);
    if (CHROME_HEX.has(key)) {
      return new T.MeshStandardMaterial({
        color,
        roughness: 0.22,
        metalness: 0.82,
      });
    }
    if (GLASS_HEX.has(key)) {
      return new T.MeshPhysicalMaterial({
        color,
        roughness: 0.08,
        metalness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        transparent: true,
        opacity: 0.72,
      });
    }
    if (EMISSIVE_HEX.has(key)) {
      const glow = EMISSIVE_HEX.get(key);
      return new T.MeshStandardMaterial({
        color,
        emissive: glow.emissive,
        emissiveIntensity: glow.intensity,
        roughness: 0.24,
        metalness: 0.15,
      });
    }
    if (RUBBER_HEX.has(key)) {
      return new T.MeshStandardMaterial({
        color,
        roughness: 0.82,
        metalness: 0.06,
      });
    }
    if (FEATHER_HEX.has(key)) {
      return new T.MeshPhysicalMaterial({
        color,
        roughness: 0.68,
        metalness: 0.02,
        sheen: 0.45,
        sheenRoughness: 0.65,
        sheenColor: new T.Color('#fff9ed'),
      });
    }
    if (PAINT_HEX.has(key)) {
      return new T.MeshPhysicalMaterial({
        color,
        roughness: 0.28,
        metalness: 0.2,
        clearcoat: 0.86,
        clearcoatRoughness: 0.14,
      });
    }
    return new T.MeshStandardMaterial({
      color,
      roughness: 0.46,
      metalness: 0.12,
      flatShading: false,
    });
  }

  function material(color) {
    if (!mats.has(color)) {
      const mat = buildMaterial(color);
      mat.envMapIntensity = 0.95;
      mats.set(color, mat);
    }
    return mats.get(color);
  }

  function mesh(geometry, color, options = {}) {
    const geom = typeof geometry === 'string' ? (geos[geometry] || geos.box) : geometry;
    const obj = new T.Mesh(geom, material(color));
    if (options.p) obj.position.set(...options.p);
    if (options.s) obj.scale.set(...options.s);
    if (options.r) obj.rotation.set(...options.r);
    obj.castShadow = options.shadow !== false;
    obj.receiveShadow = true;
    (options.parent || scene).add(obj);
    return obj;
  }

  function box(color, p, s, parent = scene) {
    return mesh('box', color, { p, s, parent });
  }

  function rbox(color, p, s, parent = scene) {
    return mesh('roundedBox', color, { p, s, parent });
  }

  function orb(color, p, s, parent = scene) {
    return mesh('sphere', color, { p, s, parent });
  }

  function rod(color, a, b, options = {}) {
    const av = V(...a), bv = V(...b), d = bv.clone().sub(av);
    const o = mesh('cylinder', color, {
      p: av.add(bv).multiplyScalar(0.5).toArray(),
      s: [options.radius || 0.045, d.length(), options.radius || 0.045],
      parent: options.parent,
    });
    o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    return o;
  }

  return { mesh, box, rbox, orb, rod, material, geos, mats };
}
