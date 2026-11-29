import * as T from 'three';
const V = (...values) => new T.Vector3(...values);

// Shared by the live world and CPU-side Three.js model tests.
// Segment counts divisible by 4 keep exact bounding boxes for grounded wheels.
export function createModelPrimitives(scene) {
  const mats = new Map();
  const geos = {
    box: new T.BoxGeometry(1, 1, 1),
    sphere: new T.SphereGeometry(1, 20, 14),
    ico: new T.IcosahedronGeometry(1, 0),
    cylinder: new T.CylinderGeometry(1, 1, 1, 12),
    cone: new T.ConeGeometry(1, 1, 12),
    torus: new T.TorusGeometry(1, 0.13, 12, 28),
  };

  function material(color) {
    if (!mats.has(color)) {
      const mat = new T.MeshStandardMaterial({
        color,
        roughness: 0.56,
        metalness: 0.08,
        flatShading: false,
      });
      mat.envMapIntensity = 0.88;
      mats.set(color, mat);
    }
    return mats.get(color);
  }

  function mesh(geometry, color, options = {}) {
    const obj = new T.Mesh(typeof geometry === 'string' ? geos[geometry] : geometry, material(color));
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

  return { mesh, box, orb, rod, material, geos, mats };
}
