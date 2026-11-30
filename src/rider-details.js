import * as T from 'three';

export function addBirdDetails(world, { bird, head, palette }) {
  const { orb, rod, mesh } = world;
  const eyes = [];

  // Playful swept head crest feathers on crown
  for (let i = 0; i < 3; i++) {
    const tuft = mesh('feather', i === 1 ? palette[3] : palette[0], {
      p: [(i - 1) * 0.055, 0.39 - i * 0.015, 0.14 + i * 0.065],
      s: [0.11, 0.075, 0.32 - i * 0.03],
      r: [0.42 + i * 0.16, (i - 1) * 0.16, 0],
      parent: head,
    });
    tuft.name = `crest-feather:${i}`;
  }

  for (const side of [-1, 1]) {
    // Expressive sculpted eye assembly (socket, sclera, teal iris, deep pupil, double specular catchlights)
    const eye = new T.Group();
    eye.name = `eye:${side}`;
    eye.position.set(side * 0.36, 0.07, -0.235);
    head.add(eye);
    eyes.push(eye);

    orb(palette[2], [0, 0, 0], [0.078, 0.15, 0.155], eye);
    orb('#fffdf0', [side * 0.04, 0, -0.012], [0.046, 0.122, 0.125], eye);
    orb('#2f645e', [side * 0.075, -0.01, -0.038], [0.028, 0.088, 0.076], eye);
    orb('#183c38', [side * 0.09, -0.012, -0.049], [0.018, 0.066, 0.048], eye);
    orb('#ffffff', [side * 0.104, 0.024, -0.064], [0.012, 0.028, 0.022], eye);
    orb('#ffffff', [side * 0.101, -0.032, -0.035], [0.008, 0.014, 0.012], eye);

    // Sculpted arched brow
    rod(palette[2], [side * 0.415, 0.215, -0.34], [side * 0.428, 0.22, -0.17], { radius: 0.026, parent: head }).name = `brow:${side}`;
    // Sculpted bill nostril & crisp mandible seam
    orb('#b67b37', [side * 0.22, 0.035, -0.68], [0.022, 0.015, 0.055], head).name = `nostril:${side}`;
    rod('#c7893c', [side * 0.232, -0.108, -0.52], [side * 0.145, -0.118, -1.3], { radius: 0.013, parent: head }).name = `bill-seam:${side}`;

    // Sculpted layered feathered wing (replaces blocky icosahedron with aerodynamic curved covert & beveled blades)
    const wing = new T.Group();
    wing.name = `wing:${side}`;
    bird.add(wing);

    const cover = mesh('wingCover', palette[4], {
      p: [side * 0.51, 0.19, -0.22],
      s: [0.22, 0.34, 0.72],
      r: [-0.28, side * 0.08, side * 0.15],
      parent: wing,
    });
    cover.name = 'wing-cover';

    // Secondary soft covert overlay for lush plumage depth
    mesh('wingCover', palette[0], {
      p: [side * 0.48, 0.24, -0.08],
      s: [0.18, 0.28, 0.5],
      r: [-0.25, side * 0.04, side * 0.12],
      parent: wing,
    });

    for (let i = 0; i < 4; i++) {
      const feather = mesh('feather', i % 2 ? palette[4] : palette[5], {
        p: [side * (0.45 + i * 0.055), -0.02 - i * 0.022, -0.62 + i * 0.05],
        s: [0.14, 0.08, 0.62 - i * 0.04],
        r: [-0.28, side * (0.05 + i * 0.03), side * 0.12],
        parent: wing,
      });
      feather.name = `flight-feather:${i}`;
    }

    const shoulder = orb(palette[0], [side * 0.49, 0.29, 0.04], [0.19, 0.21, 0.31], wing);
    shoulder.rotation.x = -0.3;
  }

  // Sculpted downward-hooked bill tip
  mesh('cone', '#de9b39', {
    p: [0, -0.085, -1.72],
    s: [0.036, 0.11, 0.044],
    r: [0.18, 0, Math.PI],
    parent: head,
  }).name = 'bill-hook';

  // Sculpted fanned tail feathers (5 smooth beveled blades)
  for (let i = -2; i <= 2; i++) {
    const feather = mesh('feather', i % 2 ? palette[2] : palette[0], {
      p: [i * 0.105, 0.065, 0.84 + Math.abs(i) * 0.02],
      s: [0.16, 0.075, 0.68 - Math.abs(i) * 0.04],
      r: [-0.15, i * 0.16, 0],
      parent: bird,
    });
    feather.name = `tail-feather:${i + 2}`;
  }

  return time => {
    const phase = time % 4.8;
    const blink = phase > 4.56 ? Math.max(0.07, Math.abs(phase - 4.68) / 0.12) : 1;
    eyes.forEach(eye => { eye.scale.y = blink; });
  };
}

export function addFootDetails(world, foot) {
  for (const x of [-0.29, 0, 0.29]) {
    // Smooth toe ridge & curved claw
    world.mesh('capsule', '#f5c576', {
      p: [x, 0.36, -0.08],
      s: [0.085, 0.46, 0.085],
      r: [Math.PI / 2, 0, 0],
      parent: foot,
    });
    world.mesh('cone', '#d08a38', {
      p: [x, 0.12, -0.56],
      s: [0.09, 0.21, 0.11],
      r: [-Math.PI / 2 - 0.15, 0, 0],
      parent: foot,
    });
  }
}
