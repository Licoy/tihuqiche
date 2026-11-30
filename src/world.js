import { createModelPrimitives } from './rider-primitives.js';
import * as T from 'three';
import { LEVELS } from './levels.js';
import { createScenery } from './scenery.js';
import { createWorldTextures } from './world-textures.js';
import { createSkyDome, createWaterSurface } from './world-shaders.js';
import { createWorldAtmosphere } from './world-atmosphere.js';
import { createGameVfx } from './game-vfx.js';

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

// One factory owns the scene, shaders, textures, VFX and GPU resources through teardown.
export function createWorld(canvas) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 360);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    throw new Error(`Shader compilation failed: ${gl.getProgramInfoLog(program)}\n${gl.getShaderInfoLog(vertex)}\n${gl.getShaderInfoLog(fragment)}`);
  };
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const textures = createWorldTextures(renderer);

  // Upgraded 3-point sunlit diorama lighting rig
  const ambientLight = new T.HemisphereLight(0xfff7e6, 0x457d7d, 2.15);
  scene.add(ambientLight);

  const sunLight = new T.DirectionalLight(0xffe8c8, 2.85);
  sunLight.position.set(-24, 40, 12);
  sunLight.castShadow = true;
  Object.assign(sunLight.shadow.camera, { left: -15, right: 15, top: 26, bottom: -16, near: 1, far: 105 });
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.032;
  scene.add(sunLight);

  const rimLight = new T.DirectionalLight(0x9ce3ff, 1.05);
  rimLight.position.set(22, 16, -42);
  scene.add(rimLight);

  const { mesh, box, rbox, orb, rod, material, geos, mats } = createModelPrimitives(scene);

  // Atmospheric Sky Dome
  const skyDome = createSkyDome();
  scene.add(skyDome.mesh);

  // Animated Stylized Ocean / River / Desert Dunes
  const water = createWaterSurface();
  scene.add(water.mesh);

  // Procedural Textured Road, Foundation, Shore & River Promenade
  const roadMat = new T.MeshStandardMaterial({
    color: '#516f71',
    map: textures.roadMap,
    roughness: 0.72,
    metalness: 0.06,
  });
  const road = new T.Mesh(geos.box, roadMat);
  road.position.set(0, -0.22, -120);
  road.scale.set(10.2, 0.4, 300);
  road.receiveShadow = true;
  road.castShadow = false;
  scene.add(road);

  const foundation = box('#d6be96', [0, -1.04, -120], [11.3, 1.28, 300]);
  foundation.castShadow = false;

  const groundMat = new T.MeshStandardMaterial({
    color: '#e5d6ad',
    map: textures.groundMap,
    roughness: 0.86,
    metalness: 0.02,
  });
  const sand = new T.Mesh(geos.box, groundMat);
  sand.position.set(31, -1.75, -130);
  sand.scale.set(49.5, 0.6, 320);
  sand.receiveShadow = true;
  sand.castShadow = false;
  scene.add(sand);

  const promenade = new T.Mesh(geos.box, groundMat);
  promenade.position.set(-12.3, -1.9, -120);
  promenade.scale.set(12, 0.9, 300);
  promenade.receiveShadow = true;
  promenade.castShadow = false;
  promenade.name = 'city-river-promenade';
  scene.add(promenade);

  function instances(matOrColor, items, geometry = geos.box) {
    const mat = typeof matOrColor === 'string' ? material(matOrColor) : matOrColor;
    const o = new T.InstancedMesh(geometry, mat, items.length);
    const dummy = new T.Object3D();
    items.forEach((item, i) => {
      dummy.position.set(...item.p);
      dummy.scale.set(...item.s);
      dummy.rotation.set(...(item.r || [0, 0, 0]));
      dummy.updateMatrix();
      o.setMatrixAt(i, dummy.matrix);
    });
    o.receiveShadow = true;
    o.castShadow = false;
    scene.add(o);
    return o;
  }

  const stripes = [], curbs = [], posts = [], studs = [], piers = [];
  for (let i = 0; i < 68; i++) {
    const z = 18 - i * 4;
    for (const x of [-1.7, 1.7]) {
      stripes.push({ p: [x, 0.011, z], s: [0.065, 0.022, 1.65] });
      if (i % 2 === 0) studs.push({ p: [x, 0.025, z + 1.15], s: [0.08, 0.03, 0.14] });
    }
    for (const x of [-5.27, 5.27]) {
      curbs.push({ p: [x, 0.025, z], s: [0.28, 0.36, 2.0] });
    }
    if (i % 3 === 0) {
      for (const x of [-5.6, 5.6]) {
        posts.push({ p: [x, 0.45, z], s: [0.16, 1.08, 0.16] });
        if (i % 6 === 0) piers.push({ p: [x * 0.94, -1.65, z], s: [0.46, 1.5, 0.56] });
      }
    }
  }

  const studMat = new T.MeshStandardMaterial({
    color: '#ffe8a8',
    emissive: '#ffbe4d',
    emissiveIntensity: 0.25,
    roughness: 0.25,
    metalness: 0.3,
  });

  const laneMarks = instances('#fbf5dc', stripes);
  const roadStuds = instances(studMat, studs, geos.roundedBox);
  const curbMarks = instances('#ea7f5a', curbs, geos.roundedBox);
  const railPosts = instances('#fff6de', posts.map(p => ({ p: p.p, s: [0.095, p.s[1], 0.095] })), geos.cylinder);
  const bridgePiers = instances('#b9a788', piers.map(p => ({ p: p.p, s: [0.28, p.s[1], 0.28] })), geos.cylinder);
  instances('#f6ebd0', [-5.27, 5.27].map(x => ({ p: [x, -0.02, -120], s: [0.28, 0.26, 300] })));

  // Top & mid sleek tubular causeway railings
  for (const x of [-5.6, 5.6]) {
    const topRail = mesh('cylinder', '#f3ead2', { p: [x, 0.88, -120], s: [0.072, 300, 0.072], r: [Math.PI / 2, 0, 0], shadow: false });
    topRail.receiveShadow = true;
    const midRail = mesh('cylinder', '#dfd3b5', { p: [x, 0.46, -120], s: [0.042, 300, 0.042], r: [Math.PI / 2, 0, 0], shadow: false });
    midRail.receiveShadow = true;
  }

  // Stylized drifting volumetric cloud puffs in mid-high sky
  const cloudGroup = new T.Group();
  cloudGroup.name = 'sky-clouds';
  scene.add(cloudGroup);
  const cloudMat = new T.MeshStandardMaterial({
    color: '#fffaf0',
    emissive: '#ffe9d1',
    emissiveIntensity: 0.12,
    roughness: 0.95,
    metalness: 0,
    transparent: true,
    opacity: 0.9,
  });
  for (let i = 0; i < 10; i++) {
    const g = new T.Group();
    g.position.set(-105 + i * 24, 24 + (i % 3) * 7.5, -135 - (i % 3) * 32);
    cloudGroup.add(g);
    const puffs = [
      [0, 0, 0, 5.2, 2.0, 2.6],
      [-3.4, -0.35, 0.3, 3.5, 1.5, 2.2],
      [3.6, -0.25, -0.2, 3.8, 1.6, 2.3],
      [1.1, 1.0, 0.1, 3.0, 1.45, 2.0],
    ];
    for (const [px, py, pz, sx, sy, sz] of puffs) {
      const puff = new T.Mesh(geos.sphere, cloudMat);
      puff.position.set(px, py, pz);
      puff.scale.set(sx, sy, sz);
      g.add(puff);
    }
  }

  // Scenery (12 destinations + skyline + living details — beveled rbox replaces harsh pixel blocks)
  const { decor, skyline, life } = createScenery({ scene, box: rbox, orb, rod, mesh });

  // Distant sculpted horizon islands & coastal lighthouse (natural routes 0..4)
  const islands = new T.Group();
  islands.name = 'horizon-islands';
  scene.add(islands);
  const islandMeshes = [];
  for (let i = 0; i < 9; i++) {
    const peak = mesh('ico', i % 2 ? '#6fa897' : '#85b8a1', {
      p: [-78 + i * 21, -2.6, -168 - (i % 3) * 26],
      s: [18 + (i % 3) * 5, 11 + (i % 4) * 5.5, 15],
      parent: islands,
      shadow: false,
    });
    islandMeshes.push(peak);
  }
  // Distant coastal striped lighthouse on Coral Coast
  const lighthouse = new T.Group();
  lighthouse.name = 'coastal-lighthouse';
  lighthouse.position.set(-46, -2.0, -135);
  islands.add(lighthouse);
  orb('#7ea89a', [0, 0, 0], [8, 3.2, 7.5], lighthouse).castShadow = false;
  for (let s = 0; s < 5; s++) {
    mesh('cylinder', s % 2 ? '#e85d4a' : '#fff7e4', {
      p: [0, 3.4 + s * 2.4, 0],
      s: [1.5 - s * 0.14, 2.45, 1.5 - s * 0.14],
      parent: lighthouse,
      shadow: false,
    });
  }
  const lanternGlowMat = new T.MeshStandardMaterial({
    color: '#fff2b0',
    emissive: '#ffcf5c',
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const lanternBulb = new T.Mesh(geos.cylinder, lanternGlowMat);
  lanternBulb.position.set(0, 15.6, 0);
  lanternBulb.scale.set(0.85, 1.5, 0.85);
  lighthouse.add(lanternBulb);
  mesh('cone', '#d94d3f', { p: [0, 17.3, 0], s: [1.25, 2.2, 1.25], parent: lighthouse, shadow: false });
  const beaconBeam = new T.Mesh(
    new T.ConeGeometry(3.2, 26, 12, 1, true),
    new T.MeshBasicMaterial({ color: '#ffe89e', transparent: true, opacity: 0.16, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }),
  );
  beaconBeam.rotation.z = Math.PI / 2;
  beaconBeam.position.set(13, 15.6, 0);
  const beaconPivot = new T.Group();
  beaconPivot.position.set(0, 0, 0);
  beaconPivot.add(beaconBeam);
  lighthouse.add(beaconPivot);

  // Grand Celebratory Finish Archway
  const finish = new T.Group();
  finish.name = 'finish-arch';
  scene.add(finish);
  finish.visible = false;

  const finishStrip = new T.Mesh(
    new T.PlaneGeometry(10.2, 2.4),
    new T.MeshStandardMaterial({ map: textures.checkerMap, roughness: 0.65 }),
  );
  finishStrip.rotation.x = -Math.PI / 2;
  finishStrip.position.set(0, 0.022, 0);
  finishStrip.receiveShadow = true;
  finish.add(finishStrip);

  const archGlowMat = new T.MeshStandardMaterial({
    color: '#ffd978',
    emissive: '#ffae38',
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });
  for (const x of [-4.9, 4.9]) {
    mesh('cylinder', '#fff5dc', { p: [x, 3.3, 0], s: [0.24, 6.6, 0.24], parent: finish });
    mesh('torus', '#eb6b45', { p: [x, 1.4, 0], s: [0.27, 0.27, 0.35], r: [Math.PI / 2, 0, 0], parent: finish });
    mesh('torus', '#eb6b45', { p: [x, 3.6, 0], s: [0.27, 0.27, 0.35], r: [Math.PI / 2, 0, 0], parent: finish });
    rbox('#285d56', [x, 0.28, 0], [0.95, 0.56, 0.95], finish);
    const finial = new T.Mesh(geos.sphere, archGlowMat);
    finial.position.set(x, 6.85, 0);
    finial.scale.setScalar(0.32);
    finish.add(finial);
  }
  box('#fff4d6', [0, 6.0, 0], [10.4, 1.05, 0.38], finish);
  box('#eb6b45', [0, 6.56, 0], [10.6, 0.16, 0.44], finish);
  for (let i = 0; i < 16; i++) {
    box(i % 2 ? '#1c4d49' : '#fff8e2', [-4.45 + i * 0.59, 5.56, 0], [0.59, 0.24, 0.42], finish);
  }

  // Animated festival bunting flags hanging across finish arch
  const buntingFlags = [];
  const buntingColors = ['#ef6f48', '#ffcb4f', '#42b8a6', '#ff82a9'];
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const fx = -4.2 + t * 8.4;
    const sag = Math.sin(t * Math.PI) * 0.48;
    const flag = mesh('cone', buntingColors[i % buntingColors.length], {
      p: [fx, 5.15 - sag, 0.22],
      s: [0.28, 0.52, 0.08],
      r: [0, 0, Math.PI],
      parent: finish,
      shadow: false,
    });
    buntingFlags.push(flag);
  }

  const bannerCanvas = document.createElement('canvas');
  bannerCanvas.width = 512;
  bannerCanvas.height = 96;
  const bannerCtx = bannerCanvas.getContext('2d');
  const bannerTexture = new T.CanvasTexture(bannerCanvas);
  bannerTexture.colorSpace = T.SRGBColorSpace;
  const banner = new T.Mesh(
    new T.PlaneGeometry(7.2, 0.78),
    new T.MeshBasicMaterial({ map: bannerTexture, side: T.DoubleSide }),
  );
  banner.position.set(0, 6.08, 0.22);
  finish.add(banner);

  function drawBanner(text) {
    const grad = bannerCtx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, '#fff4d4');
    grad.addColorStop(0.5, '#fffdf2');
    grad.addColorStop(1, '#fff4d4');
    bannerCtx.fillStyle = grad;
    bannerCtx.fillRect(0, 0, 512, 96);
    bannerCtx.fillStyle = '#eb6b45';
    bannerCtx.fillRect(0, 0, 512, 6);
    bannerCtx.fillRect(0, 90, 512, 6);
    bannerCtx.fillStyle = '#184440';
    bannerCtx.font = '800 44px "Avenir Next", "PingFang SC", sans-serif';
    bannerCtx.textAlign = 'center';
    bannerCtx.textBaseline = 'middle';
    bannerCtx.fillText(text, 256, 50);
    bannerTexture.needsUpdate = true;
  }
  drawBanner('FINISH  /  终点');

  // Atmospheric Weather Particles & Gameplay 3D VFX
  const atmosphere = createWorldAtmosphere(scene, textures.particleMap);
  const vfx = createGameVfx(scene);

  // Collect unique emissive scenery materials once so dark mode lights up cities & shrines vividly
  const nightEmissives = [];
  const seenEmissive = new Set();
  scene.traverse(node => {
    if (node.isMesh && node.material?.isMeshStandardMaterial && node.material.emissiveIntensity > 0 && !seenEmissive.has(node.material)) {
      seenEmissive.add(node.material);
      nightEmissives.push({ mat: node.material, base: node.material.emissiveIntensity });
    }
  });

  let darkMode = false;
  let currentTheme = 0;

  function setTheme(index, dark = darkMode) {
    darkMode = dark;
    currentTheme = index;
    const level = LEVELS[index];
    const sky = dark ? level.night : level.sky;
    const horizon = dark ? (level.nightHorizon || level.night) : (level.horizon || level.sky);
    const zenith = dark ? (level.nightZenith || level.night) : (level.zenith || level.sky);

    scene.background = new T.Color(sky);
    scene.fog = new T.Fog(horizon, 58, 220);

    // Update sky dome uniforms
    skyDome.material.uniforms.uZenith.value.set(zenith);
    skyDome.material.uniforms.uMid.value.set(sky);
    skyDome.material.uniforms.uHorizon.value.set(horizon);
    skyDome.material.uniforms.uSunColor.value.set(dark ? '#e4f0ff' : (level.sunColor || '#fff1c1'));
    skyDome.material.uniforms.uGlowColor.value.set(dark ? '#4d739e' : (level.glowColor || '#ffe0a3'));
    skyDome.material.uniforms.uNight.value = dark ? 1.0 : 0.0;
    const sp = level.sunPos || [-65, 42, -195];
    const sunDir = V(sp[0], dark ? Math.max(30, sp[1]) : sp[1], sp[2]).normalize();
    skyDome.material.uniforms.uSunDir.value.copy(sunDir);

    // Update animated water / desert dunes shader
    water.material.uniforms.uShallow.value.set(level.sea);
    water.material.uniforms.uDeep.value.set(level.seaDeep || level.sea);
    water.material.uniforms.uFoam.value.set(dark ? '#79b8c7' : '#ebfff9');
    water.material.uniforms.uSpecColor.value.set(dark ? '#b8d7ff' : (level.sunColor || '#fff2c4'));
    water.material.uniforms.uFogColor.value.set(horizon);
    water.material.uniforms.uSunDir.value.copy(sunDir);
    water.material.uniforms.uDesert.value = index === 3 ? 1.0 : 0.0;
    water.material.uniforms.uNight.value = dark ? 1.0 : 0.0;
    water.material.uniforms.uCityGlow.value = index >= 5 ? 1.0 : 0.0;

    // Road & shore ground tinting
    roadMat.color.set(level.road);
    roadMat.roughness = dark ? 0.56 : 0.72;
    const groundColor = level.ground ?? (index === 3 ? '#e1bf84' : index === 4 ? '#6e7e82' : index === 5 ? '#a2a59b' : '#e5d6ad');
    groundMat.color.set(groundColor);
    promenade.visible = index >= 5;
    vfx.setDustColor(index === 3 ? '#e5be7e' : index === 6 ? '#f5c7d6' : groundColor);

    // Natural islands / lighthouse vs city skyline
    islands.visible = index < 5;
    lighthouse.visible = index === 0;
    const islandColor = index === 1 ? '#4d8267' : index === 2 ? '#b88267' : index === 3 ? '#c99762' : index === 4 ? '#4d5d69' : '#6ea897';
    islandMeshes.forEach((m, i) => {
      m.material = material(i % 2 ? islandColor : (index === 0 ? '#85b8a1' : islandColor));
    });

    skyline.visible = index >= 5;
    skyline.userData.themes.forEach((theme, i) => { theme.visible = i === index; });

    // Lighting mood per biome + day/night
    renderer.toneMappingExposure = dark ? 1.18 : 1.08;
    ambientLight.color.set(dark ? '#698bc2' : (index === 2 ? '#ffe0ba' : '#fff8e8'));
    ambientLight.groundColor.set(dark ? '#17273b' : (index === 3 ? '#b58852' : '#4a807f'));
    ambientLight.intensity = dark ? 1.2 : 2.15;

    sunLight.intensity = dark ? 1.45 : (index === 2 ? 3.15 : 2.85);
    sunLight.color.set(dark ? '#9ec0f2' : (index === 2 ? '#ffbe7d' : index === 11 ? '#ffe2b0' : '#ffefd4'));
    sunLight.position.set(
      index === 2 ? -34 : -24,
      index === 2 && !dark ? 22 : 40,
      12,
    );

    rimLight.color.set(dark ? '#ff9e66' : (index === 6 ? '#ffb8d0' : '#9ee5ff'));
    rimLight.intensity = dark ? 1.05 : 0.95;

    cloudMat.color.set(dark ? '#283d5c' : (index === 2 ? '#ffd2b2' : index === 6 ? '#fff0f5' : '#fffaf0'));
    cloudMat.emissive.set(dark ? '#14243d' : (index === 2 ? '#ff9f6b' : '#ffe8cc'));
    cloudMat.opacity = dark ? 0.26 : 0.86;

    studMat.emissiveIntensity = dark ? 1.45 : 0.22;
    archGlowMat.emissiveIntensity = dark ? 1.65 : 0.75;
    lanternGlowMat.emissiveIntensity = dark ? 2.4 : 1.1;
    beaconBeam.material.opacity = dark ? 0.28 : 0.08;

    for (const item of nightEmissives) {
      item.mat.emissiveIntensity = dark ? Math.min(2.6, item.base * 2.4 + 0.45) : item.base;
    }

    decor.forEach(g => g.userData.themes.forEach((theme, i) => { theme.visible = i === index; }));
    life.setTheme(index);
    atmosphere.setWeather(level.weather || 'spray', dark);
  }

  function setSettings({ ambientLife, shadows }) {
    if (typeof ambientLife !== 'boolean' || typeof shadows !== 'boolean') {
      throw new TypeError('Invalid world settings');
    }
    life.setEnabled(ambientLife);
    atmosphere.setEnabled(ambientLife);
    if (renderer.shadowMap.enabled === shadows) return;
    renderer.shadowMap.enabled = shadows;
    const materials = new Set(mats.values());
    scene.traverse(node => { if (node.material) materials.add(node.material); });
    materials.forEach(m => { m.needsUpdate = true; });
  }

  function setLanguage(locale) {
    drawBanner(locale === 'en' ? 'FINISH' : '终点');
  }

  function updateWorld(distance, time) {
    // Scroll procedural road texture smoothly in sync with markings
    textures.roadMap.offset.y = -(distance / (300 / 28));
    textures.groundMap.offset.y = -(distance / (320 / 34));

    laneMarks.position.z = distance % 4;
    roadStuds.position.z = distance % 8;
    curbMarks.position.z = distance % 4;
    railPosts.position.z = distance % 12;
    bridgePiers.position.z = distance % 24;

    skyDome.material.uniforms.uTime.value = time;
    water.material.uniforms.uTime.value = time;
    water.material.uniforms.uDistance.value = distance;

    decor.forEach((g, i) => { g.position.z = ((distance - i * 25 + 275) % 275) - 248; });
    cloudGroup.position.x = Math.sin(time * 0.04) * 5;
    cloudGroup.position.y = Math.sin(time * 0.12) * 0.8;

    if (lighthouse.visible) {
      beaconPivot.rotation.y = time * 0.75;
    }
    if (finish.visible) {
      for (let i = 0; i < buntingFlags.length; i++) {
        buntingFlags[i].rotation.x = Math.sin(time * 6.5 + i * 0.7) * 0.28;
      }
    }

    atmosphere.update(distance, time);
    life.update(time);
  }

  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  }

  function dispose() {
    vfx.dispose();
    atmosphere.dispose();
    textures.dispose();
    skyDome.geometry.dispose();
    skyDome.material.dispose();
    water.geometry.dispose();
    water.material.dispose();
    const geometries = new Set(), materials = new Set(), foundTextures = new Set();
    scene.traverse(o => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry) geometries.add(o.geometry);
      if (o.material) materials.add(o.material);
    });
    Object.values(geos).forEach(g => geometries.add(g));
    mats.forEach(m => materials.add(m));
    materials.forEach(m => {
      if (m.map) foundTextures.add(m.map);
      m.dispose();
    });
    foundTextures.forEach(t => t.dispose());
    geometries.forEach(g => g.dispose());
    sunLight.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss?.();
  }

  return {
    scene, camera, renderer, mesh, box, orb, rod, material, finish, decor, skyline, vfx,
    setTheme, setSettings, setLanguage, updateWorld, resize, dispose,
  };
}
