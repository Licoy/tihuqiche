import * as T from 'three';

export const CAMERA_MODES = Object.freeze(['chase', 'action', 'cockpit', 'cinematic', 'drone']);
export const HOME_VIEWS = Object.freeze(['hero', 'orbit', 'scenic']);

export function createGameCamera(world, game, app) {
  const target = new T.Vector3(), desired = new T.Vector3(), look = new T.Vector3();
  let shakeTrauma = 0;
  let landDip = 0;
  let bankRoll = 0;
  let clock = 0;

  // Interactive 3D orbit state for Home showcase & Wardrobe garage
  let orbitYaw = 0.62;
  let orbitPitch = 0.24;
  let orbitDist = 7.4;
  let targetYaw = 0.62;
  let targetPitch = 0.24;
  let targetDist = 7.4;
  let userDragging = false;
  let autoResumeAt = 0;

  function impact(strength = 1) {
    shakeTrauma = Math.min(1.4, shakeTrauma + strength);
  }

  function land(strength = 0.5) {
    landDip = Math.min(0.45, Math.max(landDip, strength * 0.35));
  }

  function orbitDrag(dx, dy) {
    targetYaw -= dx * 0.0085;
    targetPitch = T.MathUtils.clamp(targetPitch + dy * 0.006, -0.06, 0.72);
    userDragging = true;
    autoResumeAt = clock + 4.5;
  }

  function orbitEnd() {
    userDragging = false;
    autoResumeAt = clock + 3.5;
  }

  function orbitZoom(delta) {
    targetDist = T.MathUtils.clamp(targetDist + delta * 0.005, 4.4, 12.8);
    autoResumeAt = clock + 3.5;
  }

  function applyHomePreset(preset) {
    if (preset === 'hero') {
      targetYaw = 0.62;
      targetPitch = 0.22;
      targetDist = 7.1;
    } else if (preset === 'orbit') {
      targetPitch = 0.28;
      targetDist = 7.8;
    } else if (preset === 'scenic') {
      targetYaw = 0.92;
      targetPitch = 0.16;
      targetDist = 11.4;
    }
    autoResumeAt = 0;
  }

  function resetOrbit() {
    applyHomePreset(app.homeView?.value || 'hero');
  }

  function updateCamera(dt) {
    if (['paused', 'won', 'lost', 'ended'].includes(game.mode)) return;
    clock += Math.min(dt, 0.05);

    const home = game.mode === 'home';
    const mobile = innerWidth < 701;
    const stacked = mobile && innerHeight > 500;
    const wardrobe = home && Boolean(app.wardrobeOpen?.value);
    const portraitPreview = wardrobe && stacked && innerHeight > innerWidth;

    if (portraitPreview) {
      const scale = innerHeight / 600;
      world.camera.position.set(8 * scale, 1.8 + 4 * scale, 10 * scale);
      target.set(0, 1.8, 0);
      world.camera.lookAt(target);
      world.camera.fov = 50;
      world.camera.setViewOffset(innerWidth, innerHeight, 0, (innerHeight - 250) / 2, innerWidth, innerHeight);
      world.camera.updateProjectionMatrix();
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
    const spread = game.gameMode === 'duo'
      ? Math.max(...players.map(p => p.distance)) - Math.min(...players.map(p => p.distance))
      : 0;
    const x = players.reduce((n, p) => n + p.x, 0) / players.length;
    const boosting = !home && active.some(p => p.boosting);
    const cameraMode = app.cameraMode?.value || 'chase';
    const homeView = app.homeView?.value || 'hero';

    let baseFov = mobile ? 56 : 50;
    let boostFovAmount = 6.5;
    let followRate = 5.2;

    if (wardrobe) {
      // Sleek 3D garage framing on left stage with interactive 360 orbit
      if (!userDragging && app.wardrobeAuto?.value && !settle && clock >= autoResumeAt) {
        targetYaw += dt * 0.34;
      }
      const focusX = -1.1;
      const focusY = 1.8;
      if (settle) {
        desired.set(6.4, 5.8, 10);
      } else {
        const dist = T.MathUtils.clamp(targetDist * 1.45, 9.2, 13.5);
        orbitYaw = T.MathUtils.damp(orbitYaw, targetYaw, 8, dt);
        orbitPitch = T.MathUtils.damp(orbitPitch, targetPitch, 8, dt);
        desired.set(
          focusX + Math.sin(orbitYaw) * Math.cos(orbitPitch) * dist,
          Math.max(1.4, focusY + Math.sin(orbitPitch) * dist + 0.8),
          Math.cos(orbitYaw) * Math.cos(orbitPitch) * dist,
        );
      }
      look.set(focusX, focusY, 0);
      world.camera.setViewOffset(innerWidth, innerHeight, innerWidth * 0.22, 0, innerWidth, innerHeight);
      baseFov = 45;
      followRate = 7.5;
    } else if (home) {
      // Fullscreen 3D interactive showcase stage (Hero / 360 Orbit / Scenic)
      if (!settle && !userDragging && clock >= autoResumeAt) {
        if (homeView === 'orbit') {
          targetYaw += dt * 0.34;
        } else if (homeView === 'hero') {
          // Gentle cinematic breathing sway around current resting angle
          targetYaw += Math.sin(clock * 0.42) * dt * 0.04;
        } else if (homeView === 'scenic') {
          targetYaw += Math.sin(clock * 0.32) * dt * 0.06;
        }
      }
      orbitYaw = settle ? targetYaw : T.MathUtils.damp(orbitYaw, targetYaw, 6.5, dt);
      orbitPitch = settle ? targetPitch : T.MathUtils.damp(orbitPitch, targetPitch, 6.5, dt);
      orbitDist = settle ? targetDist : T.MathUtils.damp(orbitDist, targetDist, 6.5, dt);

      const mobileBoost = stacked ? 1.24 : 1.0;
      const r = orbitDist * mobileBoost;
      const riderX = stacked ? 0 : 1.1;
      const focusY = homeView === 'scenic' ? 2.1 : 1.6;
      const lookX = stacked ? 0 : (homeView === 'scenic' ? riderX - 1.2 : riderX + 0.55);
      const lookZ = homeView === 'scenic' ? -4.2 : -0.4;

      desired.set(
        riderX + Math.sin(orbitYaw) * Math.cos(orbitPitch) * r,
        Math.max(0.85, focusY + Math.sin(orbitPitch) * r),
        Math.cos(orbitYaw) * Math.cos(orbitPitch) * r,
      );
      look.set(lookX, focusY + (stacked ? -0.22 : 0.08), lookZ);
      baseFov = homeView === 'scenic' ? 54 : (stacked ? 48 : 44);
      followRate = 6.0;
    } else if (game.gameMode === 'duo') {
      if (cameraMode === 'drone') {
        desired.set(x * 0.15, 16.5 + spread * 0.12, 13.5 + spread);
        look.set(x * 0.1, 0.5, spread * 0.4 - 12);
        baseFov = 52;
      } else if (cameraMode === 'cinematic') {
        desired.set(x * 0.2 + 7.2, 5.2 + spread * 0.08, 8.2 + spread * 0.8);
        look.set(x * 0.15, 1.3, spread * 0.3 - 8);
        baseFov = 48;
      } else {
        desired.set(x * 0.15, 7.5 + spread * 0.08 - landDip * 0.5, 12.5 + spread + (boosting ? 0.55 : 0));
        look.set(x * 0.1, 1, spread * 0.4 - 7);
        baseFov = 48;
      }
    } else {
      // Single-player 5-angle 3D camera rig
      const p0 = players[0];
      const steerDelta = p0 ? ((p0.lane - 1) * 3.4 - p0.x) : 0;
      const jumpY = p0 ? p0.jumpY : 0;
      const duckDip = p0 && p0.duck > 0 ? 0.72 : 0;

      if (cameraMode === 'action') {
        if (!settle) bankRoll = T.MathUtils.damp(bankRoll, -steerDelta * 0.028, 10, dt);
        desired.set(
          x * 0.62,
          (mobile ? 3.5 : 3.05) + jumpY * 0.32 - landDip * 0.8 - (boosting ? 0.22 : 0),
          (mobile ? 7.6 : 6.4) + (boosting ? 0.55 : 0),
        );
        look.set(x * 0.48, 1.5 + jumpY * 0.18 - landDip * 0.25, -18);
        baseFov = mobile ? 68 : 63;
        boostFovAmount = 10.5;
        followRate = 8.0;
      } else if (cameraMode === 'cockpit') {
        // First-person over-the-bill rider perspective: clear above helmet rim, shows golden bill tip & rushing road
        if (!settle) bankRoll = T.MathUtils.damp(bankRoll, -steerDelta * 0.036, 12, dt);
        desired.set(
          p0.x,
          3.62 + jumpY - duckDip - landDip * 0.5,
          -1.18,
        );
        look.set(
          p0.x + steerDelta * 0.22,
          2.25 + jumpY * 0.72 - duckDip * 0.62,
          -26,
        );
        baseFov = mobile ? 74 : 68;
        boostFovAmount = 9.0;
        followRate = 18.0;
      } else if (cameraMode === 'cinematic') {
        if (!settle) bankRoll = T.MathUtils.damp(bankRoll, -steerDelta * 0.015, 8, dt);
        desired.set(
          x * 0.42 + (mobile ? 5.6 : 6.6),
          (mobile ? 4.2 : 3.6) + jumpY * 0.25 - landDip * 0.5,
          (mobile ? 6.4 : 5.1) + (boosting ? 0.6 : 0),
        );
        look.set(x * 0.4, 1.65 + jumpY * 0.15, -7.8);
        baseFov = mobile ? 54 : 48;
        boostFovAmount = 6.0;
        followRate = 6.2;
      } else if (cameraMode === 'drone') {
        if (!settle) bankRoll = T.MathUtils.damp(bankRoll, 0, 8, dt);
        desired.set(
          x * 0.16,
          (mobile ? 18.5 : 16.2) - landDip * 0.4,
          (mobile ? 14.5 : 12.2) + (boosting ? 0.8 : 0),
        );
        look.set(x * 0.12, 0.5, -16);
        baseFov = mobile ? 58 : 52;
        boostFovAmount = 5.0;
        followRate = 5.0;
      } else {
        // Classic Chase (default — guarantees full visibility & Dubai spire framing invariant)
        if (!settle) bankRoll = T.MathUtils.damp(bankRoll, -steerDelta * 0.012, 8, dt);
        desired.set(
          x * (mobile ? 0.55 : 0.24),
          (mobile ? 7 : 6.45) - landDip - (boosting ? 0.28 : 0),
          (mobile ? 14 : 11.7) + (boosting ? 0.65 : 0),
        );
        look.set(x * (mobile ? 0.45 : 0.14), 1.05 - landDip * 0.35, mobile ? -10 : -12.5);
        baseFov = mobile ? 60 : 52;
        boostFovAmount = 6.5;
        followRate = 4.5;
      }
    }

    const alpha = settle ? 1 : (1 - Math.exp(-dt * followRate));
    world.camera.position.lerp(desired, alpha);
    target.lerp(look, alpha);

    // Impact shake & high-speed micro vibration
    if (!settle && !home) {
      const shake = shakeTrauma * shakeTrauma * (cameraMode === 'cockpit' ? 0.2 : 0.36);
      const boostVib = boosting ? (cameraMode === 'cockpit' ? 0.018 : 0.028) : 0;
      if (shake > 0.001 || boostVib > 0) {
        world.camera.position.x += Math.sin(clock * 54) * (shake + boostVib);
        world.camera.position.y += Math.cos(clock * 67) * (shake * 0.8 + boostVib);
      }
    }

    world.camera.lookAt(target);
    if (!settle && !home && Math.abs(bankRoll) > 0.0002) {
      world.camera.rotation.z += bankRoll;
    }

    const boostFov = (!settle && boosting) ? boostFovAmount : 0;
    world.camera.fov = settle ? baseFov : T.MathUtils.damp(world.camera.fov, baseFov + boostFov, 5.5, dt);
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

  return {
    modes: CAMERA_MODES,
    homeViews: HOME_VIEWS,
    updateCamera,
    markers,
    impact,
    land,
    orbitDrag,
    orbitEnd,
    orbitZoom,
    applyHomePreset,
    resetOrbit,
  };
}
