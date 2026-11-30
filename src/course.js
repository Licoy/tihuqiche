import * as T from 'three';
import { faArrowUp, faArrowDown, faArrowsLeftRight, faQuestion } from '@fortawesome/free-solid-svg-icons';
import { V } from './world.js';
import { LEVELS } from './levels.js';
import { campaignLayout, createEndlessLayout } from './course-layout.js';
import { addEntityDetails } from './course-models.js';

export function createCourse(world, state) {
  const { scene, mesh, orb, box, finish } = world;
  let entities = [], nextId = 0, stream = null, assistMarkers = true;
  const obstacleRoot = new T.Group();
  scene.add(obstacleRoot);
  const markerTextures = new Map();

  function marker(glyph, color) {
    const key = glyph.iconName + color;
    if (!markerTextures.has(key)) {
      const c = document.createElement('canvas');
      c.width = 160;
      c.height = 160;
      const ctx = c.getContext('2d');
      // Crisp floating glowing badge with soft shadow & glossy rim
      ctx.save();
      ctx.shadowColor = 'rgba(10, 28, 30, 0.36)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 5;
      const grad = ctx.createLinearGradient(24, 18, 136, 142);
      grad.addColorStop(0, color);
      grad.addColorStop(1, color);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(80, 80, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Subtle glossy highlight crescent
      const sheen = ctx.createLinearGradient(80, 20, 80, 82);
      sheen.addColorStop(0, 'rgba(255,255,255,0.42)');
      sheen.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sheen;
      ctx.beginPath();
      ctx.arc(80, 66, 44, Math.PI, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#fff9ea';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.arc(80, 80, 56, 0, Math.PI * 2);
      ctx.stroke();

      const [width, height, , , path] = glyph.icon;
      const scale = 68 / Math.max(width, height);
      ctx.save();
      ctx.translate((160 - width * scale) / 2, (160 - height * scale) / 2);
      ctx.scale(scale, scale);
      ctx.fillStyle = '#fffdf4';
      ctx.fill(new Path2D(path));
      ctx.restore();

      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      markerTextures.set(key, new T.SpriteMaterial({ map: tex, depthTest: true, transparent: true }));
    }
    const s = new T.Sprite(markerTextures.get(key));
    s.name = `course-marker:${glyph.iconName}`;
    s.scale.set(0.92, 0.92, 1);
    s.userData.courseMarker = true;
    s.userData.assistMarker = glyph !== faQuestion;
    s.visible = !s.userData.assistMarker || assistMarkers;
    return s;
  }

  function setAssistMarkers(enabled) {
    if (typeof enabled !== 'boolean') throw new TypeError('Assist markers must be boolean');
    if (assistMarkers === enabled) return;
    assistMarkers = enabled;
    for (const entity of entities) {
      for (const child of entity.mesh.children) {
        if (child.userData.assistMarker) child.visible = enabled;
      }
    }
  }

  function makeEntity(type, lane, at, height = 1.35) {
    const g = new T.Group();
    g.position.set((lane - 1) * 3.4, 0, -at);
    obstacleRoot.add(g);
    if (type === 'fish') {
      // Sculpted smooth golden tropical fish (LatheGeometry body + crescent tail)
      mesh('fishBody', '#ffc942', { p: [0, 0, 0], s: [0.38, 0.24, 0.16], parent: g });
      mesh('fishTail', '#f5a922', { p: [0.43, 0, 0], s: [0.34, 0.36, 0.08], parent: g });
      orb('#1f2620', [-0.18, 0.05, 0.125], [0.036, 0.04, 0.025], g);
      g.position.y = height;
    } else if (type === 'shield') {
      mesh('torus', '#69f7d6', { s: [0.5, 0.5, 0.5], parent: g });
      mesh('gemCrest', '#c2ffec', { s: [0.28, 0.38, 0.22], parent: g });
      g.position.y = 1.7;
    } else if (type === 'item') {
      mesh('softBox', '#3a88b5', { p: [0, 1.35, 0], s: [0.88, 0.88, 0.88], parent: g });
      const m = marker(faQuestion, '#258a7b');
      m.position.y = 2.22;
      g.add(m);
    } else if (type === 'hurdle') {
      for (const x of [-0.98, 0.98]) mesh('cylinder', '#9c724b', { p: [x, 0.62, 0], s: [0.1, 1.2, 0.1], parent: g });
      mesh('softBox', '#f07d51', { p: [0, 0.83, 0], s: [2.42, 0.5, 0.3], parent: g });
      for (const x of [-0.8, 0, 0.8]) mesh('roundedBox', '#fff4d2', { p: [x, 0.83, 0.155], s: [0.28, 0.44, 0.04], parent: g });
      const m = marker(faArrowUp, '#e66c3e');
      m.position.y = 1.78;
      g.add(m);
    } else if (type === 'gate') {
      for (const x of [-1.18, 1.18]) mesh('cylinder', '#367576', { p: [x, 1.6, 0], s: [0.11, 3.2, 0.11], parent: g });
      mesh('softBox', '#238d91', { p: [0, 3.03, 0], s: [2.7, 0.54, 0.4], parent: g });
      for (const x of [-0.94, 0.94]) mesh('roundedBox', '#d9f7e0', { p: [x, 3.03, 0.205], s: [0.16, 0.46, 0.036], parent: g });
      const m = marker(faArrowDown, '#237f82');
      m.position.y = 3.84;
      g.add(m);
    } else {
      mesh('roundedBox', '#bf8855', { p: [0, 1.4, 0], s: [2.24, 2.8, 1.68], parent: g });
      for (const y of [0.17, 1.4, 2.64]) mesh('roundedBox', '#e3b87e', { p: [0, y, 0.86], s: [2.26, 0.17, 0.11], parent: g });
      for (const x of [-0.97, 0.97]) mesh('roundedBox', '#edc68c', { p: [x, 1.4, 0.89], s: [0.16, 2.74, 0.13], parent: g });
      const diagonal = mesh('roundedBox', '#dda96b', { p: [0, 1.4, 0.91], s: [0.16, 3.05, 0.12], parent: g });
      diagonal.rotation.z = 0.61;
      const m = marker(faArrowsLeftRight, '#8c653e');
      m.position.y = 3.54;
      g.add(m);
    }
    addEntityDetails(world, g, type);
    const e = { id: nextId++, type, lane, at, height, mesh: g, resolved: false, resolvedBy: [] };
    entities.push(e);
    return e;
  }

  function addEntry(entry) {
    const e = makeEntity(entry.type, entry.lane, entry.at, entry.height);
    if (entry.item) e.item = entry.item;
  }

  function generateCourse(index) {
    clearCourse();
    if (state.gameMode === 'endless') {
      stream = createEndlessLayout(state.seed);
      for (let n = 0; n < 7; n++) addEntry({ type: 'fish', lane: 1, at: 18 + n * 4 });
      streamCourse();
      finish.visible = false;
    } else {
      campaignLayout(index, state.gameMode === 'items', state.seed).forEach(addEntry);
      finish.visible = true;
      finish.position.z = -LEVELS[index].length;
    }
  }

  function streamCourse() {
    if (!stream) return;
    stream.through(state.distance + 240).forEach(addEntry);
    const active = state.players.filter(p => p.status === 'running');
    const behind = Math.min(...(active.length ? active : state.players).map(p => p.distance)) - 20;
    entities = entities.filter(e => {
      if (e.at >= behind) return true;
      obstacleRoot.remove(e.mesh);
      return false;
    });
  }

  const markerPosition = new T.Vector3();
  function updateEntities(time) {
    world.camera.updateMatrixWorld();
    for (const e of entities) {
      e.mesh.position.z = state.distance - e.at;
      e.mesh.visible = !e.resolved && e.mesh.position.z > -240 && e.mesh.position.z < 45;
      if (e.mesh.visible) {
        for (const child of e.mesh.children) {
          if (child.visible && child.userData.courseMarker) {
            child.getWorldPosition(markerPosition).applyMatrix4(world.camera.matrixWorldInverse);
            const size = Math.max(0.88, -markerPosition.z * 2 * Math.tan(world.camera.fov * Math.PI / 360) * 34 / innerHeight);
            child.scale.set(size, size, 1);
          }
        }
      }
      if (e.type === 'fish' || e.type === 'shield') {
        e.mesh.rotation.y = time * 2.4 + e.at * 0.15;
        e.mesh.position.y = e.height + Math.sin(time * 3.4 + e.at) * 0.15;
        if (e.type === 'fish' && e.mesh.children[1]) {
          e.mesh.children[1].rotation.y = Math.sin(time * 14 + e.at) * 0.22;
        }
      } else if (e.type === 'item') {
        const boxNode = e.mesh.children[0];
        if (boxNode) {
          e.mesh.position.y = Math.sin(time * 3 + e.at) * 0.14;
        }
      }
    }
    finish.position.z = state.distance - LEVELS[state.level].length;
    finish.visible = state.gameMode !== 'endless' && finish.position.z > -180 && finish.position.z < 45;
  }

  const particles = [];
  function burst(position, color, count = 10) {
    for (let i = 0; i < count; i++) {
      if (particles.length >= 96) break;
      const m = mesh('ico', color, { p: position.toArray(), s: [0.08, 0.08, 0.08], shadow: false });
      particles.push({
        mesh: m,
        velocity: V((Math.random() - 0.5) * 5.2, 2.4 + Math.random() * 3.6, (Math.random() - 0.5) * 5.2),
        spin: (Math.random() - 0.5) * 10,
        life: 0.72,
      });
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.velocity.y -= 9.5 * dt;
      p.mesh.position.addScaledVector(p.velocity, dt);
      p.mesh.rotation.x += p.spin * dt;
      p.mesh.rotation.y += p.spin * dt;
      p.mesh.scale.setScalar(Math.max(0, p.life) * 0.16);
      if (p.life <= 0) {
        scene.remove(p.mesh);
        particles.splice(i, 1);
      }
    }
  }

  function clearParticles() {
    particles.forEach(p => scene.remove(p.mesh));
    particles.length = 0;
  }

  function clearCourse() {
    obstacleRoot.clear();
    entities = [];
    nextId = 0;
    stream = null;
  }

  function dispose() {
    clearCourse();
    clearParticles();
    markerTextures.forEach(m => { m.map.dispose(); m.dispose(); });
    markerTextures.clear();
  }

  return {
    get entities() { return entities; },
    generateCourse, streamCourse, updateEntities, setAssistMarkers,
    burst, updateParticles, clearParticles, clearCourse, dispose,
  };
}
