import * as T from 'three';

// Keep the persistent effect nodes and their 7 owned materials together for one disposal path.
export function createRiderEffects(world, rider) {
  const materials = [];
  function material(color, opacity) {
    const value = new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    materials.push(value);
    return value;
  }
  function mesh(geometry, mat, parent, scale) {
    const obj = world.mesh(geometry, '#ffe4a3', { s: scale, parent, shadow: false });
    obj.material = mat;
    return obj;
  }

  // 3 shield materials (additive golden dome + glowing rings + pulsing sparkles)
  const gold = material('#ffc845', 0.14);
  const ringGold = material('#ffd966', 0.84);
  const sparkGold = material('#fff7c2', 0.96);
  ringGold.blending = T.NormalBlending;

  const shieldBubble = mesh('sphere', gold, rider, [1.23, 2.04, 1.9]);
  shieldBubble.position.set(0, 1.94, 0);
  shieldBubble.name = 'shield';
  shieldBubble.visible = false;

  const rings = [];
  for (let i = 0; i < 3; i++) {
    const ring = mesh('torus', ringGold, shieldBubble, [0.96, 0.96, 0.25]);
    ring.name = 'shield-ring:' + i;
    ring.rotation.set(Math.PI / 2 + (i - 1) * 0.54, i * 0.65, 0);
    rings.push(ring);
  }
  const stars = Array.from({ length: 8 }, (_, i) => {
    const star = mesh('ico', sparkGold, shieldBubble, [0.045, 0.045, 0.045]);
    star.name = 'shield-spark:' + i;
    return star;
  });

  // 4 boost flame materials (outer plasma, mid core, white-hot jet, volumetric halo)
  const fire = new T.Group();
  fire.name = 'boost-flame';
  fire.visible = false;
  const orange = material('#ff5e1f', 0.88);
  const yellow = material('#ffe047', 0.96);
  const white = material('#fff9cc', 0.98);
  const glow = material('#ff8329', 0.24);
  orange.blending = T.NormalBlending;
  yellow.blending = T.NormalBlending;
  white.blending = T.NormalBlending;

  const halo = mesh('sphere', glow, fire, [0.42, 0.36, 0.85]);
  halo.position.z = 0.48;
  const layers = [
    ['flame-outer', orange, 0.31, 1.38],
    ['flame-core', yellow, 0.2, 1.02],
    ['flame-hotspot', white, 0.11, 0.54],
  ].map(([name, mat, width, length], i) => {
    const cone = mesh('cone', mat, fire, [width, length, width]);
    cone.name = name;
    cone.rotation.x = Math.PI / 2;
    cone.position.z = length / 2;
    cone.renderOrder = i + 1;
    return { cone, width, length };
  });

  const embers = Array.from({ length: 6 }, (_, i) => {
    const ember = mesh('ico', i % 2 ? yellow : orange, fire, [0.04, 0.04, 0.14]);
    ember.name = 'flame-ember:' + i;
    return ember;
  });

  function attach(bike, exhaust = { x: 0, y: 0.72, z: 1.32, scale: 1 }, vehicle) {
    bike.add(fire);
    fire.position.set(exhaust.x, exhaust.y, exhaust.z);
    fire.scale.setScalar(exhaust.scale);
    shieldBubble.scale.x = vehicle === 'plane' ? 1.72 : 1.23;
  }

  function animate({ time, moving, boosting }) {
    if (shieldBubble.visible) {
      gold.opacity = 0.13 + Math.sin(time * 5.2) * 0.04;
      ringGold.opacity = 0.74 + Math.sin(time * 8.4) * 0.2;
      rings.forEach((ring, i) => {
        ring.rotation.z = time * (0.78 + i * 0.26);
        ring.rotation.y = i * 0.65 + time * (i % 2 ? -0.62 : 0.62);
      });
      stars.forEach((star, i) => {
        const angle = time * (i % 2 ? 1.35 : -1.15) + i * Math.PI / 4;
        const height = Math.sin(angle * 0.85 + i) * 0.76;
        const radius = Math.sqrt(1 - height * height);
        star.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
        star.rotation.set(time * 3 + i, time * 2.5, 0);
        star.scale.setScalar(0.028 + 0.034 * (0.5 + 0.5 * Math.sin(time * 11 + i * 2)));
      });
    }
    fire.visible = Boolean(moving && boosting);
    if (!fire.visible) return;
    glow.opacity = 0.2 + Math.sin(time * 40) * 0.06;
    layers.forEach(({ cone, width, length }, i) => {
      const flicker = 1 + Math.sin(time * 38 + i * 2) * 0.18 + Math.sin(time * 59 + i) * 0.09;
      cone.scale.set(width * (1.12 - 0.12 * flicker), length * flicker, width);
      cone.position.z = length * flicker / 2;
      cone.rotation.z = Math.sin(time * 22 + i) * 0.12;
    });
    embers.forEach((ember, i) => {
      const travel = (time * 3.4 + i / embers.length) % 1;
      const spread = 0.06 + travel * 0.34;
      const swirl = i * 2.4 + time * 4;
      ember.position.set(Math.sin(swirl) * spread, Math.cos(swirl) * spread, 0.46 + travel * 1.25);
      ember.scale.set(0.048 * (1 - travel), 0.048 * (1 - travel), 0.16 * (1 - travel));
    });
  }

  return {
    shieldBubble,
    attach,
    animate,
    dispose: () => {
      fire.removeFromParent();
      materials.forEach(value => value.dispose());
    },
  };
}
