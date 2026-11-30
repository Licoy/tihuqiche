import * as T from 'three';
import { defaultRiderConfig, validateRiderConfig } from './appearance.js';
import { createVehicle } from './rider-vehicle.js';
import { addAccessories, SKIN_COLORS } from './rider-accessories.js';
import { createRiderEffects } from './rider-effects.js';
import { addBirdDetails } from './rider-details.js';

export function createRider(world, initialConfig = defaultRiderConfig()) {
  const { scene } = world;
  let config = validateRiderConfig(initialConfig), model, disposed = false;
  const rider = new T.Group();
  rider.name = 'rider';
  scene.add(rider);
  const effects = createRiderEffects(world, rider), { shieldBubble } = effects;

  function applyConfig(nextConfig) {
    if (disposed) throw new Error('Rider has been disposed');
    const next = validateRiderConfig(nextConfig);
    const replacement = buildModel(world, next);
    if (model) rider.remove(model.root);
    model = replacement;
    config = next;
    rider.add(model.root);
    effects.attach(model.bike, model.exhaust, config.vehicle);
  }

  function animateRider(frame) {
    if (disposed) throw new Error('Rider has been disposed');
    model.animate(frame);
    effects.animate(frame);
    rider.position.y = frame.jumpY;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    effects.dispose();
    rider.removeFromParent();
    rider.clear();
    model = null;
  }

  applyConfig(config);
  return { rider, shieldBubble, animateRider, applyConfig, getConfig: () => ({ ...config }), dispose };
}

function buildModel(world, config) {
  const { mesh, orb, rod } = world;
  const palette = SKIN_COLORS[config.skin];
  const root = new T.Group();
  root.name = 'rider-model';
  const { bike, wheels, feet, drive, pose, animate: animateVehicle, exhaust, setSteering } = createVehicle(world, root, config);

  const bird = new T.Group();
  bird.position.set(0, 1.83, 0.25);
  root.add(bird);
  bird.name = 'bird';

  // Sculpted streamlined pelican torso (LatheGeometry teardrop + soft breast contour)
  mesh('pelicanTorso', palette[0], { p: [0, 0.14, 0.04], s: [0.62, 0.65, 0.85], parent: bird }).name = 'pelican-torso';
  mesh('pelicanTorso', palette[1], { p: [0, -0.09, 0.24], s: [0.58, 0.42, 0.68], parent: bird }).name = 'pelican-belly';
  // Soft chest tuft contour
  orb(palette[3], [0, 0.22, -0.52], [0.38, 0.34, 0.32], bird).name = 'pelican-chest';

  // Graceful S-curved sculpted neck
  const neck = mesh('pelicanNeck', palette[0], { p: [0, 0.66, -0.32], s: [0.92, 1.08, 0.94], parent: bird });
  neck.rotation.x = -0.18;
  neck.name = 'pelican-neck';

  const head = new T.Group();
  head.position.set(0, 1.24, -0.45);
  head.rotation.y = -0.22;
  bird.add(head);

  // Sculpted smooth head cranium & subtle cheeks
  orb(palette[3], [0, 0.01, 0], [0.39, 0.4, 0.44], head).name = 'pelican-head';
  orb(palette[0], [0, -0.08, -0.14], [0.34, 0.28, 0.32], head);

  // Streamlined sculpted upper bill with graceful dorsal arch
  const upperBill = mesh('pelicanBill', '#f6bb52', {
    p: [0, -0.045, -0.96],
    s: [0.3, 0.22, 1.56],
    parent: head,
  });
  upperBill.name = 'pelican-upper-bill';
  // Warm golden culmen highlight along top bridge of bill
  mesh('pelicanBill', '#ffd57a', {
    p: [0, 0.02, -0.88],
    s: [0.16, 0.1, 1.32],
    parent: head,
  });

  // Iconic sculpted swooping pelican throat pouch (breathes & jiggles subtly on boost/jump)
  const pouch = mesh('pelicanPouch', '#eea443', {
    p: [0, -0.205, -0.82],
    s: [0.27, 0.34, 0.72],
    parent: head,
  });
  pouch.name = 'pelican-pouch';
  // Lower jaw rim connecting pouch seamlessly to upper bill
  mesh('pelicanBill', '#f4b34a', {
    p: [0, -0.095, -0.88],
    s: [0.27, 0.11, 1.38],
    r: [0, 0, Math.PI],
    parent: head,
  });

  const animateFace = addBirdDetails(world, { bird, head, palette });
  const scarfTail = addAccessories(world, bird, head, config);
  const leftWing = bird.getObjectByName('wing:-1');
  const rightWing = bird.getObjectByName('wing:1');
  const tailFeathers = [0, 1, 2, 3, 4].map(i => bird.getObjectByName(`tail-feather:${i}`)).filter(Boolean);

  const legs = [];
  for (const side of [-1, 1]) {
    const upper = rod('#eca84e', [side * 0.31, 1.67, 0.25], [side * 0.32, 1.17, -0.15], { radius: 0.056, parent: root });
    const lower = rod('#eca84e', [side * 0.32, 1.17, -0.15], [side * 0.3, 0.7, 0], { radius: 0.048, parent: root });
    const kneeCap = orb('#f2b45b', [side * 0.32, 1.17, -0.15], [0.062, 0.062, 0.062], root);
    upper.name = 'leg-upper:' + legs.length;
    lower.name = 'leg-lower:' + legs.length;
    kneeCap.name = 'leg-knee:' + legs.length;
    legs.push({ upper, lower, kneeCap });
  }

  let pedalAngle = 0;
  let wasAirborne = false;
  let landSquash = 0;

  function animate({ dt, time, moving, jumpY, duck, speed, boosting, steering = 0 }) {
    const standing = config.vehicle === 'scooter';
    if (moving) pedalAngle += dt * Math.max(0, speed) / 1.8;
    if (drive) drive.animate(pedalAngle);
    else wheels.forEach(w => { w.rotation.x = -pedalAngle; });
    if (animateVehicle) animateVehicle({ dt, time, moving, boosting });
    setSteering(steering);
    animateFace(time);

    // Detect landing for springy tactile squash-and-stretch on bird body
    if (wasAirborne && jumpY === 0) landSquash = 1;
    wasAirborne = jumpY > 0;
    landSquash = Math.max(0, landSquash - dt * 5.2);

    bike.rotation.x = jumpY > 0 ? Math.sin(Math.min(jumpY, 2.2) * 0.85) * 0.09 : 0;
    bike.updateMatrix();

    feet.forEach((foot, i) => {
      const side = i === 0 ? -1 : 1, angle = pedalAngle + i * Math.PI;
      let y, z, knee;
      if (drive?.pedals) {
        y = drive.pedals[i].position.y + 0.08;
        z = drive.pedals[i].position.z;
        knee = [side * 0.33, 1.22 + Math.sin(angle) * 0.09, -0.22 + Math.cos(angle) * 0.1];
      } else if (standing) {
        const pushing = i === 1 && moving && jumpY === 0 && !duck;
        y = pushing ? 0.24 + Math.max(0, Math.sin(pedalAngle)) * 0.35 : 0.63;
        z = pushing ? 0.2 + Math.cos(pedalAngle) * 0.5 : 0.2;
        knee = [side * 0.32, 1.12, z * 0.5];
      } else {
        y = pose?.footY ?? (config.vehicle === 'motorcycle' ? 0.83 : 0.77);
        z = pose?.footZ ?? (config.vehicle === 'motorcycle' ? 0.13 : -0.32);
        knee = [side * 0.39, pose?.kneeY ?? 1.2, pose?.kneeZ ?? -0.33];
      }
      foot.position.set(side * 0.3, y, z);
      const hipY = duck ? 1.48 : pose?.hipY ?? (standing ? 1.88 : 1.73);
      alignRod(legs[i].upper, [side * 0.31, hipY, 0.25], knee, 0.056);
      legs[i].kneeCap.position.set(knee[0], knee[1], knee[2]);
      const ankle = foot.position.clone().applyMatrix4(bike.matrix).toArray();
      alignRod(legs[i].lower, knee, ankle, 0.048);
    });

    // Expressive pelican body squash/stretch, head turn, joyful wing flaps & pouch breath
    const squashFactor = landSquash * Math.sin(landSquash * Math.PI) * 0.16;
    const stretchJump = jumpY > 0 ? Math.min(0.08, jumpY * 0.05) : 0;
    const targetScaleY = duck ? 0.42 : (1 + stretchJump - squashFactor);
    const targetScaleXZ = duck ? 1.06 : (1 - stretchJump * 0.4 + squashFactor * 0.6);
    bird.scale.y = T.MathUtils.damp(bird.scale.y, targetScaleY, 18, dt);
    bird.scale.x = T.MathUtils.damp(bird.scale.x, targetScaleXZ, 16, dt);
    bird.scale.z = T.MathUtils.damp(bird.scale.z, targetScaleXZ, 16, dt);

    const cadenceBob = moving ? Math.sin(pedalAngle * 2) * (boosting ? 0.04 : 0.028) : Math.sin(time * 2.1) * 0.012;
    bird.position.y = (pose?.birdY ?? (standing ? 1.98 : 1.83)) + cadenceBob - squashFactor * 0.25;
    bird.rotation.x = T.MathUtils.damp(bird.rotation.x, boosting ? -0.17 : (jumpY > 0 ? -0.08 : 0), 12, dt);
    bird.rotation.z = T.MathUtils.damp(bird.rotation.z, steering * 0.28, 12, dt);

    // Subtle throat pouch breath & boost jiggle
    const pouchPulse = 1 + Math.sin(time * (boosting ? 16 : 3.4)) * (boosting ? 0.09 : 0.035);
    pouch.scale.set(0.27 * (1 + (pouchPulse - 1) * 0.5), 0.34 * pouchPulse, 0.72);

    // Expressive head look-into-turn & joyful excitement bob
    const lookYaw = -0.22 + Math.sin(time * (boosting ? 3.2 : 1.25)) * (boosting ? 0.07 : 0.11) + steering * 0.65;
    head.rotation.y = lookYaw;
    head.rotation.x = boosting ? 0.08 + Math.sin(time * 16) * 0.03 : (jumpY > 0 ? -0.12 : Math.sin(time * 2.4) * 0.03);

    // Wing choreography: joyful flap on jump, aero tuck on boost/duck, gentle sway on cruise
    if (leftWing && rightWing) {
      let flapZ = 0;
      let sweepX = 0;
      if (jumpY > 0) {
        flapZ = 0.28 + Math.sin(time * 22) * 0.36;
        sweepX = -0.14;
      } else if (duck) {
        flapZ = -0.14;
        sweepX = 0.18;
      } else if (boosting) {
        flapZ = 0.16 + Math.sin(time * 28) * 0.09;
        sweepX = -0.24;
      } else if (moving) {
        flapZ = Math.sin(pedalAngle * 2) * 0.07;
      }
      leftWing.rotation.z = T.MathUtils.damp(leftWing.rotation.z, -flapZ + steering * 0.18, 14, dt);
      rightWing.rotation.z = T.MathUtils.damp(rightWing.rotation.z, flapZ + steering * 0.18, 14, dt);
      leftWing.rotation.x = T.MathUtils.damp(leftWing.rotation.x, sweepX, 12, dt);
      rightWing.rotation.x = T.MathUtils.damp(rightWing.rotation.x, sweepX, 12, dt);
    }

    // Subtle tail feather rhythm
    for (let i = 0; i < tailFeathers.length; i++) {
      tailFeathers[i].rotation.x = -0.15 + Math.sin(time * (boosting ? 18 : 6) + i * 0.4) * (boosting ? 0.09 : 0.038);
    }

    // Lively fluttering scarf
    scarfTail.rotation.set(
      (boosting ? 0.24 : 0.04) + Math.sin(time * (boosting ? 18 : 9.5)) * (boosting ? 0.18 : 0.13),
      -0.2 + Math.sin(time * (boosting ? 11 : 6)) * 0.22 - steering * 0.5,
      Math.cos(time * (boosting ? 14 : 7)) * 0.08,
    );
  }

  animate({ dt: 0, time: 0, moving: false, jumpY: 0, duck: false, speed: 0, boosting: false });
  return { root, bike, exhaust, animate };
}

function alignRod(obj, a, b, r) {
  const av = new T.Vector3(...a), bv = new T.Vector3(...b), d = bv.clone().sub(av);
  obj.position.copy(av.add(bv).multiplyScalar(0.5));
  obj.scale.set(r, d.length(), r);
  obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
}
