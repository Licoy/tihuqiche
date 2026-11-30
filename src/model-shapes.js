import * as T from 'three';

// Shared high-craft smooth sculpted geometries (cached once per module, zero per-frame allocation).
// Every geometry is normalized so unit scale matches predictable dimensions and exact grounding.
let cache = null;

function createRoundedBoxGeo(radius = 0.14, curveSegments = 6) {
  const s = new T.Shape();
  const w = 1 - radius * 2;
  const h = 1 - radius * 2;
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + radius, y);
  s.lineTo(x + w - radius, y);
  s.quadraticCurveTo(x + w, y, x + w, y + radius);
  s.lineTo(x + w, y + h - radius);
  s.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  s.lineTo(x + radius, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);

  const depth = Math.max(0.05, 1 - radius * 2);
  const geo = new T.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: radius,
    bevelSize: radius,
    bevelSegments: curveSegments,
    curveSegments,
  });
  geo.center();
  // Normalize bounding box to exact [-0.5, 0.5] along every axis
  geo.computeBoundingBox();
  const size = new T.Vector3();
  geo.boundingBox.getSize(size);
  geo.scale(1 / size.x, 1 / size.y, 1 / size.z);
  geo.computeVertexNormals();
  return geo;
}

// Smooth teardrop pelican torso carved via LatheGeometry (oriented along Z axis: front = -Z, tail = +Z)
function createPelicanTorsoGeo() {
  const pts = [
    new T.Vector2(0.001, -1.0),
    new T.Vector2(0.32, -0.92),
    new T.Vector2(0.68, -0.72),
    new T.Vector2(0.92, -0.38),
    new T.Vector2(1.0, 0.0),
    new T.Vector2(0.95, 0.36),
    new T.Vector2(0.76, 0.68),
    new T.Vector2(0.42, 0.91),
    new T.Vector2(0.14, 1.0),
    new T.Vector2(0.001, 1.02),
  ];
  const geo = new T.LatheGeometry(pts, 32);
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

// Sculpted pelican throat pouch (graceful swooping teardrop sac under the lower bill)
function createPelicanPouchGeo() {
  const pts = [
    new T.Vector2(0.001, -1.0),
    new T.Vector2(0.28, -0.88),
    new T.Vector2(0.66, -0.58),
    new T.Vector2(0.96, -0.15),
    new T.Vector2(1.0, 0.25),
    new T.Vector2(0.84, 0.65),
    new T.Vector2(0.48, 0.92),
    new T.Vector2(0.001, 1.0),
  ];
  const geo = new T.LatheGeometry(pts, 28);
  geo.rotateX(Math.PI / 2);
  // Subtle organic tuck along top so it hugs the lower mandible seamlessly
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y > 0) pos.setY(i, y * 0.42);
    else pos.setY(i, y * (1.15 - Math.abs(z) * 0.18));
  }
  geo.computeVertexNormals();
  return geo;
}

// Streamlined sculpted upper bill with graceful ridge and downward tip
function createPelicanBillGeo() {
  const pts = [
    new T.Vector2(0.001, 0.0),
    new T.Vector2(0.26, 0.06),
    new T.Vector2(0.48, 0.22),
    new T.Vector2(0.68, 0.48),
    new T.Vector2(0.86, 0.78),
    new T.Vector2(1.0, 1.0),
    new T.Vector2(0.001, 1.0),
  ];
  const geo = new T.LatheGeometry(pts, 24);
  // Tip starts at y=0, base at y=1 -> orient tip toward -Z
  geo.translate(0, -0.5, 0);
  geo.rotateX(Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const z = pos.getZ(i); // -0.5 at tip, +0.5 at base
    // Flatten underside and arch dorsal ridge gently downward toward tip
    const t = Math.max(0, 0.5 - z); // 0 at base, 1 at tip
    const arch = -0.14 * t * t;
    pos.setY(i, (y < 0 ? y * 0.25 : y * 0.95) + arch);
  }
  geo.computeVertexNormals();
  return geo;
}

// Curved S-neck tube for pelican
function createPelicanNeckGeo() {
  const curve = new T.CatmullRomCurve3([
    new T.Vector3(0, -0.55, 0.18),
    new T.Vector3(0, -0.15, -0.05),
    new T.Vector3(0, 0.22, -0.14),
    new T.Vector3(0, 0.56, -0.06),
  ]);
  const geo = new T.TubeGeometry(curve, 24, 0.32, 20, false);
  // Taper smoothly from broad chest base to slim upper neck
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = T.MathUtils.clamp((y + 0.55) / 1.11, 0, 1);
    const taper = T.MathUtils.lerp(1.18, 0.82, t);
    pos.setX(i, x * taper);
    pos.setZ(i, z * taper);
  }
  geo.computeVertexNormals();
  return geo;
}

// Sculpted smooth beveled feather blade (for wings, tail & crest)
function createFeatherGeo() {
  const s = new T.Shape();
  s.moveTo(0, 0.5);
  s.bezierCurveTo(0.46, 0.42, 0.52, -0.12, 0.18, -0.46);
  s.quadraticCurveTo(0, -0.54, -0.18, -0.46);
  s.bezierCurveTo(-0.52, -0.12, -0.46, 0.42, 0, 0.5);
  const geo = new T.ExtrudeGeometry(s, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 4,
    curveSegments: 16,
  });
  geo.center();
  geo.rotateX(Math.PI / 2);
  geo.computeBoundingBox();
  const size = new T.Vector3();
  geo.boundingBox.getSize(size);
  geo.scale(1 / size.x, 1 / size.y, 1 / size.z);
  geo.computeVertexNormals();
  return geo;
}

// Sculpted wing covert (aerodynamic smoothly curved shoulder-to-elbow shell)
function createWingCoverGeo() {
  const s = new T.Shape();
  s.moveTo(0, 0.5);
  s.bezierCurveTo(0.48, 0.48, 0.52, 0.05, 0.28, -0.42);
  s.quadraticCurveTo(0, -0.52, -0.22, -0.45);
  s.bezierCurveTo(-0.48, -0.05, -0.42, 0.44, 0, 0.5);
  const geo = new T.ExtrudeGeometry(s, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.2,
    bevelSize: 0.12,
    bevelSegments: 5,
    curveSegments: 18,
  });
  geo.center();
  geo.rotateY(Math.PI / 2);
  geo.computeBoundingBox();
  const size = new T.Vector3();
  geo.boundingBox.getSize(size);
  geo.scale(1 / size.x, 1 / size.y, 1 / size.z);
  geo.computeVertexNormals();
  return geo;
}

// Three-toed webbed pelican foot normalized to [-0.5, 0.5] so local y = -0.5 sits flush on pedals
function createWebbedFootGeo() {
  const s = new T.Shape();
  s.moveTo(-0.22, 0.48);
  s.quadraticCurveTo(0, 0.54, 0.22, 0.48);
  s.lineTo(0.46, -0.28);
  s.quadraticCurveTo(0.48, -0.46, 0.34, -0.46);
  s.quadraticCurveTo(0.18, -0.34, 0.08, -0.48);
  s.quadraticCurveTo(0, -0.54, -0.08, -0.48);
  s.quadraticCurveTo(-0.18, -0.34, -0.34, -0.46);
  s.quadraticCurveTo(-0.48, -0.46, -0.46, -0.28);
  s.closePath();

  const geo = new T.ExtrudeGeometry(s, {
    depth: 0.56,
    bevelEnabled: true,
    bevelThickness: 0.22,
    bevelSize: 0.05,
    bevelSegments: 4,
    curveSegments: 10,
  });
  geo.center();
  geo.rotateX(Math.PI / 2);
  geo.computeBoundingBox();
  const size = new T.Vector3();
  geo.boundingBox.getSize(size);
  geo.scale(1 / size.x, 1 / size.y, 1 / size.z);
  // Shift slightly so exact min.y === -0.5 for pedal-sole contact invariant
  geo.computeBoundingBox();
  geo.translate(0, -0.5 - geo.boundingBox.min.y, 0);
  geo.computeVertexNormals();
  return geo;
}

// Ergonomic bicycle saddle
function createSaddleGeo() {
  const s = new T.Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(0.18, -0.48, 0.2, -0.1, 0.46, 0.24);
  s.bezierCurveTo(0.54, 0.42, 0.3, 0.52, 0, 0.48);
  s.bezierCurveTo(-0.3, 0.52, -0.54, 0.42, -0.46, 0.24);
  s.bezierCurveTo(-0.2, -0.1, -0.18, -0.48, 0, -0.5);
  const geo = new T.ExtrudeGeometry(s, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.28,
    bevelSize: 0.08,
    bevelSegments: 5,
    curveSegments: 16,
  });
  geo.center();
  geo.rotateX(Math.PI / 2);
  geo.computeBoundingBox();
  const size = new T.Vector3();
  geo.boundingBox.getSize(size);
  geo.scale(1 / size.x, 1 / size.y, 1 / size.z);
  geo.computeVertexNormals();
  return geo;
}

// Aerodynamic aircraft airfoil wing (normalized to [-0.5, 0.5] in X, Y, Z)
function createAirfoilGeo() {
  const s = new T.Shape();
  // Cross section in Z-Y plane (leading edge at -0.5, trailing edge at +0.5)
  s.moveTo(-0.5, 0);
  s.bezierCurveTo(-0.48, 0.48, -0.08, 0.52, 0.5, 0.04);
  s.lineTo(0.5, -0.04);
  s.bezierCurveTo(0.05, -0.26, -0.46, -0.32, -0.5, 0);
  const geo = new T.ExtrudeGeometry(s, {
    depth: 0.92,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 4,
    curveSegments: 16,
  });
  geo.center();
  geo.rotateY(Math.PI / 2);
  geo.computeBoundingBox();
  const size = new T.Vector3();
  geo.boundingBox.getSize(size);
  geo.scale(1 / size.x, 1 / size.y, 1 / size.z);
  geo.computeVertexNormals();
  return geo;
}

// Sculpted smooth golden fish body (swimming axis along X: head = -X, tail = +X)
function createFishBodyGeo() {
  const pts = [
    new T.Vector2(0.001, -1.0),
    new T.Vector2(0.38, -0.88),
    new T.Vector2(0.76, -0.62),
    new T.Vector2(0.98, -0.22),
    new T.Vector2(0.96, 0.18),
    new T.Vector2(0.74, 0.56),
    new T.Vector2(0.42, 0.84),
    new T.Vector2(0.18, 1.0),
    new T.Vector2(0.001, 1.0),
  ];
  const geo = new T.LatheGeometry(pts, 24);
  geo.rotateZ(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

// Graceful crescent fish tail fin
function createFishTailGeo() {
  const s = new T.Shape();
  s.moveTo(-0.45, 0);
  s.quadraticCurveTo(0.05, 0.42, 0.48, 0.5);
  s.quadraticCurveTo(0.24, 0.06, 0.12, 0);
  s.quadraticCurveTo(0.24, -0.06, 0.48, -0.5);
  s.quadraticCurveTo(0.05, -0.42, -0.45, 0);
  const geo = new T.ExtrudeGeometry(s, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.04,
    bevelSegments: 3,
    curveSegments: 12,
  });
  geo.center();
  geo.computeBoundingBox();
  const size = new T.Vector3();
  geo.boundingBox.getSize(size);
  geo.scale(1 / size.x, 1 / size.y, 1 / size.z);
  geo.computeVertexNormals();
  return geo;
}

// Smooth dorsal/ventral curved fin
function createFishFinGeo() {
  const s = new T.Shape();
  s.moveTo(-0.45, -0.45);
  s.bezierCurveTo(-0.2, 0.45, 0.3, 0.52, 0.48, -0.25);
  s.quadraticCurveTo(0.05, -0.45, -0.45, -0.45);
  const geo = new T.ExtrudeGeometry(s, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.04,
    bevelSegments: 3,
    curveSegments: 12,
  });
  geo.center();
  geo.computeBoundingBox();
  const size = new T.Vector3();
  geo.boundingBox.getSize(size);
  geo.scale(1 / size.x, 1 / size.y, 1 / size.z);
  geo.computeVertexNormals();
  return geo;
}

// Curved helmet / cap dome (open bottom hemisphere with sculpted rim thickness)
function createDomeCapGeo() {
  const geo = new T.SphereGeometry(1, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.58);
  geo.computeVertexNormals();
  return geo;
}

// Sculpted gemstone octahedron for shield crest
function createGemCrestGeo() {
  const geo = new T.OctahedronGeometry(1, 1);
  geo.computeVertexNormals();
  return geo;
}

// Smooth curved handlebar tube (normalized width 1 along X, slight ergonomic sweep)
function createHandlebarTubeGeo() {
  const curve = new T.CatmullRomCurve3([
    new T.Vector3(-0.5, -0.02, 0.09),
    new T.Vector3(-0.34, 0.02, 0.02),
    new T.Vector3(-0.14, 0.0, -0.01),
    new T.Vector3(0, 0.0, -0.015),
    new T.Vector3(0.14, 0.0, -0.01),
    new T.Vector3(0.34, 0.02, 0.02),
    new T.Vector3(0.5, -0.02, 0.09),
  ]);
  return new T.TubeGeometry(curve, 28, 0.048, 14, false);
}

// Smooth beveled flowing scarf ribbon
function createScarfRibbonGeo() {
  const curve = new T.CatmullRomCurve3([
    new T.Vector3(0, 0.0, 0.0),
    new T.Vector3(0.03, 0.02, 0.34),
    new T.Vector3(-0.025, -0.025, 0.68),
    new T.Vector3(0.02, 0.01, 1.0),
  ]);
  const geo = new T.TubeGeometry(curve, 18, 0.058, 10, false);
  geo.scale(1.25, 0.48, 1);
  geo.computeVertexNormals();
  return geo;
}

export function createModelShapes() {
  return {
    roundedBox: createRoundedBoxGeo(0.15, 5),
    softBox: createRoundedBoxGeo(0.24, 6),
    pelicanTorso: createPelicanTorsoGeo(),
    pelicanPouch: createPelicanPouchGeo(),
    pelicanBill: createPelicanBillGeo(),
    pelicanNeck: createPelicanNeckGeo(),
    feather: createFeatherGeo(),
    wingCover: createWingCoverGeo(),
    webbedFoot: createWebbedFootGeo(),
    saddle: createSaddleGeo(),
    airfoil: createAirfoilGeo(),
    fishBody: createFishBodyGeo(),
    fishTail: createFishTailGeo(),
    fishFin: createFishFinGeo(),
    domeCap: createDomeCapGeo(),
    gemCrest: createGemCrestGeo(),
    handlebarTube: createHandlebarTubeGeo(),
    scarfRibbon: createScarfRibbonGeo(),
    capsule: new T.CapsuleGeometry(0.5, 0.6, 10, 20),
  };
}

export function getModelShapes() {
  if (!cache) cache = createModelShapes();
  return cache;
}
