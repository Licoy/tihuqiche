import * as T from 'three';

export function createGameCamera(world, game, app) {
  const target = new T.Vector3(), desired = new T.Vector3(), look = new T.Vector3();
  let shakeTrauma = 0;
  let landDip = 0;
  let bankRoll = 0;
  let clock = 0;

  function impact(strength = 1) {
    shakeTrauma = Math.min(1.4, shakeTrauma + strength);
  }

  function land(strength = 0.5) {
    landDip = Math.min(0.45, Math.max(landDip, strength * 0.35));
  }

  function updateCamera(dt) {
    if (['paused', 'won', 'lost', 'ended'].includes(game.mode)) return;
    clock += Math.min(dt, 0.05);

    const home = game.mode === 'home', mobile = innerWidth < 701, stacked = mobile && innerHeight > 500;
    const portraitPreview = home && app.wardrobeOpen.value && stacked && innerHeight > innerWidth;
    if (portraitPreview) {
      // Mobile wardrobe leaves top 250 CSS pixels for the complete rider.
      const scale = innerHeight / 600;
      world.camera.position.set(8 * scale, 1.8 + 4 * scale, 10 * scale);
      target.set(0, 1.8, 0);
      world.camera.lookAt(target);
      world.camera.fov = 50;
      world.camera.setViewOffset(innerWidth, innerHeight, 0, (innerHeight - 250) / 2, innerWidth, innerHeight);
      return;
    }
    if (world.camera.view?.enabled) world.camera.clearViewOffset();

    // Instant settle when tests call updateCamera(10)
    const settle = dt >= 1;
    if (settle || home) {
      shakeTrauma = 0;
      landDip = 0;
      bankRoll = 0;
    } else {
      shakeTrauma = Math.max(0, shakeTrauma - dt * 2.8);
      landDip = T.MathUtils.damp(landDip, 0, 11, dt);
    }

    const active = game.players.filter(p => p.status === 'running');
    const players = active.length ? active : game.players;
    const spread = game.gameMode === 'duo' ? Math.max(...players.map(p => p.distance)) - Math.min(...players.map(p => p.distance)) : 0;
    const x = players.reduce((n, p) => n + p.x, 0) / players.length;
    const boosting = !home && active.some(p => p.boosting);

    if (home && app.wardrobeOpen.value) {
      desired.set(6.4, 5.8, 10);
      look.set(-1.1, 1.8, 0);
      world.camera.setViewOffset(innerWidth, innerHeight, innerWidth * 0.22, 0, innerWidth, innerHeight);
    } else if (home) {
      const sway = settle ? 0 : Math.sin(clock * 0.55) * 0.22;
      desired.set((stacked ? 8 : 7.5) + sway * 0.6, (stacked ? 5.8 : 5.75) + sway * 0.25, stacked ? 10 : 8.6);
      look.set(stacked ? 0 : -3.7, stacked ? -0.35 : 1.35, stacked ? 0 : -0.6);
    } else if (game.gameMode === 'duo') {
      desired.set(x * 0.15, 7.5 + spread * 0.08 - landDip * 0.5, 12.5 + spread + (boosting ? 0.55 : 0));
      look.set(x * 0.1, 1, spread * 0.4 - 7);
    } else {
      const p0 = players[0];
      const steerDelta = p0 ? ((p0.lane - 1) * 3.4 - p0.x) : 0;
      if (!settle) bankRoll = T.MathUtils.damp(bankRoll, -steerDelta * 0.012, 8, dt);
      desired.set(
        x * (mobile ? 0.55 : 0.24),
        (mobile ? 7 : 6.45) - landDip - (boosting ? 0.28 : 0),
        (mobile ? 14 : 11.7) + (boosting ? 0.65 : 0),
      );
      look.set(x * (mobile ? 0.45 : 0.14), 1.05 - landDip * 0.35, mobile ? -10 : -12.5);
    }

    world.camera.position.lerp(desired, 1 - Math.exp(-dt * 4.5));
    target.lerp(look, 1 - Math.exp(-dt * 4.5));

    // Apply subtle impact camera shake + micro boost vibration (zero when settled)
    if (!settle && !home) {
      const shake = shakeTrauma * shakeTrauma * 0.36;
      const boostVib = boosting ? 0.025 : 0;
      if (shake > 0.001 || boostVib > 0) {
        world.camera.position.x += Math.sin(clock * 54) * (shake + boostVib);
        world.camera.position.y += Math.cos(clock * 67) * (shake * 0.8 + boostVib);
      }
    }

    world.camera.lookAt(target);
    if (!settle && !home && Math.abs(bankRoll) > 0.0002) {
      world.camera.rotation.z += bankRoll;
    }

    const baseFov = home ? (stacked ? 50 : 45) : (game.gameMode === 'duo' ? 48 : mobile ? 60 : 52);
    const boostFov = (!settle && boosting) ? 6.5 : 0;
    world.camera.fov = T.MathUtils.damp(world.camera.fov, baseFov + boostFov, 5.5, dt);
    world.camera.updateProjectionMatrix();
  }

  function markers(riders) {
    if (game.gameMode !== 'duo' || game.mode === 'home') return [];
    world.camera.updateMatrixWorld();
    return game.players.map(p => {
      const position = new T.Vector3(riders[p.id].rider.position.x, 4.8 + p.jumpY, riders[p.id].rider.position.z).project(world.camera);
      return {
        id: p.id,
        x: (position.x + 1) * innerWidth / 2,
        y: (1 - position.y) * innerHeight / 2,
        visible: p.status === 'running' && position.z > -1 && position.z < 1 && Math.abs(position.x) < 1 && Math.abs(position.y) < 1,
      };
    });
  }

  return { updateCamera, markers, impact, land };
}
