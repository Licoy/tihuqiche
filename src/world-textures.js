import * as T from 'three';

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Procedural tileable road surface + roughness + ground textures (zero external assets).
export function createWorldTextures(renderer) {
  const maxAniso = Math.min(8, renderer.capabilities?.getMaxAnisotropy?.() || 4);

  // 1. Road albedo & micro-grain + subtle lane wheel wear + solid shoulder lines
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 256;
  roadCanvas.height = 256;
  const rctx = roadCanvas.getContext('2d');
  rctx.fillStyle = '#dadada';
  rctx.fillRect(0, 0, 256, 256);

  // Subtle asphalt aggregate grain
  for (let i = 0; i < 2600; i++) {
    const x = hash(i * 1.13) * 256;
    const y = hash(i * 2.71) * 256;
    const v = 196 + Math.floor(hash(i * 3.97) * 44);
    const sz = 1 + hash(i * 5.3) * 1.6;
    rctx.fillStyle = `rgba(${v},${v},${v},0.32)`;
    rctx.fillRect(x, y, sz, sz);
  }

  // Subtle tire wear tracks centered along the 3 lanes
  for (const laneX of [44, 128, 212]) {
    const grad = rctx.createLinearGradient(laneX - 23, 0, laneX + 23, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, 'rgba(30,38,44,0.11)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    rctx.fillStyle = grad;
    rctx.fillRect(laneX - 23, 0, 46, 256);
  }

  // Crisp outer shoulder lines
  rctx.fillStyle = 'rgba(255,252,238,0.72)';
  rctx.fillRect(7, 0, 4, 256);
  rctx.fillRect(245, 0, 4, 256);

  // Subtle horizontal paving seams
  rctx.fillStyle = 'rgba(20,30,35,0.06)';
  for (let y = 0; y < 256; y += 32) {
    rctx.fillRect(0, y, 256, 1.5);
  }

  const roadMap = new T.CanvasTexture(roadCanvas);
  roadMap.wrapS = T.RepeatWrapping;
  roadMap.wrapT = T.RepeatWrapping;
  roadMap.repeat.set(1, 28);
  roadMap.colorSpace = T.SRGBColorSpace;
  roadMap.anisotropy = maxAniso;

  // 2. Ground / beach / riverside promenade texture
  const groundCanvas = document.createElement('canvas');
  groundCanvas.width = 256;
  groundCanvas.height = 256;
  const gctx = groundCanvas.getContext('2d');
  gctx.fillStyle = '#e5e5e5';
  gctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const x = hash(i * 4.19) * 256;
    const y = hash(i * 6.37) * 256;
    const v = 205 + Math.floor(hash(i * 8.11) * 42);
    gctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    gctx.fillRect(x, y, 2, 2);
  }
  // Gentle wind ripples / stone tile suggestion
  gctx.strokeStyle = 'rgba(255,255,255,0.14)';
  gctx.lineWidth = 2;
  for (let y = 16; y < 256; y += 32) {
    gctx.beginPath();
    gctx.moveTo(0, y);
    for (let x = 0; x <= 256; x += 32) {
      gctx.lineTo(x, y + Math.sin(x * 0.05 + y) * 3);
    }
    gctx.stroke();
  }

  const groundMap = new T.CanvasTexture(groundCanvas);
  groundMap.wrapS = T.RepeatWrapping;
  groundMap.wrapT = T.RepeatWrapping;
  groundMap.repeat.set(6, 34);
  groundMap.colorSpace = T.SRGBColorSpace;
  groundMap.anisotropy = maxAniso;

  // 3. Checkered finish line road strip
  const checkerCanvas = document.createElement('canvas');
  checkerCanvas.width = 256;
  checkerCanvas.height = 64;
  const cctx = checkerCanvas.getContext('2d');
  const sq = 16;
  for (let y = 0; y < 64; y += sq) {
    for (let x = 0; x < 256; x += sq) {
      cctx.fillStyle = ((x / sq + y / sq) % 2 === 0) ? '#fff9e6' : '#1b3d3b';
      cctx.fillRect(x, y, sq, sq);
    }
  }
  const checkerMap = new T.CanvasTexture(checkerCanvas);
  checkerMap.colorSpace = T.SRGBColorSpace;
  checkerMap.anisotropy = maxAniso;

  // 4. Soft glowing particle sprite texture
  const spriteCanvas = document.createElement('canvas');
  spriteCanvas.width = 64;
  spriteCanvas.height = 64;
  const sctx = spriteCanvas.getContext('2d');
  const sgrad = sctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  sgrad.addColorStop(0, 'rgba(255,255,255,1)');
  sgrad.addColorStop(0.35, 'rgba(255,255,255,0.85)');
  sgrad.addColorStop(0.7, 'rgba(255,255,255,0.22)');
  sgrad.addColorStop(1, 'rgba(255,255,255,0)');
  sctx.fillStyle = sgrad;
  sctx.fillRect(0, 0, 64, 64);
  const particleMap = new T.CanvasTexture(spriteCanvas);
  particleMap.colorSpace = T.SRGBColorSpace;

  function dispose() {
    roadMap.dispose();
    groundMap.dispose();
    checkerMap.dispose();
    particleMap.dispose();
  }

  return { roadMap, groundMap, checkerMap, particleMap, dispose };
}
