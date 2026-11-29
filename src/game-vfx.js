import * as T from 'three';

// Pooled 3D gameplay VFX: shockwaves, boost trail embers, tire dust, power-up auras, fireworks.
export function createGameVfx(scene) {
  const root = new T.Group();
  root.name = 'game-vfx';
  scene.add(root);

  const ringGeo = new T.RingGeometry(0.65, 1.0, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const sparkGeo = new T.OctahedronGeometry(0.14, 0);
  const puffGeo = new T.SphereGeometry(0.18, 10, 8);
  const streakGeo = new T.BoxGeometry(0.08, 0.08, 1.0);
  const auraGeo = new T.TorusGeometry(1.45, 0.045, 10, 36);
  auraGeo.rotateX(Math.PI / 2);

  const ownedMaterials = [];
  function makeMat(color, opacity = 0.85, additive = true) {
    const mat = new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      side: T.DoubleSide,
      blending: additive ? T.AdditiveBlending : T.NormalBlending,
    });
    ownedMaterials.push(mat);
    return mat;
  }

  // Dynamic rider aura meshes (supports up to 2 riders in co-op)
  const auras = [0, 1].map(() => {
    const g = new T.Group();
    g.visible = false;
    const magnetRing1 = new T.Mesh(auraGeo, makeMat('#5ce8d5', 0.72, true));
    const magnetRing2 = new T.Mesh(auraGeo, makeMat('#ffd966', 0.55, true));
    magnetRing2.scale.setScalar(1.25);
    const doubleHalo = new T.Mesh(auraGeo, makeMat('#ffcb45', 0.78, true));
    doubleHalo.position.y = 2.65;
    doubleHalo.scale.setScalar(0.68);
    g.add(magnetRing1, magnetRing2, doubleHalo);
    root.add(g);
    return { g, magnetRing1, magnetRing2, doubleHalo };
  });

  // Dynamic light following the active lead rider (warm headlight at night, fiery glow on boost)
  const riderLight = new T.PointLight('#ffe2a8', 0, 18, 1.6);
  riderLight.position.set(0, 2.2, -1.5);
  root.add(riderLight);

  const rings = [];
  const sparks = [];
  const puffs = [];
  const streaks = [];

  function spawnRing({ x = 0, y = 0.08, z = 0, color = '#7cf5ce', startScale = 0.4, endScale = 3.2, life = 0.42, speedZ = 0, vertical = false }) {
    if (rings.length > 24) return;
    const mat = makeMat(color, 0.85, true);
    const mesh = new T.Mesh(ringGeo, mat);
    mesh.position.set(x, y, z);
    if (vertical) mesh.rotation.x = Math.PI / 2;
    mesh.scale.setScalar(startScale);
    root.add(mesh);
    rings.push({ mesh, mat, age: 0, life, startScale, endScale, speedZ });
  }

  function spawnSparks(x, y, z, color, count = 10, speed = 5.5, gravity = 11) {
    for (let i = 0; i < count; i++) {
      if (sparks.length > 140) break;
      const mat = makeMat(Array.isArray(color) ? color[i % color.length] : color, 0.95, true);
      const mesh = new T.Mesh(sparkGeo, mat);
      mesh.position.set(x, y, z);
      const theta = Math.random() * Math.PI * 2;
      const elev = 0.25 + Math.random() * 0.85;
      const spd = speed * (0.45 + Math.random() * 0.75);
      root.add(mesh);
      sparks.push({
        mesh, mat,
        vx: Math.cos(theta) * spd,
        vy: elev * spd + 1.5,
        vz: Math.sin(theta) * spd,
        rx: (Math.random() - 0.5) * 12,
        ry: (Math.random() - 0.5) * 12,
        age: 0,
        life: 0.42 + Math.random() * 0.36,
        gravity,
        baseScale: 0.7 + Math.random() * 0.9,
      });
    }
  }

  function spawnPuffs(x, y, z, color = '#f0e6d2', count = 5) {
    for (let i = 0; i < count; i++) {
      if (puffs.length > 60) break;
      const mat = makeMat(color, 0.45, false);
      const mesh = new T.Mesh(puffGeo, mat);
      mesh.position.set(x + (Math.random() - 0.5) * 0.45, y + Math.random() * 0.15, z + Math.random() * 0.4);
      root.add(mesh);
      puffs.push({
        mesh, mat,
        vx: (Math.random() - 0.5) * 1.6,
        vy: 0.7 + Math.random() * 1.2,
        vz: 2.0 + Math.random() * 2.5,
        age: 0,
        life: 0.38 + Math.random() * 0.2,
      });
    }
  }

  function spawnStreak(x, y, z, color = '#ffbe4f') {
    if (streaks.length > 48) return;
    const mat = makeMat(color, 0.78, true);
    const mesh = new T.Mesh(streakGeo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(0.7, 0.7, 1.4 + Math.random() * 1.4);
    root.add(mesh);
    streaks.push({ mesh, mat, age: 0, life: 0.22 + Math.random() * 0.12, vz: 18 + Math.random() * 12 });
  }

  let dustColor = '#e6dec8';
  let trailClock = 0;

  function setDustColor(color) {
    dustColor = color;
  }

  function emit(event, payload = {}) {
    const { x = 0, y = 1, z = 0 } = payload;
    if (event === 'jump') {
      spawnRing({ x, y: 0.08, z, color: '#fff3c4', startScale: 0.35, endScale: 1.9, life: 0.32 });
      spawnPuffs(x, 0.12, z + 0.4, dustColor, 5);
    } else if (event === 'land') {
      spawnRing({ x, y: 0.06, z, color: dustColor, startScale: 0.45, endScale: 2.2, life: 0.3 });
      spawnPuffs(x, 0.1, z + 0.3, dustColor, 6);
    } else if (event === 'lane') {
      spawnPuffs(x, 0.14, z + 0.5, dustColor, 3);
    } else if (event === 'fish') {
      spawnRing({ x, y, z, color: '#ffd559', startScale: 0.25, endScale: 1.35, life: 0.28, vertical: true });
      spawnSparks(x, y, z, ['#ffe27a', '#ffaa3b', '#ffffff'], 7, 4.2, 7);
    } else if (event === 'shield' || event === 'item') {
      spawnRing({ x, y: 1.4, z, color: '#70f5d8', startScale: 0.4, endScale: 2.8, life: 0.44 });
      spawnSparks(x, 1.5, z, ['#70f5d8', '#ffe47a', '#ffffff'], 14, 5.8, 6);
    } else if (event === 'shieldHit') {
      spawnRing({ x, y: 1.5, z, color: '#ffd35a', startScale: 0.6, endScale: 4.2, life: 0.46, vertical: true });
      spawnSparks(x, 1.5, z, ['#ffd35a', '#fff4b8', '#ff9f43'], 18, 7.5, 9);
    } else if (event === 'hit') {
      spawnRing({ x, y: 1.2, z, color: '#ff6e4a', startScale: 0.5, endScale: 3.4, life: 0.38, vertical: true });
      spawnSparks(x, 1.3, z, ['#ff6e4a', '#ffba5a', '#fff0cf'], 18, 7.8, 13);
    } else if (event === 'clear') {
      // Dramatic sweeping sonic wave down the 30m clear corridor
      spawnRing({ x, y: 1.3, z, color: '#5ef2e6', startScale: 0.8, endScale: 6.5, life: 0.62, speedZ: -52, vertical: true });
      spawnRing({ x, y: 0.18, z, color: '#ffd966', startScale: 0.7, endScale: 8.5, life: 0.58, speedZ: -38 });
      spawnSparks(x, 1.4, z - 4, ['#5ef2e6', '#ffd966', '#ffffff'], 24, 9.5, 5);
    } else if (event === 'win') {
      const palette = ['#ffcb58', '#ef7753', '#6ae6c8', '#ff85b3', '#73c2ff', '#ffffff'];
      for (let i = 0; i < 4; i++) {
        spawnSparks((i - 1.5) * 2.2, 3.8 + (i % 2) * 1.4, -3 - i * 1.5, palette, 20, 8.8, 7.5);
        spawnRing({ x: (i - 1.5) * 2.2, y: 3.4, z: -3 - i * 1.5, color: palette[i], startScale: 0.3, endScale: 3.6, life: 0.55, vertical: true });
      }
    }
  }

  function update(dt, { time = 0, playing = false, dark = false, players = [], leadDistance = 0 } = {}) {
    // Update rider power-up auras & boost jet streaks
    let anyBoost = false;
    let leadX = 0;
    let leadZ = 0;
    let anyShield = false;

    trailClock += dt;
    const emitBoostStreak = trailClock > 0.032;
    if (emitBoostStreak) trailClock = 0;

    for (let i = 0; i < auras.length; i++) {
      const aura = auras[i];
      const p = players[i];
      if (!playing || !p || p.status !== 'running') {
        aura.g.visible = false;
        continue;
      }
      const rz = leadDistance - p.distance;
      if (i === 0) { leadX = p.x; leadZ = rz; }
      if (p.boosting) anyBoost = true;
      if (p.shield) anyShield = true;

      const hasMagnet = p.magnetRemaining > 0;
      const hasDouble = p.doubleRemaining > 0;
      aura.g.visible = hasMagnet || hasDouble;
      if (aura.g.visible) {
        aura.g.position.set(p.x, p.jumpY + 0.15, rz);
        aura.magnetRing1.visible = hasMagnet;
        aura.magnetRing2.visible = hasMagnet;
        if (hasMagnet) {
          const pulse = (time * 2.2) % 1;
          aura.magnetRing1.scale.setScalar(0.65 + (1 - pulse) * 0.9);
          aura.magnetRing1.material.opacity = pulse * 0.72;
          const pulse2 = (time * 2.2 + 0.5) % 1;
          aura.magnetRing2.scale.setScalar(0.65 + (1 - pulse2) * 0.9);
          aura.magnetRing2.material.opacity = pulse2 * 0.58;
          aura.magnetRing1.position.y = 0.8 + pulse * 0.5;
          aura.magnetRing2.position.y = 0.8 + pulse2 * 0.5;
        }
        aura.doubleHalo.visible = hasDouble;
        if (hasDouble) {
          aura.doubleHalo.rotation.z = time * 2.4;
          aura.doubleHalo.position.y = 2.65 + Math.sin(time * 5) * 0.14;
          aura.doubleHalo.material.opacity = 0.55 + Math.sin(time * 7) * 0.25;
        }
      }

      if (p.boosting && emitBoostStreak) {
        for (const side of [-0.42, 0.42]) {
          spawnStreak(
            p.x + side + (Math.random() - 0.5) * 0.18,
            p.jumpY + 0.45 + Math.random() * 0.55,
            rz + 1.45,
            Math.random() > 0.45 ? '#ffb845' : '#ff6f3c',
          );
        }
        if (p.jumpY === 0 && Math.random() > 0.45) {
          spawnPuffs(p.x, 0.12, rz + 1.3, dustColor, 1);
        }
      }
    }

    // Dynamic atmospheric point light on rider
    const targetIntensity = anyBoost ? 5.5 : anyShield ? 3.2 : (dark ? 3.8 : 0.0);
    riderLight.intensity = T.MathUtils.damp(riderLight.intensity, targetIntensity, 8, dt || 0.016);
    riderLight.position.set(leadX, 2.1, leadZ - 2.2);
    if (anyBoost) riderLight.color.set('#ffaa44');
    else if (anyShield) riderLight.color.set('#7cf5ce');
    else riderLight.color.set('#ffe4a8');

    // Update shockwave rings
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.age += dt;
      const t = r.age / r.life;
      if (t >= 1) {
        root.remove(r.mesh);
        r.mat.dispose();
        rings.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - t, 3);
      r.mesh.scale.setScalar(T.MathUtils.lerp(r.startScale, r.endScale, ease));
      r.mesh.position.z += r.speedZ * dt;
      r.mat.opacity = (1 - t) * 0.85;
    }

    // Update spark bursts
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.age += dt;
      const t = s.age / s.life;
      if (t >= 1) {
        root.remove(s.mesh);
        s.mat.dispose();
        sparks.splice(i, 1);
        continue;
      }
      s.vy -= s.gravity * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      s.mesh.rotation.x += s.rx * dt;
      s.mesh.rotation.y += s.ry * dt;
      s.mesh.scale.setScalar(s.baseScale * (1 - t));
      s.mat.opacity = 1 - t * t;
    }

    // Update dust puffs
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.age += dt;
      const t = p.age / p.life;
      if (t >= 1) {
        root.remove(p.mesh);
        p.mat.dispose();
        puffs.splice(i, 1);
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(0.55 + t * 1.45);
      p.mat.opacity = (1 - t) * 0.42;
    }

    // Update boost streaks
    for (let i = streaks.length - 1; i >= 0; i--) {
      const st = streaks[i];
      st.age += dt;
      const t = st.age / st.life;
      if (t >= 1) {
        root.remove(st.mesh);
        st.mat.dispose();
        streaks.splice(i, 1);
        continue;
      }
      st.mesh.position.z += st.vz * dt;
      st.mat.opacity = (1 - t) * 0.78;
    }
  }

  function clear() {
    for (const r of rings) { root.remove(r.mesh); r.mat.dispose(); }
    for (const s of sparks) { root.remove(s.mesh); s.mat.dispose(); }
    for (const p of puffs) { root.remove(p.mesh); p.mat.dispose(); }
    for (const st of streaks) { root.remove(st.mesh); st.mat.dispose(); }
    rings.length = 0; sparks.length = 0; puffs.length = 0; streaks.length = 0;
    auras.forEach(a => { a.g.visible = false; });
  }

  function dispose() {
    clear();
    root.removeFromParent();
    ringGeo.dispose();
    sparkGeo.dispose();
    puffGeo.dispose();
    streakGeo.dispose();
    auraGeo.dispose();
    ownedMaterials.forEach(m => m.dispose());
  }

  return { emit, update, clear, setDustColor, dispose };
}
